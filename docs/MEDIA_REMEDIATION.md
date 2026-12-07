# Thay media chưa xác minh quyền sử dụng

- 140 ảnh nguồn cũ, tổng 55.000.817 byte, đã loại khỏi cây nguồn mới; lịch sử Git không đổi.
- Catalog giữ nguyên 11 ID/slug và toàn bộ variant. Dùng 11 SVG sản phẩm hiện có, 6 SVG look mới, 3 SVG scene hiện có và một hình dự phòng trung tính; tệp SVG không theo mẫu nhãn hiệu hay dựa trên ảnh upstream.
- Hai ảnh WebP City Notes vẫn giữ nguyên byte và attribution Pexels. Không cấp giấy phép mới cho mã kế thừa; không xem đây là kết luận pháp lý về toàn kho.
- Flyway V4 đổi riêng các URL media cũ trong sản phẩm, hình của dòng đơn và ảnh bìa scene. URL đã biết chuyển sang minh họa tương ứng; URL không rõ dùng placeholder. Không đổi lượng, giá, đơn, chủ sở hữu hay quyền truy cập. Migration cần thử trên bản sao dùng dữ liệu giả và sao lưu trước bất kỳ triển khai nào.
- Các ảnh chụp cũ đã bỏ khỏi cây nguồn để tránh nhầm với revision mới. Kết quả chụp mới, nếu chạy được, nằm trong artifact CI của đúng commit.
- Test nghiệm thu: kiểm tra tệp/URL, bảo toàn hai checksum WebP, browser điều hướng 6 look và ảnh đã loại trả 404, MySQL fixture kiểm tra URL có/không có ánh xạ. So sánh trạng thái CI theo đúng commit.
- Thay đổi chỉ nằm trên nhánh review. Không thay deployment, release cũ, nhánh chính hoặc dữ liệu production. Trước khi phát hành cần phối hợp cập nhật ảnh trong GitHub Profile.
