-- Replace only retired media URLs. Preserve all product/order IDs, amounts and quantities.
UPDATE products SET image = CASE image
  WHEN '/media/original/142cdfb8d091c73785babbcc.png' THEN '/media/owned/studio-runner.svg'
  WHEN '/media/original/da74346be241d2eaf8161a8f.png' THEN '/media/owned/studio-runner.svg'
  WHEN '/media/original/1c78ff39daa4f1dcaa860c56.webp' THEN '/media/owned/city-blazer.svg'
  WHEN '/media/original/896c3a67d1c9b3380d689b1d.webp' THEN '/media/owned/city-blazer.svg'
  WHEN '/media/original/7b0f3b34584867675c5aa9d2.webp' THEN '/media/owned/cloud-hoodie.svg'
  WHEN '/media/original/f99e2469ea16ea6530a365b5.webp' THEN '/media/owned/cloud-hoodie.svg'
  WHEN '/media/original/42e6b2fb5741d1b042fe89bf.webp' THEN '/media/owned/night-hoodie.svg'
  WHEN '/media/original/3252e696001b1ca8b31a0bdf.webp' THEN '/media/owned/night-hoodie.svg'
  WHEN '/media/original/22d0e352d03845b8182fbe86.webp' THEN '/media/owned/daily-sweat.svg'
  WHEN '/media/original/560349d182754492e1a53ab1.webp' THEN '/media/owned/daily-sweat.svg'
  WHEN '/media/original/c46bfe1cfe7f57185fbde871.webp' THEN '/media/owned/box-sweat.svg'
  WHEN '/media/original/44a62391912df366d2993e37.webp' THEN '/media/owned/box-sweat.svg'
  WHEN '/media/original/01c3ed182464a6c974298f41.png' THEN '/media/owned/orbit-runner.svg'
  WHEN '/media/original/13d7a253777a738a07264505.png' THEN '/media/owned/orbit-runner.svg'
  WHEN '/media/original/bc656f4b81807ffac0d7baa3.png' THEN '/media/owned/court-runner.svg'
  WHEN '/media/original/7bae9f8738200a7da1904c9d.png' THEN '/media/owned/court-runner.svg'
  WHEN '/media/original/d8c5b8edc0c268d1881564e0.webp' THEN '/media/owned/essential-tee.svg'
  WHEN '/media/original/9001172da7c2d1b97ccf606c.webp' THEN '/media/owned/essential-tee.svg'
  ELSE '/media/owned/media-placeholder.svg' END
WHERE image LIKE '/media/original/%';

UPDATE order_lines SET image = CASE image
  WHEN '/media/original/142cdfb8d091c73785babbcc.png' THEN '/media/owned/studio-runner.svg'
  WHEN '/media/original/da74346be241d2eaf8161a8f.png' THEN '/media/owned/studio-runner.svg'
  WHEN '/media/original/1c78ff39daa4f1dcaa860c56.webp' THEN '/media/owned/city-blazer.svg'
  WHEN '/media/original/896c3a67d1c9b3380d689b1d.webp' THEN '/media/owned/city-blazer.svg'
  WHEN '/media/original/7b0f3b34584867675c5aa9d2.webp' THEN '/media/owned/cloud-hoodie.svg'
  WHEN '/media/original/f99e2469ea16ea6530a365b5.webp' THEN '/media/owned/cloud-hoodie.svg'
  WHEN '/media/original/42e6b2fb5741d1b042fe89bf.webp' THEN '/media/owned/night-hoodie.svg'
  WHEN '/media/original/3252e696001b1ca8b31a0bdf.webp' THEN '/media/owned/night-hoodie.svg'
  WHEN '/media/original/22d0e352d03845b8182fbe86.webp' THEN '/media/owned/daily-sweat.svg'
  WHEN '/media/original/560349d182754492e1a53ab1.webp' THEN '/media/owned/daily-sweat.svg'
  WHEN '/media/original/c46bfe1cfe7f57185fbde871.webp' THEN '/media/owned/box-sweat.svg'
  WHEN '/media/original/44a62391912df366d2993e37.webp' THEN '/media/owned/box-sweat.svg'
  WHEN '/media/original/01c3ed182464a6c974298f41.png' THEN '/media/owned/orbit-runner.svg'
  WHEN '/media/original/13d7a253777a738a07264505.png' THEN '/media/owned/orbit-runner.svg'
  WHEN '/media/original/bc656f4b81807ffac0d7baa3.png' THEN '/media/owned/court-runner.svg'
  WHEN '/media/original/7bae9f8738200a7da1904c9d.png' THEN '/media/owned/court-runner.svg'
  WHEN '/media/original/d8c5b8edc0c268d1881564e0.webp' THEN '/media/owned/essential-tee.svg'
  WHEN '/media/original/9001172da7c2d1b97ccf606c.webp' THEN '/media/owned/essential-tee.svg'
  ELSE '/media/owned/media-placeholder.svg' END
WHERE image LIKE '/media/original/%';

-- Covers on older demo databases must not become broken URLs.
UPDATE scenes SET
  alt_text = 'Minh họa vector cho bộ phối; ảnh cũ không còn được phục vụ.',
  cover_image = CASE cover_image
    WHEN '/media/original/50183a72cbfe3056fbabb0dc.webp' THEN '/media/owned/scene-city.svg'
    WHEN '/media/original/498c3e470b0739761850711d.webp' THEN '/media/owned/scene-gallery.svg'
    WHEN '/media/original/0fec4316ef2291db71050c83.webp' THEN '/media/owned/scene-weekend.svg'
    ELSE '/media/owned/media-placeholder.svg' END
WHERE cover_image LIKE '/media/original/%';
