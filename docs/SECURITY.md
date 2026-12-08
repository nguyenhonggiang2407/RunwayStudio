# Security

## Cơ chế hiện tại

- Session auth, BCrypt, đổi session ID khi login; CSRF bắt buộc cho mọi POST/PUT/DELETE, kể cả size-recommendations và API admin. Không dùng JWT cho frontend cùng domain.
- `/api/admin/**` yêu cầu ADMIN. `/api/me/**`, orders và checkout yêu cầu đăng nhập; GET `/api/me` public để UI đọc trạng thái phiên. Private resources luôn có owner check trong service và trả 404 cho người khác.
- Cookie HttpOnly/SameSite Lax; prod Secure khi HTTPS. Demo chỉ loopback. CSP cấm inline script, object, external connect và framing. `style-src` còn `unsafe-inline` do template storefront v1 dùng style attribute; giảm inline style là backlog, không tuyên bố CSP đã hoàn toàn strict.
- Login/register giới hạn 20 request/15 phút theo servlet peer; bounded map 4096 peer, expire cửa sổ. Không tin X-Forwarded-For tùy ý. Đây là limiter theo instance; public deployment nhiều instance cần limiter tại edge/shared store. Proxy phải strip/set header đúng.
- Error DTO gồm code, message, fieldErrors, requestId; header X-Request-Id mới do server sinh. Unexpected error không trả stack/message exception; log chỉ requestId và class lỗi. Không log password/token/số đo.
- Giá, phí, voucher và tồn do server tính. Khóa account, order, variant và unique constraint chống race/retry. Không chấp nhận client total làm giá phải trả.
- Admin audit lưu actor/action/target; inventory ledger trong transaction thay đổi tồn. Không ghi địa chỉ hay nội dung tài khoản vào audit event.
- Media admin chỉ chọn SVG có sẵn, path regex và tồn tại classpath; không hỗ trợ upload SVG hoặc URL tùy ý. Số đo Fit Finder không được lưu.

## Dependency lifecycle — 08/12/2026

Nhánh nâng cấp dùng Spring Boot 4.1.3 / Java 17, Spring Framework 7 và Jackson 3 theo [hướng dẫn migration](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide). Starter MVC, Flyway và test chuyển sang module Boot 4 tương ứng; giữ nguyên session, CSRF, authorization và SQL migration. [Yêu cầu nền tảng](https://docs.spring.io/spring-boot/4.1/system-requirements.html).

Tomcat được pin 11.0.29 để giữ các bản vá tháng 11 mà BOM 4.1.3 (11.0.27) chưa bao gồm. Log4j vẫn pin 2.26.1. Không giữ Jackson BOM 2.22.4 vì property đó nay điều khiển Jackson 3. [BOM chính thức](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/coordinates.html).

[Apache](https://tomcat.apache.org/security-11.html) còn liệt kê CVE-2026-133325 cho cluster TLS-PSK/TLS 1.3 và CVE-2026-95517 cho EncryptInterceptor. Cấu hình được commit dùng một embedded Tomcat, không có cluster hoặc EncryptInterceptor. Điều kiện này phải được đánh giá lại nếu đổi topology; không suy luận về cấu hình bên ngoài repository. Bản 11.0.30 chưa phát hành tại thời điểm kiểm tra.

Bằng chứng Boot 3.5.16 và hai raw findings MVC 6.2.19 được giữ ở [audit lịch sử](evidence/dependency-audit-boot3516-20261102.json) và [review lịch sử](SECURITY_REVIEW_20261102.md). Không chuyển ngoại lệ phiên bản 6.2.19 sang Framework 7. Báo cáo quét hiện tại và quyết định xử lý nằm trong evidence/dependency-audit.json và security-triage.json. Gate vẫn fail-closed với HIGH/CRITICAL/UNKNOWN chưa review; lỗi mạng không là kết quả đạt.

OSV chỉ bao phủ dependency runtime Maven đã resolve; không thay pentest, scan image hoặc phát hiện vấn đề chưa công bố. Npm audit và Gitleaks có phạm vi riêng. Không suy ra “zero vulnerabilities” từ kết quả quét.

## Trước host public

Dùng mysql,prod cho dữ liệu cần lưu: secret riêng, seed off, bootstrap admin một lần rồi gỡ password, TLS/proxy đúng và backup/restore đã thử. Demo Render hiện có dùng H2 trong bộ nhớ; không áp dụng lineage Flyway của demo lên database lâu dài có V4 khác checksum. Không repair checksum hoặc chạy lại seed để ép nâng cấp qua. CI và smoke public phải xác minh đúng SHA trước khi ghi nhận phát hành.
