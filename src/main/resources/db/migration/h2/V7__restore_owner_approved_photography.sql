-- Owner-approved photograph restoration. V1–V6 remain immutable.
-- Match exact seeded IDs and old image paths; preserve custom edits and every order snapshot.
UPDATE products SET image='/media/original/142cdfb8d091c73785babbcc.png' WHERE id=10893259735345 AND image='/media/owned/studio-runner.svg';
UPDATE products SET image='/media/original/1c78ff39daa4f1dcaa860c56.webp' WHERE id=10883669492017 AND image='/media/owned/city-blazer.svg';
UPDATE products SET image='/media/original/7b0f3b34584867675c5aa9d2.webp' WHERE id=10883676602673 AND image='/media/owned/cloud-hoodie.svg';
UPDATE products SET image='/media/original/42e6b2fb5741d1b042fe89bf.webp' WHERE id=10883683352881 AND image='/media/owned/night-hoodie.svg';
UPDATE products SET image='/media/original/22d0e352d03845b8182fbe86.webp' WHERE id=10883670835505 AND image='/media/owned/daily-sweat.svg';
UPDATE products SET image='/media/original/c46bfe1cfe7f57185fbde871.webp' WHERE id=10883680895281 AND image='/media/owned/box-sweat.svg';
UPDATE products SET image='/media/original/01c3ed182464a6c974298f41.png' WHERE id=10893258359089 AND image='/media/owned/orbit-runner.svg';
UPDATE products SET image='/media/original/bc656f4b81807ffac0d7baa3.png' WHERE id=10893258457393 AND image='/media/owned/court-runner.svg';
UPDATE products SET image='/media/original/d8c5b8edc0c268d1881564e0.webp' WHERE id=10883673653553 AND image='/media/owned/essential-tee.svg';

UPDATE scene_hotspots SET y_percent=31 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='city' AND cover_image='/media/owned/scene-city.svg') AND product_id=10883670835505 AND x_percent=50 AND y_percent=40;
UPDATE scene_hotspots SET y_percent=69 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='city' AND cover_image='/media/owned/scene-city.svg') AND product_id=2026009 AND x_percent=50 AND y_percent=69;
UPDATE scene_hotspots SET y_percent=96 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='city' AND cover_image='/media/owned/scene-city.svg') AND product_id=10893259735345 AND x_percent=60 AND y_percent=83;
UPDATE scenes SET cover_image='/media/original/50183a72cbfe3056fbabb0dc.webp', alt_text=CASE WHEN alt_text='Minh họa trang phục trong không gian thiết kế Runway Studio.' THEN 'Ảnh người mẫu mặc áo len xám và quần jeans rộng trên nền trắng.' ELSE alt_text END WHERE slug='city' AND cover_image='/media/owned/scene-city.svg';

UPDATE scene_hotspots SET y_percent=31 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='gallery' AND cover_image='/media/owned/scene-gallery.svg') AND product_id=10883673653553 AND x_percent=50 AND y_percent=40;
UPDATE scene_hotspots SET y_percent=69 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='gallery' AND cover_image='/media/owned/scene-gallery.svg') AND product_id=2026009 AND x_percent=50 AND y_percent=69;
UPDATE scene_hotspots SET y_percent=96 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='gallery' AND cover_image='/media/owned/scene-gallery.svg') AND product_id=10893259735345 AND x_percent=60 AND y_percent=83;
UPDATE scenes SET cover_image='/media/original/498c3e470b0739761850711d.webp', alt_text=CASE WHEN alt_text='Minh họa trang phục trong không gian thiết kế Runway Studio.' THEN 'Ảnh người mẫu mặc áo thun trắng và quần jeans rộng trên nền trắng.' ELSE alt_text END WHERE slug='gallery' AND cover_image='/media/owned/scene-gallery.svg';

UPDATE scene_hotspots SET y_percent=31 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='weekend' AND cover_image='/media/owned/scene-weekend.svg') AND product_id=10883670835505 AND x_percent=50 AND y_percent=40;
UPDATE scene_hotspots SET y_percent=69 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='weekend' AND cover_image='/media/owned/scene-weekend.svg') AND product_id=2026009 AND x_percent=50 AND y_percent=69;
UPDATE scene_hotspots SET y_percent=96 WHERE scene_id IN (SELECT id FROM scenes WHERE slug='weekend' AND cover_image='/media/owned/scene-weekend.svg') AND product_id=10893259735345 AND x_percent=60 AND y_percent=83;
UPDATE scenes SET cover_image='/media/original/0fec4316ef2291db71050c83.webp', alt_text=CASE WHEN alt_text='Minh họa trang phục trong không gian thiết kế Runway Studio.' THEN 'Ảnh người mẫu mặc áo màu olive và quần rộng màu nâu trên nền trắng.' ELSE alt_text END WHERE slug='weekend' AND cover_image='/media/owned/scene-weekend.svg';
