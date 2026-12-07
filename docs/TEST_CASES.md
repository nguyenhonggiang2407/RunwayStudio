# Test cases và cách chạy

## Java/H2

`./mvnw clean verify` chạy test không cần DB ngoài. Mỗi test ghi dùng transaction rollback. Flyway V1–V6 tạo schema H2 trước khi Hibernate kiểm tra. Đây là chuỗi candidate cho schema mới; đọc [ranh giới migration](DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp) nếu database cũ từng dùng V4 fingerprint.

| Suite | Phạm vi |
|---|---|
| StoreIntegrationTest | Catalog/routes, CSRF, auth thật tạo session, admin deny, quantity/stock, batch atomic, snapshot/idempotency, cancellation/owner/state, duplicate email, validation/error ID, anonymous session state |
| StudioIntegrationTest | Outfit 3 slot save/reload, private read/write/delete, version item-only, slot/variant/category validation, batch add, cart persistence/merge, wardrobe uniqueness/owner, scene draft/publish/unpublish, hotspot version/coords/media/availability, catalog query count/filter, rule size boundary |
| CommerceIntegrationTest | Voucher calculation/cap/expiry/limit/one-per-account, quote non-consuming, rollback, retry keeps new cross-session cart, inventory/audit, delivered-only revenue/report, addresses owner guard |
| SecurityRegressionTest | Limiter 429/Retry-After, peer isolation and window expiry with controlled clock |
| ProductionConfigurationTest | No demo seed, secure cookie/schema validate, CSP/no sensitive actuator, SSE/XSLT advisory preconditions |
| AdminBootstrapTest | Disabled no-op, explicit strong credential requirement, no customer promotion, hash/admin creation, no overwrite |
| PortfolioDemoAccountTest | Profile tường minh, chỉ H2 in-memory, CUSTOMER, credential từ môi trường và từ chối xung đột/prod/mysql |
| ReturnIntegrationTest / OrderPageTest | Quyền/state/replay/hoàn mô phỏng và child query cố định theo trang |

Các test boundary size là parameterized với giá trị ngay dưới/đúng ngưỡng; không gộp số case với số method. Không @Disabled để che failure. Không công bố coverage khi chưa đo.

## MySQL

`./mvnw -Pmysql-verify verify` với DB_URL và LEGACY_DB_URL tới hai schema test rỗng. MySqlAcceptanceIT không nằm trong default surefire, không giả là đã test MySQL nếu chỉ chạy H2.

1. Fresh schema + seed + validate.
2. Price-sort/filter Criteria query trên MySQL.
3. Ba lần lặp, mỗi lần 10 buyer tranh một item cuối: đúng 1 order, stock 0 và một ledger row mới; mọi failure còn lại phải là BadRequest. Timeout/DB exception làm test fail.
4. 10 retry song song cùng buyer/requestId: cùng order ID, một decrement/ledger.
5. Hai cancellation đồng thời: một transition thành công, một restock.
6. Schema v1 chưa version có dữ liệu → baseline 1 tường minh → V2–V6; giữ snapshot/stock, backfill history, FK từ chối orphan.

## Playwright

`npm ci`, `npx playwright install chromium`, `npm run test:e2e`. JAR phải build trước. Tiến trình Java test dùng H2 mem, cổng 4187, readiness; nâng limiter chỉ trong command test vì dùng nhiều fixture. Ba project Chromium 1440×1000, 390×844, 360×800; một worker, không retry che flaky.

- Browse/filter → chọn variant → cart → login boundary.
- UI login → outfit mẫu → đổi variant → save → reload → add-all → quote/voucher → COD → orders/timeline.
- Scene hotspot → dialog variant → add cart → Fit Finder Giày 25.5 cm → size 41 và disclaimer.
- UI admin login → draft editor → tọa độ keyboard → save/draft 404 public → publish → scene public.

Mỗi luồng kiểm tra horizontal overflow và lỗi JavaScript `pageerror`. Screenshot ở docs/screenshots là screenshot Chromium thật, không mockup. Không coi các luồng này là audit a11y đầy đủ hoặc kiểm thử mọi trình duyệt. Không tuyên bố Lighthouse score từ ảnh chụp.

## Security / config

Maven dependency list → `python3 tools/dependency_audit.py --fail-on-high`. Báo raw findings và triage đúng version/ngày hết hạn. `npm audit --audit-level=high`; Gitleaks dir scan working tree có redact. CI lưu report trên GitHub khi được push, nhưng workflow trong ZIP không tự chứng minh một CI run đã thành công.


## Trả hàng

ReturnIntegrationTest kiểm tra owner/role/CSRF, trạng thái, snapshot, retry, phí giao và báo cáo sau hoàn mô phỏng. MySqlAcceptanceIT bổ sung concurrency request/receipt/refund, decision race và rollback nhiều dòng. Tiêu chí và ranh giới tại [RETURNS.md](RETURNS.md).

## Phân trang và ranh giới bằng chứng

Giữ `e2e/paging.spec.js` cho dataset hơn 60 sản phẩm/đơn, lựa chọn Studio qua trang/tìm kiếm và kết quả trả muộn. `e2e/returns.spec.js` và `e2e/orders.spec.js` kiểm chứng luồng mới trên Java/H2 riêng. Candidate `7101376` đã có [CI 4/4 job](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834), mốc 115 Java và 11 MySQL test. Phân trang/profile demo từ `511979e` được tích hợp thêm, nên số test và kết quả release phải lấy từ lần chạy release thực tế; không dùng tổng lịch sử thay thế.
