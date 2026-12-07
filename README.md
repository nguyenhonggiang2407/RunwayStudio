# Runway Studio 2.0

[Live Demo](https://runwaystudio-portfolio-demo.onrender.com) · [Mã nguồn GitHub](https://github.com/nguyenhonggiang2407/RunwayStudio) · [CI đã xác minh](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/41720242244)

**Discover, Style, Save & Shop** — một ứng dụng thương mại thời trang với Outfit Studio và Shop The Scene. Nâng cấp tăng dần từ project Java trong `RunwayStore_Fullstack_Source(1).zip`; giữ package `vn.runway.store`, session/CSRF và các API mua hàng cũ.

**Ứng viên nâng cấp:** ảnh catalog và sáu bộ phối dùng SVG minh họa nội bộ; thêm trả hàng sau giao, hoàn tồn đúng một lần, sổ hoàn tiền mô phỏng và phân trang lịch sử đơn. Nhánh này chưa được xác nhận trên demo công khai. [Phạm vi và bằng chứng](docs/FLAGSHIP_UPGRADE_20261207.md).

![RunwayStudio đang chạy với minh họa catalog nội bộ](docs/screenshots/home-desktop-1440.png)

Ảnh **City Notes** mới trên trang chủ là ảnh chụp thật được cấp phép từ Jonnas Duarte / Pexels, lưu local dạng WebP responsive. [Nguồn, điều kiện và checksum](docs/MEDIA_LICENSES.md). Các ảnh kế thừa chưa xác minh quyền sử dụng đã được loại khỏi static resources trong ứng viên này; ảnh editorial không đại diện cho sản phẩm trong catalog.

## Live Demo

Mở [Runway Studio trên Render](https://runwaystudio-portfolio-demo.onrender.com) để khám phá cửa hàng, Outfit Studio và Shop The Scene. Đăng ký một tài khoản khách mới để thử giỏ hàng và checkout COD bằng thông tin giả; mật khẩu **local demo** bên dưới không dùng được trên bản public.

Bản portfolio dùng **Render Free** và H2 trong bộ nhớ. Dịch vụ có thể ngủ khi không có truy cập nên lần mở đầu có thể chậm; dữ liệu tài khoản, đơn hàng và nội dung đã lưu sẽ mất khi dịch vụ khởi động lại hoặc triển khai lại. Không nhập dữ liệu cá nhân, thanh toán hay đặt giao hàng thật. Xem [cấu hình và giới hạn demo](docs/RENDER_FREE_DEMO.md).

## Chạy nhanh

Cần **JDK 17**. Maven Wrapper tải Maven tự động trong lần đầu; không cần Node để chạy website.

Unix/macOS:

```sh
./mvnw clean verify
java -jar target/runway-store-2.0.0.jar
```

Windows PowerShell:

```powershell
.\mvnw.cmd clean verify
java -jar target\runway-store-2.0.0.jar
```

Mở **http://localhost:8080**. Có thể chạy `RUN_DEMO.sh` hoặc `RUN_DEMO.bat`. Với JAR tải riêng: `java -jar runway-store-2.0.0.jar`.

Profile mặc định `demo` dùng H2 lưu tại `data/runway`, chỉ lắng nghe loopback. Tài khoản **chỉ dành cho local demo**:

| Quyền | Email | Mật khẩu local |
|---|---|---|
| Khách | demo@runway.local | Demo@12345 |
| Admin | admin@runway.local | Admin@12345 |

Không đưa cấu hình `demo` mặc định lên host public. [Blueprint Render Free](docs/RENDER_FREE_DEMO.md) dùng riêng cho demo tạm thời: ghi đè binding, bật cookie HTTPS, dùng H2 trong bộ nhớ và mật khẩu ngẫu nhiên do Render sinh. Với dữ liệu cần lưu lâu dài, dùng profile `mysql,prod` để tắt seed, cấu hình DB và cookie HTTPS; không có mật khẩu admin mặc định. Đọc [hướng dẫn triển khai](docs/DEPLOYMENT.md) để tạo admin lần đầu bằng thông tin riêng.

## Chức năng hiện có

| Nhóm | Hành vi |
|---|---|
| Cửa hàng | Tìm kiếm, lọc danh mục/giá/tồn, phân trang và sắp xếp tại DB; truy vấn variant theo batch |
| Giỏ hàng | Giỏ khách trong session; giỏ đăng nhập lưu DB, ghép guest một lần; thêm nhiều dòng nguyên tử |
| Checkout | COD, snapshot giá, khóa tồn kho. Retry giữ giỏ mới. Đơn mới trả 409 khi dùng lại mã yêu cầu với thông tin khác. |
| Đơn hàng | Lịch sử trạng thái, phân trang khách/admin; hủy và hoàn tồn đúng một lần |
| Aftercare | Trả toàn bộ đơn đã giao; xét duyệt/nhận hàng/hoàn tồn; sổ hoàn tiền mô phỏng theo giá chốt, audit và retry |
| Outfit Studio | Áo/quần/giày/phụ kiện, chọn size, đổi thứ tự; lưu/tải outfit riêng tư; admin curated/public; add-all |
| Shop The Scene | Ảnh minh họa gắn hotspot theo %, xem giá/tồn thật; admin kéo hoặc dùng phím/nhập tọa độ, draft/publish |
| My Wardrobe | Lưu sản phẩm có hoặc không chọn variant; không trùng; cách ly dữ liệu theo tài khoản |
| Fit Finder | Rule theo vòng ngực, vòng eo hoặc chiều dài bàn chân; giải thích, biên rõ; không lưu số đo |
| Commerce | Sổ địa chỉ; voucher hạn dùng/ngưỡng/cap/lượt dùng; quote không tiêu thụ ưu đãi |
| Admin | CRUD sản phẩm/variant; audit thay đổi; ledger tồn; doanh thu đơn đã giao, khoản hoàn mô phỏng và doanh thu demo sau hoàn; báo cáo ngày UTC qua API |

Seed mới có 11 sản phẩm, 50 variant, 1 outfit curated, 3 scenes và 4 bảng size. Giữ ID và slug của 9 sản phẩm cũ để tương thích; thêm quần và túi để phối đủ bộ. Tất cả sản phẩm, giá và bảng size là dữ liệu minh họa.

## Kiểm thử

Minh chứng mới cho ảnh editorial và kiểm thử ngày **03–04/11/2026** nằm trong [VALIDATION](docs/VALIDATION.md): Maven 94 test và browser 18 test trên ứng dụng Java thật. Kết quả local, CI và deployment được ghi riêng.

```sh
./mvnw clean verify
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
```

Playwright mở ứng dụng Java thật bằng H2 tạm tại cổng 4187; chạy desktop 1440 và mobile 390/360, không truy cập database người dùng. Các mật khẩu trong test là fixture dùng cho tiến trình test riêng.

MySQL acceptance chạy trong schema rỗng dùng riêng cho test:

```sh
# Export DB_URL, LEGACY_DB_URL, DB_USERNAME, DB_PASSWORD tới hai schema tạm riêng biệt.
./mvnw -Pmysql-verify verify
```

Xem [TEST_CASES](docs/TEST_CASES.md) và [DEPLOYMENT](docs/DEPLOYMENT.md) trước khi chạy migration trên dữ liệu cũ.

## Kiến trúc và quyết định

Java 17 · Spring Boot 3.5.16 · Spring Security · JPA · Flyway · MySQL 8.4/H2 · HTML/CSS/ES modules. Modular monolith, giữ session+CSRF cùng domain, không thêm JWT hoặc microservices cho dữ liệu demo.

- [Architecture](docs/ARCHITECTURE.md) · [ERD](docs/ERD.md) · [API](docs/API.md)
- [Security](docs/SECURITY.md) · [Baseline](docs/BASELINE.md) · [Roadmap](docs/ROADMAP.md)
- [Nguồn và tài nguyên](docs/ATTRIBUTION.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Kịch bản demo 3–5 phút](docs/demo-script.md)

## Phạm vi chưa hoàn tất

Chưa tích hợp cổng thanh toán sandbox, email, upload ảnh người dùng, tài khoản nhân viên nhiều cấp hoặc ML/AR. Trả hàng hiện chỉ toàn bộ đơn, một yêu cầu mỗi đơn; chưa có trả một phần, đổi hàng hoặc thời hạn chính sách. Hoàn tiền là ghi sổ mô phỏng, không chuyển tiền. Fit Finder dùng bảng minh họa. UI Studio hiện tải tối đa 60 sản phẩm; API catalog có phân trang nhưng bộ chọn Studio cho catalog lớn còn là backlog. Admin UI vẫn tải tối đa 60 sản phẩm; đơn hàng khách/admin đã có phân trang 12 dòng. Xem số đo Lighthouse và phạm vi đo trong báo cáo nâng cấp; chưa đo coverage tổng thể. Bản Live Demo dùng Docker trên Render Free với dữ liệu tạm thời; xem giới hạn ở đầu README. GitHub Actions đã chạy thành công trên mã nguồn public; xem [lần chạy đã xác minh](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/41580405057).

Quét dependency còn hiển thị hai advisory trên Spring MVC 6.2.19; đánh giá điều kiện không áp dụng cho ứng dụng được lưu cùng test và ngày hết hạn, **không xóa cảnh báo khỏi báo cáo**. Spring Boot 3.5 đã hết OSS support; kế hoạch nâng major cần một thay đổi riêng sau release core, theo ràng buộc giữ 3.5.x của roadmap.

Ứng viên loại 140 ảnh upstream khỏi runtime, giữ manifest nguồn và checksum tại [docs/evidence/retired-original-photo-manifest.json](docs/evidence/retired-original-photo-manifest.json) để truy xuất lịch sử. Các sản phẩm giữ nguyên ID, slug, variant, giá và tồn kho; ảnh chuyển sang SVG minh họa. Hai migration Flyway V4 sửa tham chiếu ảnh cũ trong sản phẩm, dòng đơn và scene trên H2/MySQL; chưa chạy trên production. Không cấp quyền mới cho mã/ảnh kế thừa. Xem [nguồn và tài nguyên](docs/ATTRIBUTION.md) và [Third-party notices](THIRD_PARTY_NOTICES.md).
