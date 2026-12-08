# Framework lifecycle — 08/12/2026

## Phạm vi

Nâng từ nền release đã Live 0364c995751b0ae30e7a49ef0f5827d59b6f6ee7 sang Boot 4.1.3, vẫn Java 17. Dòng 4.1 còn OSS support đến 31/07/2027 theo [API generations của Spring](https://api.spring.io/projects/spring-boot/generations). Không đổi schema, dữ liệu seed, giao diện hoặc luật nghiệp vụ.

- Starter webmvc, Flyway và test theo module Boot 4.
- Jackson 3: đổi package databind, giữ com.fasterxml.jackson.annotation; datetime xuất ISO qua namespace cấu hình mới.
- AutoConfigureMockMvc chuyển package của Boot 4.
- Cấu hình rõ nullable primitive giữ giá trị0/false như Boot3; thêm regression MockMvc cho null/missing, unknown fields, aliases và ISO Instant. Validation số âm vẫn phải trả400.
- Tomcat 11.0.29 / Servlet 6.1; giữ Log4j 2.26.1.
- Giữ ddl-auto=validate và baseline-on-migrate=false; không sửa migration đã chạy.

## Nghiệm thu

Cần Java clean verify (baseline release:119 tests), OSV runtime audit fail-on-high, MySQL8.4 gồm baseline legacy và concurrency, Chromium1440/390/360 (giữ skip có lý do), Gitleaks và Docker Compose smoke. Kiểm tra API JSON/timestamp, session fixation, CSRF, ownership, snapshot và retry/idempotency qua suite hiện có; bổ sung regression khi có khác biệt thực tế.

Các kết quả của 0364c99 là bằng chứng lịch sử, không là bằng chứng cho nhánh này. Kết quả lần chạy nâng cấp được ghi sau khi CI đạt trạng thái cuối. Chỉ deploy nhánh đang kiểm tra sau các gate; Render Free hiện có, không thay plan hoặc tạo database trả phí.

## Nguồn chính

[Migration Boot4](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide) · [Yêu cầu Java/Servlet](https://docs.spring.io/spring-boot/4.1/system-requirements.html) · [Dependency BOM](https://docs.spring.io/spring-boot/4.1/appendix/dependency-versions/coordinates.html) · [Spring Security7](https://docs.spring.io/spring-security/reference/6.5/migration-7/web.html) · [Tomcat security](https://tomcat.apache.org/security-11.html).

## Lỗi hạ tầng đã giữ bằng chứng

Hai run đầu47977052495 và47977838566 có job MySQL dừng trước test vì wget không tải được Maven3.9.11; container bị skip theo needs. CI cache riêng distribution và thử lại tối đa3 lần chỉ khi wrapper báo lỗi tải wget/curl. Lỗi Java/configuration/build/test không được retry bởi helper này. Bản vá phải chạy lại đầy đủ MySQL và Compose trên SHA cuối.
