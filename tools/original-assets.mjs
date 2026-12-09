import { readFile, writeFile, mkdir, access, lstat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = '2a4d31bd566d77e16f1edde3c043182ed3816997';
const design = '511979e56d16b63b6d58e7d63cb59abc92faee9b';
const base = '8897fee6e0064dac962902dd379441f54ecf7d00';
const manifestPath = join(root, 'ORIGINAL_ASSETS_MANIFEST.json');
const preview = join(root, '.private-preview', 'resources');
const sha = b => createHash('sha256').update(b).digest('hex');
const git = (...args) => execFileSync('git', args, { cwd: root, windowsHide: true, maxBuffer: 256 * 1024 * 1024 });
const blob = (ref, path) => git('show', `${ref}:${path}`);
const jsonBlob = (ref, path) => JSON.parse(blob(ref, path));
const staticFiles = ['product-photos.json', 'runway-looks.json', 'css/photography.css', 'index.html', 'js/pages/catalog.js', 'js/pages/editorial.js', 'js/pages/runway.js', 'js/studio/scene.js'];
const resourceFiles = ['original-photo-manifest.json', 'catalog-seed.json'];
const validPhoto = p => /^\/media\/original\/[a-f0-9]{24}\.(png|jpg|webp)$/.test(p);
const format = b => b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'png' : b[0] === 255 && b[1] === 216 ? 'jpeg' : b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : b.toString('ascii',4,8) === 'JXL ' || b[0] === 255 && b[1] === 10 ? 'jpeg-xl' : b.toString('ascii',4,8) === 'ftyp' && /avif|avis/.test(b.toString('ascii',8,32)) ? 'avif' : 'unknown';

// Read binary Git objects without shell conversion, recompression or downloading media.
function batch(ref, paths) {
  const bytes = execFileSync('git', ['cat-file', '--batch'], { cwd: root, windowsHide: true, input: paths.map(p => `${ref}:${p}\n`).join(''), maxBuffer: 256 * 1024 * 1024 });
  let at = 0;
  return paths.map(path => {
    const end = bytes.indexOf(10, at);
    const header = bytes.toString('ascii', at, end).split(' ');
    assert.equal(header[1], 'blob', `Unavailable historical blob: ${path}`);
    const size = Number(header[2]);
    const content = bytes.subarray(end + 1, end + 1 + size);
    assert.equal(content.length, size);
    at = end + size + 2;
    return content;
  });
}

async function buildManifest() {
  const archivedBytes = blob(source, 'src/main/resources/original-photo-manifest.json');
  const archived = JSON.parse(archivedBytes);
  assert.equal(archived.files.length, 140);
  const oldSeed = jsonBlob(design, 'src/main/resources/catalog-seed.json');
  const newSeed = jsonBlob(base, 'src/main/resources/catalog-seed.json');
  const oldPhotos = jsonBlob(design, 'src/main/resources/static/product-photos.json');
  const oldLooks = jsonBlob(design, 'src/main/resources/static/runway-looks.json');
  const newLooks = jsonBlob(base, 'src/main/resources/static/runway-looks.json');
  const originals = batch(source, archived.files.map(f => 'src/main/resources/static' + f.path));
  const oldLive = batch(design, archived.files.map(f => 'src/main/resources/static' + f.path));
  const products = oldSeed.filter(p => validPhoto(p.image)).map(p => ({ id: p.id, slug: p.slug, current: newSeed.find(n => n.id === p.id).image, original: p.image, full: oldPhotos[p.slug].full }));
  const sceneDefinitions = [
    ['city', '50183a72cbfe3056fbabb0dc.webp', 'Ảnh người mẫu mặc áo len xám và quần jeans rộng trên nền trắng.', 10883670835505],
    ['gallery', '498c3e470b0739761850711d.webp', 'Ảnh người mẫu mặc áo thun trắng và quần jeans rộng trên nền trắng.', 10883673653553],
    ['weekend', '0fec4316ef2291db71050c83.webp', 'Ảnh người mẫu mặc áo màu olive và quần rộng màu nâu trên nền trắng.', 10883670835505]
  ];
  const scenes = sceneDefinitions.map(([slug, file, alt, top]) => ({ slug, current: `/media/owned/scene-${slug}.svg`, original: '/media/original/' + file, alt, hotspots: [top, 2026009, 10893259735345].map((id, i) => ({ productId: id, x: [50,50,60][i], currentY: [40,69,83][i], originalY: [31,69,96][i] })) }));
  const files = archived.files.map((f, i) => {
    assert.ok(validPhoto(f.path));
    assert.equal(sha(originals[i]), f.sha256, f.path);
    assert.equal(sha(oldLive[i]), f.sha256, `Old live differs: ${f.path}`);
    const uses = [];
    const replacements = new Set();
    for (const [slug, p] of Object.entries(oldPhotos)) for (const key of ['image', 'full']) if (p[key] === f.path) { uses.push(`product-photos.json:${slug}.${key}`); replacements.add(products.find(x => x.slug === slug).current); }
    for (let n = 0; n < oldLooks.length; n++) for (const key of ['image', 'preview']) if (oldLooks[n][key] === f.path) { uses.push(`runway-looks.json:${oldLooks[n].name}.${key}`); replacements.add(newLooks[n][key]); }
    for (const p of products) if (p.original === f.path) uses.push(`catalog-seed.json:product ${p.id} (${p.slug}); catalog, cart, outfit and order snapshot images`);
    for (const s of scenes) if (s.original === f.path) { uses.push(`StudioDemoSeed:scene ${s.slug} cover`); replacements.add(s.current); }
    return { filename: f.path.split('/').pop(), original_path: f.path, historical_git_path: 'src/main/resources/static' + f.path, private_preview_path: '.private-preview/resources/static' + f.path, sha256: f.sha256, bytes: originals[i].length, format: format(originals[i]), provenance: { recorded_source_url: f.source, git_source_commit: source, verified_identical_at_old_live: design }, license: { status: 'unverified', license: null, publication_allowed: false, note: 'Historical source URL/checksum is provenance, not a copyright license. Private local review only; public reuse requires an explicit rights decision.' }, current_replacement_paths: [...replacements], uses: uses.length ? uses : ['Preserved original archive; no direct reference in the selected old-live application.'], v4_fallback_for_other_historical_database_references: '/media/owned/product-placeholder.svg' };
  });
  const result = { schema_version: 1, project: 'RunwayStudio', policy: 'PRESERVE FIRST — ENHANCE SECOND. Original bytes are withheld from public runtime, Git changes and CI artifacts; opt-in loopback-only local review.', source_commit: source, design_commit: design, backend_baseline: base, inspected_pull_requests: ['https://github.com/nguyenhonggiang2407/RunwayStudio/pull/10', 'https://github.com/nguyenhonggiang2407/RunwayStudio/pull/23'], archived_manifest_sha256: sha(archivedBytes), file_count: files.length, total_bytes: files.reduce((n,f) => n + f.bytes, 0), files, product_mappings: products, scene_mappings: scenes, design_files: staticFiles.map(path => ({ path: 'src/main/resources/static/' + path, overlay_path: 'static/' + path, sha256: sha(blob(design, 'src/main/resources/static/' + path)) })), resource_files: resourceFiles.map(path => ({ path: 'src/main/resources/' + path, overlay_path: path === 'catalog-seed.json' ? 'original-catalog-seed.json' : path, sha256: sha(blob(design, 'src/main/resources/' + path)) })), immutable_migrations: ['h2','mysql'].map(vendor => ({ path: `src/main/resources/db/migration/${vendor}/V4__retire_unlicensed_media.sql`, sha256: sha(blob(base, `src/main/resources/db/migration/${vendor}/V4__retire_unlicensed_media.sql`)) })), no_original_photo_exists_for: ['straight-trousers', 'weekend-tote'] };
  await writeFile(manifestPath, JSON.stringify(result, null, 2) + '\n');
  return result;
}

async function check() {
  const m = JSON.parse(await readFile(manifestPath));
  assert.equal(m.file_count, 140); assert.equal(m.files.length, 140);
  assert.equal(new Set(m.files.map(f => f.original_path)).size, 140);
  const canonicalText = async path => Buffer.from((await readFile(join(root,path),'utf8')).replaceAll('\r\n','\n'));
  const archived = await canonicalText('docs/evidence/retired-original-photo-manifest.json');
  assert.equal(sha(archived), m.archived_manifest_sha256, 'Archived manifest changed');
  assert.deepEqual(JSON.parse(await readFile(join(root, 'docs/evidence/retired-original-photo-manifest.json'))), JSON.parse(archived), 'Working archive metadata changed');
  const expected = new Map(JSON.parse(archived).files.map(f => [f.path, f.sha256]));
  for (const f of m.files) { assert.ok(validPhoto(f.original_path)); assert.equal(f.sha256, expected.get(f.original_path)); assert.ok(f.bytes > 0); assert.notEqual(f.format, 'unknown'); assert.equal(f.license.publication_allowed, false); }
  for (const f of m.immutable_migrations) assert.equal(sha(await canonicalText(f.path)), f.sha256, 'Do not alter applied V4 migration');
  const tracked = git('ls-files', '-z').toString().split('\0');
  if(m.owner_publication_approval?.approved===true){
    assert.equal(m.owner_publication_approval.date,'2026-12-09');
    assert.equal(m.owner_publication_approval.copyright_clearance_verified,false,'Owner approval must not fabricate copyright clearance');
    assert.ok(!tracked.some(p=>p.startsWith('.private-preview/')),'Private credentials/fixtures must not enter Git');
    const publicRoot=join(root,'src/main/resources/static');
    const {readdir}=await import('node:fs/promises');
    assert.deepEqual((await readdir(join(publicRoot,'media/original'))).sort(),m.files.map(f=>f.filename).sort(),'Original file set changed');
    for(const f of m.files){const bytes=await readFile(join(root,f.historical_git_path));assert.equal(bytes.length,f.bytes);assert.equal(sha(bytes),f.sha256,'Original image changed: '+f.filename);}
    for(const f of m.public_design_files)assert.equal(sha(await canonicalText(f.path)),f.sha256,'Reviewed original design changed: '+f.path);
    const catalog=JSON.parse(await readFile(join(root,'src/main/resources/catalog-seed.json')));
    const photos=JSON.parse(await readFile(join(publicRoot,'product-photos.json')));
    for(const p of m.product_mappings){assert.equal(catalog.find(i=>i.id===p.id)?.image,p.original);assert.deepEqual(photos[p.slug],{image:p.original,full:p.full});}
    const looks=JSON.parse(await readFile(join(publicRoot,'runway-looks.json')));
    assert.equal(looks.length,6);for(const look of looks)for(const key of ['image','preview'])assert(expected.has(look[key]),'Original model replaced');
    const withoutImages=items=>items.map(({image,...item})=>item);
    assert.equal(sha(Buffer.from(JSON.stringify(withoutImages(catalog)))),m.catalog_business_sha256,'Catalog business data changed');
    assert.equal(sha(await canonicalText('src/main/resources/original-photo-manifest.json')),m.archived_manifest_sha256);
    return m;
  }
  assert.ok(!tracked.some(p => p.startsWith('.private-preview/') || p.startsWith('src/main/resources/static/media/original/')), 'Private originals must not enter Git');
  assert.ok((await readFile(join(root, '.gitignore'), 'utf8')).includes('/.private-preview/'));
  assert.ok((await readFile(join(root, '.dockerignore'), 'utf8')).split(/\r?\n/).includes('.private-preview'));
  const currentPhotos = JSON.parse(await readFile(join(root, 'src/main/resources/static/product-photos.json')));
  assert.ok(Object.values(currentPhotos).every(p => !validPhoto(p.image) && !validPhoto(p.full)), 'Public runtime must not opt into unverified photos');
  return m;
}

async function safeWrite(path, bytes, expectedHash) {
  const destination = resolve(preview, path);
  assert.ok(relative(preview, destination) && !relative(preview, destination).startsWith('..'));
  await mkdir(dirname(destination), { recursive: true });
  try {
    const info = await lstat(destination); assert.ok(info.isFile() && !info.isSymbolicLink());
    assert.equal(sha(await readFile(destination)), expectedHash, `Private file changed; refusing to overwrite: ${path}`);
  } catch (e) { if (e.code !== 'ENOENT') throw e; await writeFile(destination, bytes, { flag: 'wx' }); }
  assert.equal(sha(await readFile(destination)), expectedHash);
}

async function prepare() {
  const m = await check();
  const binaries = batch(m.source_commit, m.files.map(f => f.historical_git_path));
  for (let i = 0; i < m.files.length; i++) { const f = m.files[i]; assert.equal(sha(binaries[i]), f.sha256); await safeWrite('static' + f.original_path, binaries[i], f.sha256); }
  for (const f of [...m.design_files, ...m.resource_files]) { const bytes = blob(m.design_commit, f.path); assert.equal(sha(bytes), f.sha256); const content=previewDesign(f,bytes); const destination=resolve(preview,f.overlay_path); if(f.overlay_path==='static/index.html'){try{const previous=await readFile(destination);if(sha(previous)===f.sha256 && sha(previous)!==sha(content))await writeFile(destination,content);}catch(e){if(e.code!=='ENOENT')throw e;}} await safeWrite(f.overlay_path, content, sha(content)); }
  for(const file of ['missing-photos.js','missing-photos.css']) {const content=await readFile(join(root,'tools/preview-ui',file));const target=join(preview,'static/private-preview',file);await mkdir(dirname(target),{recursive:true});await writeFile(target,content);}
  const map = { schema_version: 1, manifest_sha256: sha(await readFile(manifestPath)), assets: m.files.map(f => ({ path: f.original_path, sha256: f.sha256, bytes: f.bytes })), products: m.product_mappings, scenes: m.scene_mappings };
  await writeFile(join(preview, 'preview-image-map.json'), JSON.stringify(map, null, 2) + '\n');
  await verify();
}

async function verify() {
  const m = await check();
  for (const f of m.files) { const bytes = await readFile(join(preview, 'static' + f.original_path)); assert.equal(bytes.length, f.bytes); assert.equal(sha(bytes), f.sha256, `Original bytes replaced: ${f.original_path}`); }
  for (const f of [...m.design_files, ...m.resource_files]) assert.equal(sha(await readFile(join(preview, f.overlay_path))), sha(previewDesign(f,blob(m.design_commit,f.path))), `Original design changed: ${f.overlay_path}`);
  const photos = JSON.parse(await readFile(join(preview, 'static/product-photos.json')));
  const looks = JSON.parse(await readFile(join(preview, 'static/runway-looks.json')));
  const paths = new Set(m.files.map(f => f.original_path));
  for (const p of Object.values(photos)) for (const key of ['image','full']) assert.ok(validPhoto(p[key]) && paths.has(p[key]), 'Illustration substituted for product photo');
  for (const p of looks) for (const key of ['image','preview']) assert.ok(validPhoto(p[key]) && paths.has(p[key]), 'Illustration substituted for model photo');
  console.log(`PASS private preview: ${m.file_count} byte-identical originals, ${m.design_files.length} original design files, 9 product pairs and 6 photographic looks; no public originals.`);
}

function previewDesign(file,bytes){
  if(file.overlay_path!=='static/index.html')return bytes;
  return Buffer.from(bytes.toString('utf8').replace('</head>','<link rel="stylesheet" href="/private-preview/missing-photos.css"><script src="/private-preview/missing-photos.js" defer></script></head>'));
}

const command = process.argv[2] ?? 'check';
if (command === 'manifest') { const m = await buildManifest(); console.log(`Created metadata for ${m.file_count} original assets (${m.total_bytes} bytes); no photos copied.`); }
else if (command === 'check') { const m = await check(); console.log(`PASS original assets and reviewed publication boundary: ${m.file_count} files; applied migrations unchanged; owner publication approval ${m.owner_publication_approval?.approved===true?'recorded':'pending'}.`); }
else if (command === 'prepare') await prepare();
else if (command === 'verify') await verify();
else throw new Error('Usage: node tools/original-assets.mjs manifest|check|prepare|verify');
