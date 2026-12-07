import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resources = path.join(root, "src/main/resources");
const staticRoot = path.join(resources, "static");
const json = async (file) => JSON.parse(await readFile(file, "utf8"));
const catalog = await json(path.join(resources, "catalog-seed.json"));
const looks = await json(path.join(staticRoot, "runway-looks.json"));
const hero = await json(path.join(staticRoot, "hero.json"));
const licensed = await json(path.join(resources, "licensed-photo-manifest.json"));
const owned = /^\/media\/owned\/[a-z0-9-]+\.svg$/;
const resourceFile = (url) => path.join(staticRoot, url.slice(1));

for (const entry of ["static/media/original", "original-photo-manifest.json", "static/product-photos.json"]) {
  await assert.rejects(access(path.join(resources, entry)), { code: "ENOENT" }, entry);
}
const slugs = new Set(catalog.map((product) => product.slug));
assert.equal(slugs.size, 11, "catalog product IDs/routes remain complete");
assert.equal(looks.length, 6, "all selectable looks remain");
assert.equal(new Set(looks.map((look) => look.image)).size, 6, "unique look illustrations");
const images = [
  hero.image,
  "/media/owned/scene-city.svg",
  "/media/owned/scene-gallery.svg",
  "/media/owned/scene-weekend.svg",
  "/media/owned/media-placeholder.svg",
  ...catalog.map((product) => product.image),
  ...looks.flatMap((look) => {
    assert.equal(look.products.length, 3);
    assert.ok(look.products.every((slug) => slugs.has(slug)));
    return [look.image, look.preview];
  }),
];
for (const url of new Set(images)) {
  assert.match(url, owned);
  const text = await readFile(resourceFile(url), "utf8");
  assert.match(text, /<svg(?:\s|>)/i);
}
assert.equal(licensed.licenseUrl, "https://www.pexels.com/license/");
assert.match(licensed.source, /^https:\/\/www\.pexels\.com\/photo\/.+-3116018\/$/);
assert.equal(licensed.files.length, 2, "two licensed editorial sizes");
for (const file of licensed.files) {
  assert.match(file.path, /^\/media\/licensed\/[a-z0-9-]+\.webp$/);
  const bytes = await readFile(resourceFile(file.path));
  assert.equal(bytes.length, file.bytes);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), file.sha256);
}
const external = [
  /\b(?:src|poster)\s*=\s*["']\s*(?:https?:)?\/\//i,
  /<image\b[^>]*\b(?:href|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\//i,
  /url\(\s*["']?\s*(?:https?:)?\/\//i,
  /\b(?:image|coverImage|preview|full)\s*:\s*["']\s*(?:https?:)?\/\//i,
];
for (const entry of await readdir(staticRoot, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:html|css|js|svg|json)$/i.test(entry.name)) continue;
  const file = path.join(entry.parentPath || entry.path, entry.name);
  const text = await readFile(file, "utf8");
  assert.ok(!text.includes("/media/original/"), `retired image reference: ${file}`);
  assert.ok(!external.some((re) => re.test(text)), `external image import: ${file}`);
}
console.log("PASS: 11 illustrated products, 6 selectable looks, 3 scene covers and 2 licensed editorial WebPs.");
