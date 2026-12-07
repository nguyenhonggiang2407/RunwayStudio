# Deployment và migration

## Trạng thái phát hành 07/12/2026

Bản live được xác nhận trước đợt này: nhánh `deploy/portfolio-2026-11-18`, commit `511979e`. Nhánh `release/portfolio-20261207` tích hợp candidate `7101376` và giữ Studio/admin pagination cùng profile `portfolio-demo`. Kết quả candidate: [CI 4/4 job](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834), gồm container-smoke. Đây là bằng chứng trước tích hợp; phải kiểm tra nhánh phát hành và đối chiếu SHA live sau deploy.

## Ranh giới migration của bản tích hợp

Bản demo `511979e` dùng `V4__checkout_request_fingerprint.sql`. Candidate dùng V4 để retire media, V5 để thêm fingerprint, V6 cho returns. Vì vậy chuỗi V1–V6 dưới đây chỉ áp dụng cho schema mới hoặc database có đúng lịch sử candidate; không phải đường nâng trực tiếp cho database persistent đã chạy V4 của nhánh demo.

Đợt redeploy này nhắm tới dịch vụ Render Free hiện có dùng `jdbc:h2:mem:`: restart tạo database mới và mất toàn bộ tài khoản/đơn/nội dung demo. Xác minh URL datasource thực tế là H2 trong bộ nhớ trước deploy; nếu là file H2/MySQL hoặc có dữ liệu cần giữ, dừng đường redeploy này để backup/restore và thiết kế migration đối chiếu riêng. Không sửa checksum/history, dùng `repair`, `clean` hoặc xóa dữ liệu để ép migration qua.

## Local H2

`./mvnw clean verify` rồi `java -jar target/runway-store-2.0.0.jar`. Windows dùng `mvnw.cmd`. Profile `demo` lắng nghe 127.0.0.1:8080, seed giả, dữ liệu H2 trong `data/`. File H2 tạo bởi nhánh demo cũ có V4 fingerprint thuộc ranh giới lịch sử nêu trên; dùng đường dẫn database riêng cho candidate và giữ file cũ nếu cần dữ liệu. Dừng ứng dụng trước khi sao lưu file H2; không copy một file DB đang ghi.

### Demo portfolio với tài khoản CUSTOMER

Dùng thông tin được cấp cho môi trường demo. Với Bash:

```bash
read -rp 'Email demo: ' RUNWAY_PORTFOLIO_DEMO_EMAIL
read -rsp 'Mật khẩu demo: ' RUNWAY_PORTFOLIO_DEMO_PASSWORD
printf '\n'
export RUNWAY_PORTFOLIO_DEMO_EMAIL RUNWAY_PORTFOLIO_DEMO_PASSWORD
java -jar target/runway-store-2.0.0.jar --spring.profiles.active=portfolio-demo
unset RUNWAY_PORTFOLIO_DEMO_EMAIL RUNWAY_PORTFOLIO_DEMO_PASSWORD
```

Với PowerShell 7:

```powershell
$env:RUNWAY_PORTFOLIO_DEMO_EMAIL = Read-Host 'Email demo'
$env:RUNWAY_PORTFOLIO_DEMO_PASSWORD = Read-Host 'Mật khẩu demo' -MaskInput
try {
  java -jar target\runway-store-2.0.0.jar --spring.profiles.active=portfolio-demo
} finally {
  Remove-Item Env:RUNWAY_PORTFOLIO_DEMO_EMAIL, Env:RUNWAY_PORTFOLIO_DEMO_PASSWORD
}
```

Profile `portfolio-demo` lắng nghe localhost và yêu cầu H2 trong bộ nhớ. Khi dừng tiến trình, dữ liệu demo mất và lần khởi động sau seed lại. Seed giữ tài khoản có sẵn nếu email, quyền và mật khẩu đã khớp. Xung đột khiến khởi động dừng, tránh ghi đè tài khoản. `mysql,prod` dùng cấu hình production riêng. Blueprint Render hiện dùng profile `demo` riêng và cung cấp thông tin đăng nhập ngẫu nhiên.

## MySQL 8.4 mới

Tạo database utf8mb4 và user riêng có quyền với schema này. Đặt biến môi trường ngoài repository:

```sh
export SPRING_PROFILES_ACTIVE=mysql,prod
export DB_URL='jdbc:mysql://localhost:3306/runway_store?serverTimezone=UTC'
export DB_USERNAME=runway
export DB_PASSWORD='your-own-database-password'
java -jar target/runway-store-2.0.0.jar
```

`prod` tắt seed. Khi schema trống, Flyway chạy V1→V2→V3→V4→V5→V6 trước Hibernate validate. V5 thêm cột fingerprint có thể để trống để giữ nguyên dữ liệu và replay của đơn cũ. V6 thêm bảng return/event, không thay đơn cũ; xem docs/RETURNS.md. Không có fallback mật khẩu DB. Không đưa `.env` hay password thật vào Git. Lệnh ví dụ chứa placeholder, không phải credential được cấp sẵn.

Để provision admin đầu tiên, bật **một lần** `RUNWAY_BOOTSTRAP_ENABLED=true`, đặt `RUNWAY_BOOTSTRAP_EMAIL` và `RUNWAY_BOOTSTRAP_PASSWORD` riêng (16–72 byte UTF-8). Sau startup thành công, tắt flag và gỡ password khỏi môi trường chạy. Bootstrap không đổi mật khẩu admin đã có và không nâng customer sẵn có lên admin. Đăng ký public luôn tạo CUSTOMER.

## Database v1 đã có dữ liệu

**Không bật baseline-on-migrate và không chạy V1 vào schema hiện hữu.** V1 mô tả schema nguồn, không phải script chuyển đổi mọi database tùy biến.

