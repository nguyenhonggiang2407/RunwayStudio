# Hướng phát triển — 03/12/2026

Mục tiêu là các luồng nghiệp vụ có bằng chứng cho portfolio Java Backend /
Full-stack. Các mục dưới đây tách phần đang review và đề xuất chưa triển khai.

## 1. Danh mục lớn: đang review

Trước đây Outfit Studio và trang quản trị chỉ dùng 60 sản phẩm/đơn đầu tiên.
API đã có phân trang; thay đổi này nối giao diện vào API hiện có:

- Bộ chọn Outfit Studio tìm theo tên/danh mục, mỗi trang 12 sản phẩm.
- Giữ tên bộ phối, sản phẩm và phân loại đang chọn khi chuyển trang hoặc tìm kiếm.
- Mở outfit đã lưu/chia sẻ có sản phẩm ngoài trang đầu vẫn giữ lựa chọn.
- Admin tìm sản phẩm, chuyển trang sản phẩm/đơn; đổi từ khóa quay về trang đầu.
- Kết quả tìm kiếm cũ không thay thế kết quả mới khi request trả về muộn.

Nghiệm thu dùng database H2 tạm: 65 sản phẩm fixture, ít nhất 65 đơn, đi qua
trang thứ sáu và kiểm tra ở 1440/390/360 px. Không seed dữ liệu lên hosting.
Bộ chọn sản phẩm trong Scene editor và danh sách outfit/scene chưa nằm trong
phạm vi giai đoạn này.

[Báo cáo nghiệm thu: 94 Java và 30 browser test](PAGINATION_REPORT.md).

## 2. Trả hàng sau giao: đề xuất tiếp theo

Tận dụng order state machine, transaction và inventory ledger hiện có. Bản đầu
nên xử lý trả toàn bộ đơn, ghi nhận hoàn tiền thủ công; chưa kết nối thu tiền thật.
Chính sách thời hạn và điều kiện trả cần được xác định trước khi triển khai.

Tiêu chí nghiệm thu:

1. Chỉ chủ đơn đã giao và đủ điều kiện được gửi yêu cầu; tài khoản khác không đọc/sửa được.
2. Admin duyệt/từ chối, sau đó xác nhận nhận hàng; mọi transition có history.
3. Chỉ hoàn tồn khi nhận hàng; bấm lặp hoặc hai request đồng thời không hoàn hai lần.
4. Transition sai hoặc lỗi transaction giữ nguyên trạng thái, tồn và ledger.
5. Kiểm thử MySQL riêng chứng minh tranh chấp, rollback và quyền sở hữu.

Giá trị phỏng vấn: giải thích state machine, idempotency, lock ordering, audit và
vì sao thao tác hoàn tồn phải nằm cùng transaction với trạng thái nhận hàng.

## 3. Truy vấn và vận hành: đề xuất sau đó

- Phân trang Scene editor/outfit và batch detail collections còn lại. Kiểm tra
  query count trên dataset lớn trước khi thêm cache.
- Đo p95 latency, số query và lỗi checkout trên dữ liệu thử; chỉ đặt mục tiêu sau
  khi có baseline. Không công bố số hiệu năng suy đoán.
- Tách nâng Spring Boot major thành PR riêng, kiểm tra Spring Security, Flyway,
  MySQL và security regression. Không mở rộng ngoại lệ advisory vô thời hạn.
- Chỉ tích hợp payment sandbox khi có tài khoản/provider; nghiệm thu chữ ký
  callback, replay, duplicate event, sai số tiền và khôi phục sau timeout.

Main và demo đang chạy không được coi là đã có các mục còn ở trạng thái đề xuất.
