# Đợt nâng cấp được kiểm chứng - 07/12/2026

Từ main `40c9da8`, giữ ảnh minh họa hợp lệ và migrationV4. Kế thừa sửa fingerprint checkoutV5 (PR24) và Tomcat10.1.62 (PR26), rồi thêmV6 trả hàng. Chưa merge hoặc đổi hosting hiện tại.

## Kết quả sản phẩm

Khách gửi lý do trả toàn bộ đơn đã giao, theo dõi lịch sử và số tiền hàng sau ưu đãi theo snapshot. Admin duyệt/từ chối, xác nhận đã nhận đủ hàng rồi ghi khoản hoàn mô phỏng. Cả UI và API nêu rõ không chuyển tiền. Phí giao hàng được giữ theo chính sách demo; không thu thập dữ liệu ngân hàng.

`REQUESTED → APPROVED → RECEIVED → REFUND_SIMULATED`; hoặc `REQUESTED → REJECTED`. Order vẫn DELIVERED, return là aggregate riêng. Khóa order trước kiểm tra trạng thái và khóa variant theo thứ tự; stock ledger/audit/event cùng transaction. Retry cùng action/note trả trạng thái hiện tại, ghi chú khác xung đột. Hoàn tồn và khoản hoàn được ghi đúng một lần; nhiều dòng rollback toàn bộ khi một dòng lỗi. Owner/ADMIN/CSRF kiểm tra ở backend. Giá hoàn không lấy từ request.

Khách và admin duyệt đơn12 dòng/trang bằng API đã có, truy cập được đơn ngoài60 bản ghi đầu. Page batch đọc lines/history/returns/events, không đọc children từng order. Product và Outfit Studio vẫn có giới hạn riêng đang ở PR21; không coi đã giải quyết hết.

## Kiểm chứng local

| Kiểm tra | Kết quả |
|---|---|
| Maven verify nghiệp vụ trả hàng |110 Java/H2 đạt,0 lỗi/bỏ qua|
| MySQL8.4.13 dùng riêng |11 đạt, gồm cạnh tranh10 request/receive/refund, race approve-reject, rollback và schema legacy→V6|
| Hồi quy đọc batch |49 đạt, gồm5 ca mới kiểm tra số lần đọc không tăng theo page1/12/60|
| Chromium thực |22 đạt trên1440/390/360;2 lượt mốc61 đơn bỏ qua ở mobile vì đã chạy desktop|
| Media /syntax/import |npm run check, minh họa nội bộ và checksum các biến thể của cùng ảnh Pexels|

Backend feature evidence: `docs/evidence/returns-verification-20261207.json`. Full browser trên jar repackaged + static source tại loopback, H2 in-memory; không dùng database hoặc tài khoản thật. CI đúng commit, cross-browser, axe và Lighthouse được ghi bổ sung khi hoàn tất. Không cộng các bộ có test trùng để tạo tổng mới.

![Luồng trả hàng đã ghi nhận mô phỏng](screenshots/return-complete-desktop-1440.png)

## Chạy, migration và vận hành

`./mvnw clean verify` (Windows: `mvnw.cmd`), rồi `java -jar target/runway-store-2.0.0.jar`. Browser: `npm ci`, `npx playwright install chromium`, `npx playwright test`; runner mở Java thật với H2 tạm. MySQL cần hai schema test rỗng riêng theo DEPLOYMENT, rồi `./mvnw -Pmysql-verify verify`.

V6 additive, giữ nguyênV1–V5. Snapshot/backup staging trước migration. Sau khi đã có returns, rollback ứng dụng phải giữ bảng return/event/ledger, không tự trừ tồn hoặc xóa giao dịch đã ghi. Xem `RETURNS.md` cho policy và endpoint. Docker chưa chạy local do môi trường không có Docker; không báo PASS từ buildJava thay thế.

## Giới hạn thật

Không có payment gateway/intent/webhook; COD và hoàn tiền mô phỏng. Chưa có partial return, exchange, thời hạn return hoặc logistics thực. Spring Boot3.5 vẫn là rủi ro vòng đời; Flyway cảnh báo support MySQL được kiểm chứng tới8.1 dù acceptance8.4.13 đạt. Scan dependency chưa phải tuyên bố không có lỗ hổng. PWA, ML/AR, wardrobe đa layer tự do và các hạng mục Master Prompt khác chưa hoàn tất. Không tự chấm100/100; không khẳng định production-ready. Demo public hiện tại và dữ liệu production không được thay đổi bởi kiểm thử local.

## Hiệu năng và đóng gói

Lighthouse13.7.0 / Chrome158, mobile412px/DPR1.75, cache lạnh, simulated RTT150ms/1.638Mbps/CPU4×: Performance98, Accessibility100, Best Practices100, SEO100; LCP2.331s, CLS0, TBT0ms. Đây là phép đo local, chưa đo field INP hay hosting public. Benchmark2979; không so nhân quả với lượt đầu có tốc độ máy khác.

Homepage khám phá ảnh sớm bằng script nhỏ cùng domain, chỉ preload tại trang chủ; checkout không tải ảnh editorial. AVIF600/800/1200 với WebP dự phòng, nguồn gốc và disclosure giữ nguyên. File800AVIF80391byte thay cho142864WebP hoặc264588file1200; không cắt/đổi người hoặc trang phục. Ở390/1440 chỉ một request cho ảnh được chọn. Khối loading giữ chỗ ngoài màn hình đầu để footer không nhảy khi session/catalog đến muộn; regression giữ API lại kiểm chứng cả ba viewport.

Ảnh và metrics: `docs/evidence/performance-20261207.json`, `MEDIA_LICENSES.md`. Bộ3 browser kiểm tra loading/ảnh mới đã đạt. Docker Compose có job CI riêng build/start stack MySQL demo, kiểm tra readiness/catalog và fileAVIF đã đóng gói; chỉ tính PASS khi job thực hoàn tất. Không dùng kiểm tra JAR local thay cho chứng cứ Docker.