1. Dừng ghi, backup đầy đủ và thử restore sang schema kiểm thử riêng.
2. Kiểm kê DDL so với `db/migration/mysql/V1__source_baseline.sql` (H2 dùng thư mục h2). Kiểm tra ID, kiểu/cỡ cột, unique email/requestKey/slug, orphan variant/product/order/line và stock âm. Sửa dữ liệu sai trước khi thêm FK; không bỏ constraint để ép migration qua.
3. Chỉ khi schema đúng baseline và đã restore thử, dùng **Flyway CLI chính thức** với `FLYWAY_URL`, `FLYWAY_USER`, `FLYWAY_PASSWORD`, `FLYWAY_LOCATIONS=filesystem:src/main/resources/db/migration/mysql`, `FLYWAY_BASELINE_VERSION=1`; chạy `flyway baseline`, kiểm tra history, sau đó `flyway migrate` và `flyway validate` trên bản copy trước.
4. Xác nhận snapshot đơn cũ, giá/tồn, đăng nhập, CRUD, checkout/hủy, owner guard và counts. MySqlAcceptanceIT có case tái tạo schema chưa version, chèn dữ liệu cũ rồi baseline/migrate, nhưng không thay thế kiểm thử snapshot của database thật.
5. Lặp quy trình với backup production và cửa sổ bảo trì; chạy app với `ddl-auto=validate`.

Flyway CLI: https://documentation.red-gate.com/fd/command-line-277578359.html. Không đưa password vào command-line argument hoặc log. Không dùng `flyway clean` trên database có dữ liệu cần giữ. MySQL DDL có implicit commit; rollback schema bằng backup đã thử restore, không giả định transaction có thể undo mọi ALTER TABLE. Không dùng `repair` để chuyển lịch sử V4 của nhánh demo sang V4/V5 của candidate.

Giữ catalog thật khi migrate: seed không overwrite dữ liệu cũ. Các ảnh v1 chưa có quyền không được copy vào release; admin phải chọn lại media approved. Nếu chỉ cần demo mới, tạo một schema local riêng; không xóa dữ liệu cũ để lấy seed.

## Docker Compose

Cần Docker/Compose trên máy chạy. Candidate `7101376` đã có job CI container-smoke build và chạy Compose thật; xem liên kết CI ở đầu tài liệu. Kiểm chứng này chưa xác nhận image tích hợp hoặc dịch vụ Render đã triển khai đúng SHA.

1. Copy `.env.example` thành `.env`; điền `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD` riêng. Để prod mặc định.
2. `docker compose up --build` dựng app + MySQL. DB không publish port; app map loopback 8080 để reverse proxy quản lý HTTPS. Kiểm tra `docker compose ps` và `docker compose logs app`.
3. Cấu hình HTTPS reverse proxy tới 127.0.0.1:8080; strip các header Forwarded/X-Forwarded-* từ client và set lại đúng tại proxy. `prod` dùng secure session cookie. Không chạy prod cookie HTTPS trên một URL HTTP rồi kết luận login lỗi.
4. `/actuator/health/readiness` gồm readiness state và DB; liveness tách khỏi DB. Chỉ health/info được expose; chi tiết health không public.

Demo MySQL riêng trên local:

```sh
docker compose -f compose.yaml -f compose.demo.yaml up --build
```

Điền hai password demo riêng trong `.env`; override chỉ dùng `mysql`, không `prod`. Không đưa mode này ra Internet. Thử xong giữ volume theo nhu cầu; không dùng lệnh xóa volume khi còn dữ liệu cần giữ.

## CI MySQL acceptance

Chuẩn bị **hai schema trống, có thể bỏ**: `runway_acceptance` và `runway_legacy`. Truyền DB_URL, LEGACY_DB_URL, DB_USERNAME, DB_PASSWORD. `./mvnw -Pmysql-verify verify` chạy unit/H2 rồi failsafe IT. Không trỏ vào schema dev/prod: case legacy tạo bảng và insert fixture.

CI tạo MySQL service riêng; cùng tài khoản test có quyền trên cả hai schema. Test không biến lỗi deadlock/timeout thành lỗi nghiệp vụ để đạt giả.

## Phát hành và rollback

Gắn version JAR/image và backup trước thay đổi schema. Verify DB, build, smoke và snapshot. Với thay đổi code không đổi schema, có thể quay về artifact tương thích trước đó. Với V2/V3 đã áp dụng, không chạy ứng dụng cũ dựa trên giả định tự động rollback DB; khôi phục backup và artifact khớp khi cần.

Demo Java hiện có tại [Render](https://runwaystudio-portfolio-demo.onrender.com), dùng Docker và H2 tạm. Với bản tích hợp, kiểm tra service vẫn ở plan Free, đúng repository/branch/commit, các biến binding/forwarded headers/cookie HTTPS và datasource in-memory; giữ credential ngẫu nhiên hiện có. Sau deploy, đối chiếu SHA, HTTPS/readiness, đăng ký khách, catalog, Studio, checkout/retry và luồng trả hàng bằng dữ liệu hư cấu; không công bố admin secret. Không coi một lần health 200 là đủ nghiệm thu nghiệp vụ.

## CI cho Compose demo

Job `container-smoke` chạy sau Java/browser, MySQL và secrets. Nó sinh 4 mật khẩu fixture ngẫu nhiên có mask, chạy `docker compose -p runway-ci -f compose.yaml -f compose.demo.yaml up --build --wait --wait-timeout 180`, rồi `python3 tools/verify-container.py`. Chỉ public loopback 8080, không nối production. Sau khi lưu log, xóa đúng stack/volume dùng một lần của job. Kiểm tra xác nhận health, catalog thật trong database demo và checksum/MIME của file AVIF trong image; không chứng minh traffic/capacity hoặc public TLS.
