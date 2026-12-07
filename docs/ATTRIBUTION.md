# Provenance và media

| Thành phần | Nguồn và phạm vi |
|---|---|
| Java storefront/backend nền | ZIP người dùng cung cấp; được giữ và sửa tăng dần. Chưa xác minh giấy phép cho toàn bộ mã kế thừa. |
| Ý tưởng RunwaySection, ShoeOrbit, SceneRail | Tham khảo IdeaToCodee/runway tại commit `e0219d0082e31af42438ad787a73b988d5e2fa16`. Không phân phối lại implementation, HTML, font, tracker, payment script upstream. |
| 140 ảnh upstream | Đã loại khỏi cây nguồn hiện tại; ảnh còn trong lịch sử cũ và các bản build cũ. Không có bằng chứng quyền sử dụng bao trùm. |
| Sản phẩm và scene | 11 minh họa sản phẩm và ba minh họa scene có sẵn trong `static/media/owned`, do bản nâng cấp trước tạo mới. Không phải ảnh chụp sản phẩm. |
| Sáu look và placeholder | SVG mới do Dot tạo trực tiếp cho đợt này, không dùng ảnh tham chiếu, watermark, phông chữ nhúng hoặc thư viện ngoài. |
| City Notes editorial | Ảnh của Jonnas Duarte, Pexels 3116018; hai bản WebP lưu local. [MEDIA_LICENSES](MEDIA_LICENSES.md). Không ánh xạ quần áo trong ảnh thành sản phẩm. |
| Dependencies | Spring, Maven, MySQL Connector/J, H2, Flyway và Playwright giữ giấy phép tương ứng trong gói. |

Checksum chỉ xác nhận đúng byte, không chứng minh quyền sử dụng. Không gán giấy phép mới cho mã hoặc tài nguyên kế thừa. Các slug cũ giữ tương thích đường dẫn và không hàm ý quan hệ thương mại. [Third-party notices](../THIRD_PARTY_NOTICES.md) · [Thay media](MEDIA_REMEDIATION.md).
