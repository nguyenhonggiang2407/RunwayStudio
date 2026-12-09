import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const resources = path.join(root, "src/main/resources");
const staticRoot = path.join(resources, "static");
const json = async (file) => JSON.parse(await readFile(file, "utf8"));
const catalog = await json(path.join(resources, "catalog-seed.json"));
const photos = await json(path.join(staticRoot, "product-photos.json"));
const looks = await json(path.join(staticRoot, "runway-looks.json"));
const licensed = await json(path.join(resources, "licensed-photo-manifest.json"));
const retired = await json(path.join(root, "docs/evidence/retired-original-photo-manifest.json"));
assert.equal(retired.files.length, 140, "historical provenance retained");
const owned = /^\/media\/owned\/[a-z0-9-]+\.svg$/;
async function verifyOwned(uri) {
  assert.match(uri, owned);
  const data = await readFile(path.join(staticRoot, "." + uri), "utf8");
  assert.match(data, /<svg\b/);
}
assert.equal(licensed.licenseUrl, "https://www.pexels.com/license/");
assert.equal(licensed.files.length, 6);
const licensedFiles = [licensed, ...licensed.relatedPhotos].flatMap(photo => photo.files);
assert.deepEqual((await readdir(path.join(staticRoot, "media/licensed"))).sort(), licensedFiles.map(file => path.basename(file.path)).sort());
for (const file of licensedFiles) {
  assert.match(file.path, /^\/media\/licensed\/[a-z0-9-]+\.(?:webp|avif)$/);
  const bytes = await readFile(path.join(staticRoot, "." + file.path));
  assert.equal(bytes.length, file.bytes);
  if (file.path.endsWith(".avif")) {
    assert.equal(bytes.toString("ascii", 4, 8), "ftyp");
    assert.equal(bytes.toString("ascii", 8, 12), "avif");
  } else {
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  }
  assert.equal(createHash("sha256").update(bytes).digest("hex"), file.sha256);
}
const originals=await json(path.join(root,'ORIGINAL_ASSETS_MANIFEST.json'));
assert.equal(originals.owner_publication_approval.approved,true,'Public photography needs explicit owner approval');
const originalPaths=new Map(originals.files.map(f=>[f.original_path,f]));
async function verifyPhoto(uri){const file=originalPaths.get(uri);assert(file,'Unlisted original photo');assert.equal(createHash('sha256').update(await readFile(path.join(staticRoot,'.'+uri))).digest('hex'),file.sha256);}
for (const item of catalog) if(originalPaths.has(item.image))await verifyPhoto(item.image);else{assert(originals.no_original_photo_exists_for.includes(item.slug));await verifyOwned(item.image);}
for (const [slug, pair] of Object.entries(photos)) {
  const item = catalog.find((p) => p.slug === slug);
  assert.ok(item, "unknown product slug");
  assert.equal(pair.image, item.image);
  await verifyPhoto(pair.image);
  await verifyPhoto(pair.full);
}
assert.equal(looks.length, 6);
assert.equal(new Set(looks.map((look) => look.image)).size, 6);
for (const look of looks) {
  await verifyPhoto(look.image);
  await verifyPhoto(look.preview);
  assert.equal(look.products.length, 3);
  assert.ok(look.products.every((slug) => catalog.some((p) => p.slug === slug)));
}
await verifyOwned((await json(path.join(staticRoot, "hero.json"))).image);
const externalImages = [
  /\b(?:src|poster)\s*=\s*["']\s*(?:https?:)?\/\//i,
  /<image\b[^>]*\b(?:href|xlink:href)\s*=\s*["']\s*(?:https?:)?\/\//i,
  /url\(\s*["']?\s*(?:https?:)?\/\//i,
  /\b(?:image|coverImage|preview|full)\s*:\s*["']\s*(?:https?:)?\/\//i,
];
for (const entry of await readdir(staticRoot, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(?:html|css|js|svg|json)$/i.test(entry.name)) continue;
  const file = path.join(entry.parentPath || entry.path, entry.name);
  const source = await readFile(file, "utf8");
  assert.ok(!externalImages.some((pattern) => pattern.test(source)), "external image: " + file);
}
console.log("PASS: owner-approved original photos and six photographic looks resolve; licensed editorial variants remain byte-identical.");
