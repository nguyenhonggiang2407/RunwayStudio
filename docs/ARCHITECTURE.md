# Architecture

Modular monolith cùng package `vn.runway.store`, nhóm theo layer hiện có. Database là nguồn sự thật về giá, quyền sở hữu và tồn kho; browser chỉ gửi định danh, số lượng và lựa chọn.

```mermaid
flowchart TD
  UI["Storefront / Studio modules"] --> API["REST controllers / typed DTOs"]
  API --> SEC["Session, CSRF, roles"]
  SEC --> APP["Application services / transactions"]
  APP --> RULE["Owner checks, state rules, idempotency"]
  RULE --> DB["JPA / MySQL or H2"]
  APP -.-> OBS["Audit, inventory ledger, health"]
```

## Các transaction quan trọng

- Checkout khóa account trước để nối idempotency và giỏ DB giữa các session. Kiểm tra requestKey cũ trước khi chạm giỏ. Variant khóa theo ID tăng dần. Tính giá, discount, phí; ghi order/line, giảm tồn, ledger, redemption và history trong cùng transaction. Giỏ chỉ bị consume khi tạo order mới. Exception rollback toàn bộ.
- Hủy khóa order; kiểm tra owner và transition; khóa variant cùng thứ tự; hoàn tồn và history cùng transaction. Hủy lặp không được đi qua transition lần hai.
- Giỏ account khóa account khi ghi/merge. Batch tạo candidate, validate toàn bộ trước khi thay giỏ. Guest cart được phục hồi khi transaction merge rollback. Guest vẫn là session, chỉ giỏ tài khoản tồn tại sau session.
- Outfit/scene update dùng lock và version do client gửi; cập nhật `updatedAt` để edit chỉ đổi item/hotspot vẫn tăng version. Controller public không trả draft/private của người khác; admin curated dùng endpoint riêng.
- Wishlist khóa account và có unique DB với `variantKey=0` cho variant null. Không phụ thuộc cách DB xử lý unique null.

## Query và frontend

Catalog dùng Criteria cho search/filter/sort/paging DB, sau đó lấy tất cả variant cho trang bằng một truy vấn IN. Trang đầy đủ dùng ba statement: products, count, variants. Không trả JPA entity trực tiếp qua các REST controller.

`js/app.js` ghép route và sự kiện chung. `core/` có API/CSRF/state/UI; `pages/` giữ storefront; `studio/` có outfit/scene/admin/wardrobe/fit. Không override `window.fetch`. Legacy `/cart/add.js` gọi batch service, các URL trải nghiệm cũ redirect tới Studio/Scenes mới.

Outfit Studio dùng catalog phân trang, giữ các sản phẩm đã chọn trong bộ nhớ khi đổi trang hoặc từ khóa. Response cũ không thay kết quả mới; món từ outfit đã lưu vẫn xuất hiện trong bộ chọn dù nằm ngoài trang hiện tại. Admin dùng `/api/admin/catalog` và `/api/admin/order-page`, mỗi trang 12 bản ghi; tìm kiếm sản phẩm đặt lại trang đầu.

Hạn chế còn lại: list outfit/scene còn tải detail theo từng record; danh sách đơn đã batch-load theo trang. Bộ chọn sản phẩm của Scene editor và danh sách outfit/scene vẫn cần phân trang riêng. Không suy ra các collection khác đã bỏ giới hạn legacy chỉ từ thay đổi Outfit Studio/admin sản phẩm/đơn.

## Checkout: đường đọc mã và bằng chứng

Bắt đầu từ [OrderService](../src/main/java/vn/runway/store/service/OrderService.java), rồi đối chiếu [AccountRepository](../src/main/java/vn/runway/store/repository/AccountRepository.java), [VariantRepository](../src/main/java/vn/runway/store/repository/VariantRepository.java) và [ShopOrder](../src/main/java/vn/runway/store/model/ShopOrder.java). Hai repository dùng `PESSIMISTIC_WRITE`; `requestKey` của đơn hàng có ràng buộc unique.

```mermaid
sequenceDiagram
  participant C as Client
  participant S as OrderService
  participant D as Database
  C->>S: checkoutCart(account, session, requestId)
  S->>D: Lock account row
  S->>D: Find accountId + requestId
  alt Existing order
    D-->>S: Original order
    alt Matching fingerprint or legacy order
      S-->>C: Return order without clearing new cart
    else Different checkout details
      S-->>C: Return 409 without changing cart or order
    end
  else New order
    S->>D: Read cart and lock variants in ascending ID
    S->>S: Validate stock and calculate price/discount/shipping
    S->>D: Save order, lines, inventory ledger, redemption, history
    S->>D: Clear account cart in the same transaction
    S-->>C: Return new order after transaction completes
  end
```

