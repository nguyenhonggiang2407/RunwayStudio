# Licensed editorial photography

Reviewed on **3 and 11 November 2026**. This is a separate addition to the inherited media inventory; it does not establish rights for the rest of the catalog.

| Item | Source and use |
| --- | --- |
| Photo | [Man in brown T-shirt and dark jeans](https://www.pexels.com/photo/man-in-brown-crew-neck-t-shirt-and-black-denim-jeans-3116018/) by **Jonnas Duarte**, Pexels photo 3116018 |
| License | [Pexels License](https://www.pexels.com/license/): website use and modification allowed; do not imply endorsement or resell unaltered copies as stock/prints. The source photo is marked Free. |
| Photography evidence | The source page lists a Canon EOS Rebel T6i, capture date 21 July 2019 and upload date 22 October 2019. No generated photo was used. |
| Application | Homepage City Notes editorial. The pictured clothes are **not mapped to catalog products**, and the interface says so. The person does not endorse this project. |
| Assets | `static/media/licensed/city-editorial-600.webp` and `city-editorial-1200.webp`: 600×900 / 1200×1800, 86,028 / 264,588 bytes. |
| Processing | Pexels CDN resize and WebP encoding, plus responsive CSS crop. No alteration to the person or clothing. Local serving avoids third-party image requests during page viewing. |

The homepage's **Mặc gì, mang gì?** section adds two photographs with the same Pexels license. Both are editorial references, with links to catalog categories for exploring the demo. Neither photo identifies a catalog item.

| Local image | Source | Photography evidence |
| --- | --- | --- |
| `wardrobe-rail-480.webp`, `wardrobe-rail-960.webp` | [Clothing rack, Alena Darmel](https://www.pexels.com/photo/close-up-of-a-clothing-rack-8989864/) | Canon EOS 5D Mark IV |
| `everyday-tote-480.webp`, `everyday-tote-960.webp` | [Brown tote bag, Vie Studio](https://www.pexels.com/photo/brown-tote-bag-on-white-table-8148587/) | Fujifilm X-T3 |

`src/main/resources/licensed-photo-manifest.json` records download URLs, dimensions, byte counts and SHA-256 hashes. `npm run check` verifies the local file signatures and hashes. The hero uses 600w and 1200w variants. The two cards use lazy-loaded 480w and 960w variants. The website serves all variants locally.

## Remaining media review

The candidate retires all 140 upstream files from the static runtime, keeps the historical manifest, and replaces the catalog and six look images with local SVG illustrations. See [ATTRIBUTION](ATTRIBUTION.md). The historical Git objects, screenshots and inherited source rights are not resolved by this runtime change.

All catalog items use clearly described SVG illustrations. No unrelated stock image was assigned to a product. The candidate includes H2/MySQL migrations for media references only; no production database has been modified.

## Responsive derivative - 7 December 2026

Added `city-editorial-800.webp` (800x1200), resized from the existing licensed 1200px file using Pillow LANCZOS, WebP quality82/method6. The original two variants remain; source, license, person and disclosure are unchanged. The manifest records its source, byte count and SHA-256. The Pexels license allowing modification was rechecked on 7 December 2026. Homepage-only early resource discovery uses the same 600/800/1200 srcset as the rendered image; other app routes do not preload this editorial image.

The same image also has 600/800/1200px AVIF variants (Pillow quality55/speed6) selected with a typed picture source; the three WebP variants remain fallback. All six file signatures and checksums are verified. No new photographic source or endorsement was introduced.
