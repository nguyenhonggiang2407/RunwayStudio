# Nghiệm thu phân trang — 03/12/2026

Nhánh `feat/studio-admin-pagination-20261203`, dựa trên main `2a4d31b`.
Số liệu bên dưới ghi nhận lần nghiệm thu riêng nhánh tính năng trước khi tích hợp.
Nhánh main chưa được merge tự động.

## Tích hợp nhánh demo hiện có — 03/12/2026

Giữ nền demo `69f1ccd` (ảnh có nguồn, tài khoản demo tách biệt và bảo vệ checkout),
bổ sung tính năng từ `7b781eb`. Không đổi Java, schema hoặc cấu hình database.
Bộ test phân trang dùng mật khẩu admin ngẫu nhiên của môi trường E2E hiện tại.

- Local: **100 test Java + 33 test Chromium đạt**, không lỗi/skip; viewport1440/390/360.
- Chỉ tạo fixture 65 sản phẩm/ít nhất65 đơn trong H2 in-memory tại localhost.
- Ảnh Outfit bên dưới chụp lại từ bản tích hợp đang chạy với dữ liệu thử.
- [Bằng chứng tích hợp](evidence/deployment-integration-20261203.json);
  [CI nhánh demo](https://github.com/nguyenhonggiang2407/RunwayStudio/actions?query=branch%3Adeploy%2Fportfolio-2026-11-18).
- [Demo công khai](https://runwaystudio-portfolio-demo.onrender.com): bản Free có thể cần chờ khởi động.

## Nghiệm thu riêng nhánh tính năng (trước tích hợp)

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
