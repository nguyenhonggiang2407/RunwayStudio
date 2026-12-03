# Nghiệm thu phân trang — 03/12/2026

Nhánh `feat/studio-admin-pagination-20261203`, dựa trên main `2a4d31b`.
Thay đổi giao diện đang review, chưa merge hoặc triển khai lên hosting.

- `npm run check`: cú pháp/import 15 module; 140 ảnh gốc giữ checksum, các ảnh
  editorial và mapping hiện có đạt kiểm tra. Không sửa ảnh hoặc dữ liệu catalog.
- Maven verify: **94 test đạt**, 0 lỗi, 0 skip. Không thay Java/schema/pricing.
- Playwright: **30 test đạt**, 0 lỗi, 0 skip; desktop1440, mobile390 và360.
- 12 trường hợp mới kiểm tra 65 sản phẩm, ít nhất65 đơn, giữ lựa chọn/trang,
  mở outfit có sản phẩm ngoài trang đầu, reset trang khi đổi từ khóa và request cũ
  trả muộn không thay kết quả mới. 18 trường hợp hồi quy vẫn đạt.
- Test tạo dữ liệu qua API của ứng dụng Java thật ở localhost4187 với H2 in-memory.
  Không tạo tài khoản, sản phẩm hoặc đơn trên demo/production.

[Kết quả từng trường hợp và hash nguồn chuẩn hóa LF](evidence/pagination-20261203.json).
Test checkout cũ chọn đúng outfit seed, thay vì giả định hệ thống chỉ có một outfit
public sau khi bổ sung fixture cho pagination. Không bỏ assertion nghiệp vụ.

Ảnh Outfit Studio được chụp từ ứng dụng đang chạy với dữ liệu thử; tổng catalog
trong ảnh bao gồm fixture, không phải dữ liệu của hosting:

- [Desktop1440](screenshots/outfit-desktop-1440.png)
- [Mobile390](screenshots/outfit-mobile-390.png)
- [Mobile360](screenshots/outfit-mobile-360.png)

Giới hạn: chưa phân trang Scene editor hoặc danh sách outfit/scene; chưa giải quyết
N+1 khi tải detail từng đơn. Các đề xuất tiếp theo nằm trong [kế hoạch phát triển](DEVELOPMENT_NEXT.md).
