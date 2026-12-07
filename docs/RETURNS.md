# Trả hàng và hoàn tiền mô phỏng

Phạm vi: một yêu cầu trả **toàn bộ đơn đã giao**. Đây là nghiệp vụ demo dùng dữ liệu trong database, không kết nối nhà vận chuyển hoặc dịch vụ chuyển tiền. Phí giao hàng được giữ lại. Không công bố đây là chính sách thương mại/pháp lý của một cửa hàng đang kinh doanh.

## Luồng sử dụng

1. Khách mở Đơn hàng, chọn đơn `DELIVERED`, nhập lý do 10–500 ký tự. Server kiểm tra chủ đơn.
2. Admin chấp nhận hoặc từ chối, kèm ghi chú 3–500 ký tự.
3. Sau khi nhận và kiểm tra **toàn bộ** hàng, admin xác nhận `RECEIVE`. Server hoàn số lượng từng variant theo snapshot đơn.
4. Admin chọn `SIMULATE_REFUND`. Server ghi nhận khoản tín dụng mô phỏng; không yêu cầu/lưu dữ liệu ngân hàng và không chuyển tiền.

```mermaid
stateDiagram-v2
    [*] --> REQUESTED: chủ đơn gửi lý do
    REQUESTED --> APPROVED: admin APPROVE
    REQUESTED --> REJECTED: admin REJECT
    APPROVED --> RECEIVED: admin RECEIVE / hoàn tồn
    RECEIVED --> REFUND_SIMULATED: admin SIMULATE_REFUND
    REJECTED --> [*]
    REFUND_SIMULATED --> [*]
```

`shop_orders.status` vẫn là `DELIVERED` để giữ lịch sử giao hàng. Trạng thái trả hàng ở `order_returns`, xuất tại `OrderDetail.returnRequest`; đơn chưa có yêu cầu trả về `null`. Chưa hỗ trợ mở lại yêu cầu bị từ chối, trả từng dòng/số lượng, đổi hàng hoặc yêu cầu thứ hai.

## API

| Route | Quyền | Nội dung |
|---|---|---|
| `POST /api/orders/{id}/return` | Chủ đơn + CSRF | `{reason}` |
| `GET /api/orders/{id}/return` | Chủ đơn | 404 nếu chưa có yêu cầu hoặc thuộc người khác |
| `GET /api/admin/orders/{id}/return` | ADMIN | Chi tiết yêu cầu |
| `PUT /api/admin/orders/{id}/return` | ADMIN + CSRF | `{action,note}` |

Response: `id,orderId,status,reason,reviewNote,refundAmount,refundMode,requestedAt,updatedAt,events`. `refundMode` luôn là `SIMULATED`; trước bước cuối, `refundAmount` là số tiền **dự kiến**, chưa được ghi nhận. Mỗi event gồm `action,status,note,createdAt`; actor được giữ trong database/audit, không đưa vào DTO công khai.

## Bất biến và transaction

- Mọi mutation khóa `shop_orders` bằng `PESSIMISTIC_WRITE` trước khi đọc/ghi yêu cầu. Unique `order_returns.order_id` bảo vệ một yêu cầu/đơn; unique `(return_id,action)` bảo vệ một event/thao tác.
- Retry cùng lý do đã chuẩn hóa trả yêu cầu hiện có; lý do khác trả 409. Retry admin action cùng ghi chú trả trạng thái hiện tại, kể cả yêu cầu đã tiến xa hơn; ghi chú khác trả 409. Replay không thêm ledger, audit hoặc refund.
- `RECEIVE` khóa variant theo ID tăng dần, cùng thứ tự checkout/hủy. Tồn, inventory ledger, return status, event và audit cùng transaction. Một dòng lỗi rollback tất cả.
- Chỉ `APPROVED` mới nhận hàng; chỉ `RECEIVED` mới mô phỏng hoàn tiền. Service kiểm tra quyền lần nữa ngoài cấu hình HTTP.
- `refundAmount = order.subtotal - order.discount`, chốt từ snapshot khi tạo yêu cầu; không đọc giá catalog hiện tại hoặc số tiền từ client. Phí giao hàng không hoàn. Không cấp lại lượt dùng voucher.
- Trang danh sách batch-load order lines, status history, return cases và return events theo tập ID của trang; không query từng đơn. Trang trống không đọc dữ liệu con. `OrderPageTest` kiểm tra số lần đọc repository không tăng ở kích thước 1/12/60 và dữ liệu mỗi đơn được ghép đúng.
- V6 thêm hai bảng và index trên lịch sử candidate V1–V5, không sửa đơn cũ. Lịch sử nhánh demo `511979e` dùng V4 fingerprint, khác candidate V4 media/V5 fingerprint; xem [ranh giới migration](DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp). Backup và chạy migration trên bản sao trước triển khai. Artifact V5 bỏ qua được hai bảng bổ sung; không xóa bảng khi đã có yêu cầu.

