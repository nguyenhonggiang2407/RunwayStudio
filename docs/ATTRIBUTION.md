# Provenance và media

| Thành phần | Nguồn / xử lý trong 2.0 |
|---|---|
| Java storefront và backend nền | ZIP người dùng cung cấp; được giữ và sửa tăng dần |
| Ý tưởng RunwaySection, ShoeOrbit, SceneRail | IdeaToCodee/runway tại commit e0219d0082e31af42438ad787a73b988d5e2fa16; không thấy LICENSE ở nguồn đã kiểm tra |
| 140 ảnh upstream | Bản trước khôi phục 55.000.817 byte; ứng viên đã loại các file khỏi static classpath vì chưa xác minh quyền sử dụng |
| RunwaySection, ShoeOrbit, SceneRail và HTML/font/script upstream | Không phân phối lại implementation, HTML, font, tracker hoặc payment script; không đưa các file ảnh chưa xác minh vào runtime của ứng viên |
| Manifest ảnh gốc | `docs/evidence/retired-original-photo-manifest.json` ghi đường dẫn, SHA-256, URL nguồn và repository/commit upstream cho từng ảnh |
| SVG trong static/media/owned | Hình vector nội bộ có sẵn cho 11 sản phẩm và 3 scene; thêm sáu minh họa bộ phối và một placeholder bằng mã SVG mới, không sao chép ảnh nguồn |
| UI Studio/Scenes và adapter fetch | ES module mới; không phân phối implementation upstream hoặc override fetch toàn cục |
| City Notes editorial | Ảnh chụp thật của Jonnas Duarte, Pexels 3116018, được cấp phép theo Pexels License; 2 bản WebP lưu local. Xem [MEDIA_LICENSES](MEDIA_LICENSES.md). Không ánh xạ trang phục trong ảnh thành sản phẩm catalog. |
| Spring, Maven, MySQL connector, H2, Flyway, Playwright | Dependency chính thức; giấy phép/thông báo nằm trong từng package |

Giao diện ứng viên dùng hình minh họa thay các ảnh gốc; ảnh editorial Pexels vẫn độc lập với catalog. ID, tên, giá, tồn kho và slug giữ nguyên. Screenshot và bằng chứng từ bản cũ mang tính lịch sử; quyền sử dụng của tài sản lịch sử không được xác nhận bởi việc thay thế runtime.

Giữ attribution và khớp checksum chỉ xác nhận nguồn gốc file, không chứng minh quyền sở hữu hay giấy phép sử dụng ảnh. Không thấy LICENSE bao trùm tại commit upstream đã kiểm tra; việc không có LICENSE không cấp quyền cấp phép lại. Dự án không nhận ảnh hoặc implementation upstream là tự tạo và không gán LICENSE mới cho chúng. Các slug cũ được giữ làm route tương thích, không phải tuyên bố liên kết thương hiệu.

Hình và thông tin demo chỉ để trình diễn kỹ thuật, không là hàng hóa/chính sách bán hàng thật. Xem [Third-party notices](../THIRD_PARTY_NOTICES.md) và [baseline](BASELINE.md) để phân biệt lịch sử release sạch với trạng thái media hiện tại.
