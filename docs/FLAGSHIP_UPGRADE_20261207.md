# Đợt nâng cấp được kiểm chứng - 07/12/2026

Bằng chứng dưới đây thuộc candidate `7101376` phát triển từ main `40c9da8`: media-retirement V4, fingerprint V5 (PR24), Tomcat10.1.62 (PR26) và returns V6. [CI candidate](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834) đã đạt4/4 job. Nhánh phát hành07/12 tích hợp candidate vào `511979e`, giữ pagination/profile demo/Everyday Edit của nhánh triển khai. Source tích hợp cần kiểm thử và nghiệm thu deploy riêng; bản live được xác nhận trước đợt này vẫn là `511979e`.

## Kết quả sản phẩm

Khách gửi lý do trả toàn bộ đơn đã giao, theo dõi lịch sử và số tiền hàng sau ưu đãi theo snapshot. Admin duyệt/từ chối, xác nhận đã nhận đủ hàng rồi ghi khoản hoàn mô phỏng. Cả UI và API nêu rõ không chuyển tiền. Phí giao hàng được giữ theo chính sách demo; không thu thập dữ liệu ngân hàng.

`REQUESTED → APPROVED → RECEIVED → REFUND_SIMULATED`; hoặc `REQUESTED → REJECTED`. Order vẫn DELIVERED, return là aggregate riêng. Khóa order trước kiểm tra trạng thái và khóa variant theo thứ tự; stock ledger/audit/event cùng transaction. Retry cùng action/note trả trạng thái hiện tại, ghi chú khác xung đột. Hoàn tồn và khoản hoàn được ghi đúng một lần; nhiều dòng rollback toàn bộ khi một dòng lỗi. Owner/ADMIN/CSRF kiểm tra ở backend. Giá hoàn không lấy từ request.

Khách và admin duyệt đơn12 dòng/trang bằng API đã có, truy cập được đơn ngoài60 bản ghi đầu. Page batch đọc lines/history/returns/events, không đọc children từng order. Trong candidate độc lập, Product/Outfit Studio chưa có thay đổi PR21. Source tích hợp giữ pagination Studio/admin từ nhánh demo, không quay lại giới hạn60 dòng. Scene selector và danh sách outfit/scene còn backlog riêng.

## Kiểm chứng local

| Kiểm tra | Kết quả |
|---|---|
| Maven verify nghiệp vụ trả hàng |110 Java/H2 đạt,0 lỗi/bỏ qua|
| MySQL8.4.13 dùng riêng |11 đạt, gồm cạnh tranh10 request/receive/refund, race approve-reject, rollback và schema legacy→V6|
| Hồi quy đọc batch |49 đạt, gồm5 ca mới kiểm tra số lần đọc không tăng theo page1/12/60|
| Chromium thực |22 đạt trên1440/390/360;2 lượt mốc61 đơn bỏ qua ở mobile vì đã chạy desktop|
| Media /syntax/import |npm run check, minh họa nội bộ và checksum các biến thể của cùng ảnh Pexels|

Backend feature evidence: `docs/evidence/returns-verification-20261207.json`. Full browser trên jar repackaged + static source tại loopback, H2 in-memory; không dùng database hoặc tài khoản thật. Mốc cuối candidate có115 Java/H2 test và11 MySQL test; không cộng110 với49 vì trùng suite. CI đúng candidate đã hoàn tất ở liên kết đầu tài liệu; source tích hợp cần kết quả riêng. Không cộng các bộ có test trùng để tạo tổng mới.

![Luồng trả hàng đã ghi nhận mô phỏng](screenshots/return-complete-desktop-1440.png)

## Chạy, migration và vận hành

`./mvnw clean verify` (Windows: `mvnw.cmd`), rồi `java -jar target/runway-store-2.0.0.jar`. Browser: `npm ci`, `npx playwright install chromium`, `npx playwright test`; runner mở Java thật với H2 tạm. MySQL cần hai schema test rỗng riêng theo DEPLOYMENT, rồi `./mvnw -Pmysql-verify verify`.

V6 additive trên lịch sử candidate V1–V5. Nhánh demo cũ từng dùng V4 cho fingerprint, khác V4 media/V5 fingerprint ở candidate: chỉ redeploy trực tiếp vào Render H2 in-memory tạo schema mới. Database persistent cần đối chiếu lịch sử riêng; xem [DEPLOYMENT](DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp). Snapshot/backup staging trước migration. Sau khi đã có returns, rollback ứng dụng phải giữ bảng return/event/ledger, không tự trừ tồn hoặc xóa giao dịch đã ghi. Xem `RETURNS.md` cho policy và endpoint. Máy local không có Docker; candidate đã được build/start Compose thật bởi job container-smoke trong CI, không suy ra image tích hợp hoặc public deployment đã đạt.

## Giới hạn thật

Không có payment gateway/intent/webhook; COD và hoàn tiền mô phỏng. Chưa có partial return, exchange, thời hạn return hoặc logistics thực. Spring Boot3.5 vẫn là rủi ro vòng đời; Flyway cảnh báo support MySQL được kiểm chứng tới8.1 dù acceptance8.4.13 đạt. Scan dependency chưa phải tuyên bố không có lỗ hổng. PWA, ML/AR, wardrobe đa layer tự do và các hạng mục Master Prompt khác chưa hoàn tất. Không tự chấm100/100; không khẳng định production-ready. Demo public hiện tại và dữ liệu production không được thay đổi bởi kiểm thử local.

## Hiệu năng và đóng gói

Lighthouse13.7.0 / Chrome158, mobile412px/DPR1.75, cache lạnh, simulated RTT150ms/1.638Mbps/CPU4×: Performance98, Accessibility100, Best Practices100, SEO100; LCP2.331s, CLS0, TBT0ms. Đây là phép đo local trên candidate, chưa đo field INP, hosting public hoặc source tích hợp. Benchmark2979; không so nhân quả với lượt đầu có tốc độ máy khác.

Homepage khám phá ảnh sớm bằng script nhỏ cùng domain, chỉ preload tại trang chủ; checkout không tải ảnh editorial. AVIF600/800/1200 với WebP dự phòng, nguồn gốc và disclosure giữ nguyên. File800AVIF80391byte thay cho142864WebP hoặc264588file1200; không cắt/đổi người hoặc trang phục. Ở390/1440 chỉ một request cho ảnh được chọn. Khối loading giữ chỗ ngoài màn hình đầu để footer không nhảy khi session/catalog đến muộn; regression giữ API lại kiểm chứng cả ba viewport.

Source tích hợp giữ4 biến thể ảnh Everyday Edit đã cấp phép từ nhánh demo cùng6 biến thể City Notes, tổng10 licensed variants. Screenshot và số đo candidate không chứng minh đã kiểm tra lại layout/hiệu năng của tổ hợp này.

Ảnh và metrics: `docs/evidence/performance-20261207.json`, `MEDIA_LICENSES.md`. Bộ3 browser kiểm tra loading/ảnh mới đã đạt. Docker Compose có job CI riêng build/start stack MySQL demo, kiểm tra readiness/catalog và fileAVIF đã đóng gói; job candidate đã thành công ở CI dẫn đầu tài liệu. Không dùng kiểm tra JAR local thay cho chứng cứ Docker.