## Báo cáo

Dashboard: `grossRevenue` tổng giá trị đơn đã giao (gồm giao hàng, đã trừ discount), `simulatedRefunds` các tín dụng **đã** ghi nhận, `revenue = grossRevenue - simulatedRefunds`. Đây là doanh thu demo sau hoàn mô phỏng, không phải số dư ngân hàng hoặc lợi nhuận. `returnPending` đếm REQUESTED/APPROVED/RECEIVED.

Báo cáo UTC ghi gross tại ngày giao, khoản giảm tại ngày mô phỏng refund. `SalesDay` có `grossRevenue,simulatedRefunds,revenue,orders`; ngày chỉ có refund xuất hiện với `orders=0`, doanh thu net có thể âm. Không trừ ngược vào ngày giao cũ.

## Tiêu chí nghiệm thu

| Bất biến | Kiểm thử |
|---|---|
| Owner/role/CSRF; không trả trước giao hoặc sau hủy | `ReturnIntegrationTest` |
| Trạng thái, snapshot/voucher, phí giao, replay, báo cáo net | `ReturnIntegrationTest` |
| 10 yêu cầu/nhận hàng/refund đồng thời chỉ một tác động | `MySqlAcceptanceIT.concurrentReturnRetriesCreateOneCaseRestockOnceAndSimulateOneRefund` |
| Dòng thứ hai thất bại rollback dòng đầu/ledger | `MySqlAcceptanceIT.returnReceiptRollsBackEveryLineWhenLaterStockWouldExceedLimit` |
| Approve/reject cạnh tranh chỉ một quyết định thành công | `MySqlAcceptanceIT.conflictingReturnDecisionsHaveOnlyOneWinner` |
| Schema legacy giữ giá/tồn/snapshot | `MySqlAcceptanceIT.explicitBaselinePreservesUnversionedData` |

Đọc `ReturnController` (HTTP), `ReturnService` (quyền/state/transaction), `OrderReturn`/`ReturnEvent` (snapshot/lịch sử), V6 (constraint), `InventoryService` (ledger), `AdminService` (báo cáo). Chỉ kết luận PASS từ lần chạy đã thực thi.

Ngày 07/12/2026, `mvn -B -Pmysql-verify verify` đã chạy thành công trên Windows/JDK 17.0.21: **110 Java/H2 test và 11 MySQL 8.4.13 test**, không fail/error/skip; gồm 12 return HTTP test và ba trường hợp MySQL mới nêu trên. Hai schema MySQL tạm tách biệt khỏi dữ liệu thật. [Bằng chứng và hash source](evidence/returns-verification-20261207.json). Flyway vẫn cảnh báo mức hỗ trợ đã kiểm thử của phiên bản kế thừa dừng ở MySQL 8.1; kết quả acceptance 8.4.13 không thay thế hỗ trợ chính thức. Chưa có kết luận Docker, production hoặc thanh toán thật từ lần chạy này.

Mốc cuối candidate `7101376` có115 Java/H2 test và11 MySQL test, [CI 4/4 job](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834) gồm Compose thật. Con số110 phía trên thuộc lượt kiểm chứng return trước đó; không cộng các suite trùng nhau. Nhánh tích hợp pagination/profile demo cần lần chạy riêng và chưa được xác nhận live từ các bằng chứng này.

Khi phỏng vấn: giải thích khóa đơn trước variant, vì sao client không gửi refundAmount, replay khác payload tạo conflict và vì sao refund mô phỏng không chứng minh chuyển tiền thật. Backlog: thời hạn, trả từng dòng, kiểm định hàng lỗi, payment sandbox có chữ ký và reconciliation.

## Nguồn kỹ thuật đã đối chiếu

- [Spring Data JPA: Locking](https://docs.spring.io/spring-data/jpa/reference/jpa/locking.html): đặt lock mode tại repository; tính đúng vẫn cần transaction và kiểm thử trên database đích.
- [OWASP: IDOR prevention](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html): kiểm tra quyền với đối tượng được tham chiếu; dùng ID khó đoán không thay được owner authorization.