Account lock tuần tự hóa checkout và giỏ DB của cùng tài khoản. Variant lock bảo vệ tồn kho khi các tài khoản khác nhau mua cùng phân loại. Thứ tự ID nhất quán giảm nguy cơ deadlock giữa các giỏ nhiều dòng; đây không phải cam kết loại bỏ mọi deadlock hoặc chứng minh thông lượng sản xuất.

Idempotency tra theo `accountId:requestId` trước khi đọc giỏ. Đơn mới lưu SHA-256 của thông tin checkout đã chuẩn hóa. Nếu fingerprint khác, server trả `409`. Đơn chưa có fingerprint giữ hành vi replay theo ID để tương thích; trong chuỗi candidate fingerprint được thêm ở V5. Nhánh demo trước đó dùng V4 cho cùng cột, nên database persistent cần đối chiếu theo [DEPLOYMENT](DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp). Giỏ hiện tại có thể đã thay đổi sau lần mua nên fingerprint chỉ dùng dữ liệu trong request checkout. Client giữ ID khi gửi lại cùng yêu cầu và tạo ID mới cho lần mua mới.

| Hành vi cần xem | Test có trong mã nguồn |
| --- | --- |
| Mười tài khoản tranh một sản phẩm cuối | [MySqlAcceptanceIT](../src/test/java/vn/runway/store/MySqlAcceptanceIT.java): `tenBuyersCompeteForLastItem` |
| Nhiều retry cùng key chỉ tạo một đơn | [MySqlAcceptanceIT](../src/test/java/vn/runway/store/MySqlAcceptanceIT.java): `concurrentRetriesCreateOneOrder` |
| Hủy đồng thời chỉ hoàn tồn một lần | [MySqlAcceptanceIT](../src/test/java/vn/runway/store/MySqlAcceptanceIT.java): `concurrentCancellationRestocksOnce` |
| Retry đơn cũ giữ giỏ mới ở session khác | [CommerceIntegrationTest](../src/test/java/vn/runway/store/CommerceIntegrationTest.java): `oldRetryDoesNotEraseNewPersistentCartInAnotherSession` |
| Cùng key nhưng khác thông tin checkout trả 409 và giữ nguyên giỏ | [CommerceIntegrationTest](../src/test/java/vn/runway/store/CommerceIntegrationTest.java): `sameCheckoutKeyRejectsChangedFieldsWithoutChangingCartOrOrder` |
| Checkout thiếu tồn không tạo đơn | [StoreIntegrationTest](../src/test/java/vn/runway/store/StoreIntegrationTest.java): `failedCheckoutRollsBackAllStock` |

Các test MySQL chạy qua profile `mysql-verify`; cần hai schema tạm riêng theo [DEPLOYMENT](DEPLOYMENT.md). [Workflow](../.github/workflows/ci.yml) tách MySQL, Java/browser và quét secret thành các job; xem [kết quả Actions](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/workflows/ci.yml) để phân biệt test có trong mã với test đã chạy. Các trường hợp hữu hạn này không thay thế kiểm thử tải hoặc audit production.

[Baseline](BASELINE.md) và [attribution](ATTRIBUTION.md) phân biệt phần kế thừa với thay đổi. Sơ đồ trên mô tả implementation hiện tại, không xác nhận toàn bộ mã được viết mới hoặc do một người viết.


## Return module

ReturnService xử lý return riêng khỏi trạng thái giao hàng, khóa order rồi variant, ledger/audit/refund simulation nguyên tử. Return DTO không lộ actor hoặc thông tin ngân hàng. V6 thêm constraint một case/đơn và một event/action. Danh sách batch-load cases/events; chi tiết thuật toán và giới hạn tại [RETURNS.md](RETURNS.md).

Danh sách đơn lấy lines và status history bằng hai query `orderId IN (...)`, rồi nhóm theo ID ở service; return cases/events cũng tải theo trang. Không thực hiện hai query lines/history cho từng đơn nữa. `OrderPageTest` kiểm tra số lần gọi child repository cố định với 1/12/60 đơn, scope khách/admin, thứ tự lịch sử và trang trống. Đây là ràng buộc số lần đọc, không phải kết quả đo thông lượng hoặc độ trễ production.
