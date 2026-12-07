# Roadmap — trạng thái tích hợp 07/12/2026

Ứng viên `7101376` được tích hợp vào nhánh phát hành từ `511979e`. Giữ Outfit Studio/admin pagination, profile tài khoản demo riêng và Everyday Edit của nhánh đã triển khai; bổ sung trả hàng, batch order reads, AVIF hero và media catalog nội bộ. Bản live được xác nhận trước đợt tích hợp vẫn là `511979e`; chỉ cập nhật trạng thái phát hành sau nghiệm thu exact SHA trên Render.

| Nhóm | Đã có trong source tích hợp | Bước tiếp theo |
|---|---|---|
| Dữ liệu và checkout | Transaction, khóa tồn/account, fingerprint/retry, snapshot và ledger | Diễn tập backup/restore trên bản sao persistent nếu cần; không dùng lịch sử V4 demo cũ trực tiếp |
| Trả hàng | Toàn bộ đơn đã giao, duyệt/nhận hàng, hoàn tồn đúng một lần, hoàn tiền mô phỏng | Return-window policy, partial return/exchange trong thay đổi riêng |
| Catalog/Outfit/Admin | DB filter/sort/paging, Studio giữ lựa chọn qua trang/tìm kiếm, admin sản phẩm/đơn 12 dòng | Scene selector và danh sách outfit/scene; đọc collection còn lại theo batch |
| Frontend/media | Responsive, focus/contrast, hero AVIF/WebP, owned catalog, licensed Everyday Edit | Kiểm tra regression tích hợp; manual accessibility trên thiết bị thật |
| Vận hành | Docker/Compose/readiness, candidate CI 4/4 gồm container-smoke | CI nhánh tích hợp, deploy đúng SHA lên dịch vụ Free hiện có, HTTPS/health và nghiệp vụ live |
| Dependency | Java17/Boot3.5.16, raw scan và triage có hạn | Nâng sang dòng Boot OSS được hỗ trợ trong PR riêng; kiểm tra Security/Jackson/Flyway/MySQL |
| Payment | COD và khoản hoàn mô phỏng; chưa có cổng thanh toán | Sandbox có chữ ký webhook/replay/reconciliation khi có provider; không thanh toán thật |
| Portfolio | Source, đường đọc code, test, nguồn và screenshot có phạm vi | Đồng bộ README và bằng chứng release theo SHA đã nghiệm thu |

[CI candidate](https://github.com/nguyenhonggiang2407/RunwayStudio/actions/runs/47848486834): mốc 115 Java và 11 MySQL test. [Báo cáo nâng cấp](FLAGSHIP_UPGRADE_20261207.md) và [phân trang](PAGINATION_REPORT.md) ghi các lượt lịch sử; không cộng số test trùng hoặc dùng số đo candidate làm số đo release tích hợp. [DEVELOPMENT_NEXT](DEVELOPMENT_NEXT.md) là kế hoạch ngày03/12, đã được thay thế về trạng thái returns/pagination bởi tài liệu này.

Không mở rộng major framework, payment, upload, ML/AR hoặc microservices trong đợt redeploy. H2 trong bộ nhớ mất dữ liệu khi restart; xem [ranh giới migration](DEPLOYMENT.md#ranh-giới-migration-của-bản-tích-hợp). Không tuyên bố production-ready, capacity, coverage hay chứng nhận WCAG từ các phép đo hiện có.
