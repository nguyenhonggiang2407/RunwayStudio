# Runway Studio 2.0

[Live Demo](https://runwaystudio-portfolio-demo.onrender.com) · [Chạy cục bộ](#chạy-nhanh) · [Kịch bản demo](docs/demo-script.md) · [GitHub Actions](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/workflows/ci.yml)

**Discover, Style, Save & Shop** — một ứng dụng thương mại thời trang với Outfit Studio và Shop The Scene. Nâng cấp tăng dần từ project Java trong `RunwayStore_Fullstack_Source(1).zip`; giữ package `vn.runway.store`, session/CSRF và các API mua hàng cũ.

## Xem nhanh dự án

- Mở [demo Render](#live-demo) để xem bộ phối, sản phẩm và Shop The Scene, hoặc [chạy cục bộ](#chạy-nhanh) để thử đặt hàng với dữ liệu mẫu.
- Đọc [OrderService](src/main/java/vn/runway/store/service/OrderService.java), [ReturnService](src/main/java/vn/runway/store/service/ReturnService.java) và [kiểm thử MySQL](src/test/java/vn/runway/store/MySqlAcceptanceIT.java) để theo dõi transaction, retry và tranh chấp tồn kho.

## Live Demo

Bản ghi triển khai gần nhất đã đối chiếu: [`48caccab`](https://github.com/nguyenhonggiang2407/RunwayStudio/commit/48caccab5d3d6fd21b64e0e000ef97979dc99f60) trên nhánh `deploy/portfolio-2026-11-18`. [PR #31](https://github.com/nguyenhonggiang2407/RunwayStudio/pull/31) đưa ảnh thời trang gốc trở lại mà không thay luồng đặt hàng. Ảnh kế thừa chưa được xác minh quyền tái sử dụng; ảnh editorial như City Notes được ghi nguồn riêng trong [tài liệu media](docs/MEDIA_LICENSES.md).

| Bằng chứng | Môi trường và giới hạn |
| --- | --- |
| [Demo khách trên Render](https://runwaystudio-portfolio-demo.onrender.com) | Java 17, Spring Boot 4.1.3, H2 trong bộ nhớ. Dữ liệu mẫu có thể mất khi dịch vụ khởi động lại. Không nhập dữ liệu cá nhân hoặc đặt hàng thật. |
| [CI của PR #31](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/48273713200) | Cùng cây nội dung với `48caccab`. Bốn job đạt, gồm MySQL riêng, Java/Chromium, container và kiểm tra thông tin bí mật. Không dùng cơ sở dữ liệu public. |
| [Bổ sung trả hàng, checkout và tồn kho ở PR #29](https://github.com/nguyenhonggiang2407/RunwayStudio/pull/29) | Bằng chứng lịch sử của candidate `7101376`, Spring Boot 3.5.16 với MySQL cô lập. Không phải kết quả trên demo Render. |

Render Free có thể ngủ khi không có truy cập; lần mở đầu có thể mất vài phút. Nếu trang còn tải, có thể đọc [sơ đồ checkout](docs/ARCHITECTURE.md#checkout-đường-đọc-mã-và-bằng-chứng) hoặc [chạy JAR cục bộ](#chạy-nhanh). Thao tác đặt hàng, trả hàng và quản trị nên thử trên bản cục bộ với dữ liệu mẫu. [Cấu hình và giới hạn demo](docs/RENDER_FREE_DEMO.md).

[Ảnh desktop](docs/screenshots/home-desktop-1440.png) và [ảnh điện thoại](docs/screenshots/home-mobile-360.png) là ảnh **lịch sử** của bản trước khi khôi phục ảnh gốc, không phải ảnh chụp của bản Render hiện tại. Kết quả kiểm tra công khai của bản cũ `0364c99` không áp dụng cho bản này.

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

Profile mặc định `demo` dùng H2 lưu tại `data/runway`, chỉ lắng nghe loopback. Catalog mẫu được tạo lúc khởi động. Bạn có thể đăng ký một tài khoản khách, hoặc đặt `RUNWAY_CUSTOMER_PASSWORD` cho khách thử `demo@runway.local`. Biến riêng `RUNWAY_ADMIN_PASSWORD` chỉ dành cho thử quản trị local. Cả hai biến đều không có mật khẩu mặc định.

### Tài khoản portfolio dùng chung

Đặt `RUNWAY_PORTFOLIO_DEMO_EMAIL` và `RUNWAY_PORTFOLIO_DEMO_PASSWORD` trong môi trường của tiến trình rồi chạy:

```sh
java -jar target/runway-store-2.0.0.jar --spring.profiles.active=portfolio-demo
```

Profile này tạo một tài khoản **CUSTOMER** dùng BCrypt và chạy trên H2 trong bộ nhớ. Đăng nhập bằng thông tin đã cấu hình để thử giỏ hàng, checkout COD và outfit riêng. API quản trị yêu cầu quyền ADMIN. Khởi động lại tạo môi trường mẫu mới. Xem [hướng dẫn triển khai](docs/DEPLOYMENT.md) để nhập biến mà không ghi thông tin đăng nhập vào lịch sử lệnh.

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

Candidate `7101376` có [CI 07/12/2026](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834) với 4/4 job thành công; mốc Java cuối là 115 test, MySQL riêng 11 test. Bộ Chromium có 22 lượt đạt và 2 lượt bỏ qua có chủ đích; bằng chứng từng đợt tại [báo cáo nâng cấp](docs/FLAGSHIP_UPGRADE_20261207.md). Các con số này thuộc candidate trước tích hợp, không thay thế kết quả kiểm tra nhánh phát hành. [VALIDATION tháng 11](docs/VALIDATION.md) và [báo cáo phân trang](docs/PAGINATION_REPORT.md) là bằng chứng lịch sử riêng, không cộng các suite trùng nhau.

Source backend tích hợp đã chạy `mvnw.cmd -B clean verify` trên Windows/JDK 17.0.21 ngày 07/12/2026: **119 test đạt, 0 failure/error/skip**, bao gồm test cấu hình tài khoản portfolio được giữ từ nhánh demo. Kiểm tra syntax/import của 17 module và checksum của 10 biến thể ảnh licensed cũng đạt. Đây là kết quả local; browser, MySQL và Compose của SHA phát hành cần đối chiếu CI riêng.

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

Java 17 · Spring Boot 4.1.3 · Spring Security · JPA · Flyway · MySQL 8.4/H2 · HTML/CSS/ES modules. Modular monolith, giữ session+CSRF cùng domain, không thêm JWT hoặc microservices cho dữ liệu demo.

- [Architecture](docs/ARCHITECTURE.md) · [ERD](docs/ERD.md) · [API](docs/API.md)
- [Security](docs/SECURITY.md) · [Baseline](docs/BASELINE.md) · [Roadmap](docs/ROADMAP.md)
- [Nguồn và tài nguyên](docs/ATTRIBUTION.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Kịch bản demo 3–5 phút](docs/demo-script.md)

## Phạm vi chưa hoàn tất

Chưa tích hợp cổng thanh toán sandbox, email, upload ảnh người dùng, tài khoản nhân viên nhiều cấp hoặc ML/AR. Trả hàng hiện chỉ toàn bộ đơn, một yêu cầu mỗi đơn; chưa có trả một phần, đổi hàng hoặc thời hạn chính sách. Hoàn tiền là ghi sổ mô phỏng, không chuyển tiền. Fit Finder dùng bảng minh họa. Outfit Studio có tìm kiếm/phân trang catalog và giữ món đang phối khi đổi trang; admin phân trang sản phẩm/đơn 12 dòng. Bộ chọn Scene editor và danh sách outfit/scene vẫn cần phân trang riêng. Xem số đo Lighthouse và phạm vi đo trong báo cáo nâng cấp; chưa đo coverage tổng thể. Bản Live Demo dùng Docker trên Render Free với dữ liệu tạm thời; xem giới hạn ở đầu README. Bằng chứng candidate được dẫn ở mục Kiểm thử; release tích hợp0364c99 đã được nghiệm thu như mục Live Demo. Nhánh nâng framework có CI và nghiệm thu riêng.

Đợt framework thay Boot 3.5.16 bằng 4.1.3 và Jackson 2 bằng Jackson 3; giữ Java 17, session/CSRF và các migration SQL. Báo cáo dependency cũ được giữ riêng; quét dependency runtime và toàn bộ CI phải đạt trên SHA nâng cấp trước phát hành. [Bảo mật](docs/SECURITY.md) · [Nghiệm thu framework](docs/FRAMEWORK_UPGRADE_20261208.md).

Ứng viên loại 140 ảnh upstream khỏi runtime, giữ manifest nguồn và checksum tại [docs/evidence/retired-original-photo-manifest.json](docs/evidence/retired-original-photo-manifest.json) để truy xuất lịch sử. Các sản phẩm giữ nguyên ID, slug, variant, giá và tồn kho; ảnh chuyển sang SVG minh họa. Migration V4 của candidate sửa tham chiếu ảnh trên H2/MySQL; V5 thêm fingerprint và V6 thêm trả hàng. Nhánh demo cũ từng dùng V4 cho fingerprint: bản tích hợp này nhắm tới Render H2 trong bộ nhớ tạo schema mới khi restart. Database persistent đã chạy V4 cũ cần kế hoạch đối chiếu riêng, không chạy chuỗi mới trực tiếp. Xem [ranh giới migration](docs/DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp). Không cấp quyền mới cho mã/ảnh kế thừa. Xem [nguồn và tài nguyên](docs/ATTRIBUTION.md) và [Third-party notices](THIRD_PARTY_NOTICES.md).
