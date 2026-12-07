# Baseline nguồn

Ngày đối chiếu: 02/11/2026. Nguồn `RunwayStore_Fullstack_Source(1).zip`, SHA-256 `e5fb095f716d9aea0eed47115616c3c279d40463a6a583d10bfc7af1eb359b41`.

Import nguyên trạng vào commit `a27fa836d6cb9223ef49bfc1e3e3d1bd613d1d7d`, tag `v1-baseline`, branch `baseline/runway-store-v1`. Công việc nâng cấp ở `upgrade/runway-studio-2`. Baseline được chạy lại: 16 test pass, 0 lỗi, 0 skipped; log `evidence/baseline-maven-test.txt`.

Trong phiên làm việc có khởi tạo lại môi trường. Bản nâng cấp được khôi phục từ thay đổi đã ghi lại và kiểm thử lại; kết quả trong VALIDATION là kết quả của gói khôi phục, không lấy số cũ làm bằng chứng thay thế.

Giữ ID/slug nguồn, route sản phẩm, cấu trúc cart/order cũ, session/CSRF, COD, snapshot giá, khóa variant, quy tắc chuyển trạng thái. Tách controller/service; thêm các bảng phiên bản mới bằng Flyway. Không đổi toàn bộ package hoặc viết lại nền tảng.

Bản baseline riêng tư và ZIP gốc từng chứa tài nguyên tham khảo chưa rõ giấy phép. Revision lịch sử `70f51e06` khôi phục 140 file; bản thay media hiện tại loại chúng khỏi cây nguồn. Xem [phạm vi thay media](MEDIA_REMEDIATION.md).

Manifest và ảnh cũ chỉ còn trong revision lịch sử. HTML, font, tracker, payment script và implementation upstream không được đưa trở lại.

Checksum xác nhận tính nguyên vẹn và nguồn gốc, không xác nhận quyền sở hữu hay giấy phép ảnh. Không thấy LICENSE bao trùm tại commit upstream đã kiểm tra; dự án không tự nhận quyền hoặc cấp phép lại các ảnh này. Xem [ATTRIBUTION](ATTRIBUTION.md) và [Third-party notices](../THIRD_PARTY_NOTICES.md).

Danh sách file nguồn và checksum: `baseline-inventory.json`.
