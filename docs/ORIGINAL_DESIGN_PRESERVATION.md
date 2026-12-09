# Original photography review

The backend baseline remains `8897fee` (Java17/Boot4.1, returns, ownership, session/CSRF, pagination and concurrency). This branch does not roll it back or rewrite existing migrations.

`ORIGINAL_ASSETS_MANIFEST.json` inventories all140 original files removed by PR23, including canonical SHA256, size, actual format, source URL, old/new paths, catalog/model/Scene use and licensing status. Bytes match commit `2a4d31b` and the former live version `511979e`. A source URL is not a copyright license: all140 remain unverified. The owner reviewed the private restoration and explicitly requested public hosting on 09/12/2026 (“chạy hosting đi”, “đẩy lên hosting nhé”). That publication decision is recorded separately from copyright clearance; the license fields do not claim verification.

## Approved hosting release — 09/12/2026

The reviewed photographs and visual modules are now packaged in the application. Nine product image pairs, six original model looks and three Scene covers are restored. Two later additions without historical photographs retain a missing-photo state. No image is regenerated, recompressed or overwritten.

V1–V6 remain byte-identical. New V7 matches both the seeded product ID and exact prior SVG path; custom images are untouched. It restores only product image references and known Scene presentation fields. Order snapshots are never rewritten. A real H2 upgrade test compares every business table and existing Flyway history before/after V7, preserves a custom image/Scene, and verifies a repeat migration is a no-op. Fresh demo initialization uses the same original photos and Scene positions. Media validation continues to reject unknown paths, remote URLs and traversal; the original registry adds an explicit allowlist for administrator edits.

The existing Render Free service uses disposable in-memory H2. This release creates no datastore, paid resource or persistent database reset. Deploy only after all required CI checks pass, then verify the exact live commit and original asset hashes over HTTPS. CI artifacts contain test XML/JSON/logs, not screenshots, video or traces.

## Private working preview

Use Java17 and Node20+. A shallow checkout first needs the historical objects:

```sh
git fetch --no-tags --depth=1 origin 2a4d31bd566d77e16f1edde3c043182ed3816997
git fetch --no-tags --depth=1 origin 511979e56d16b63b6d58e7d63cb59abc92faee9b
./mvnw package -DskipTests dependency:list -DincludeScope=runtime -DoutputFile=target/runtime-dependencies.txt
node tools/original-preview.mjs 4197
```

On Windows use `mvnw.cmd` and quote each Maven `-D...` argument in PowerShell. Open `http://127.0.0.1:4197/`. Credentials for the disposable customer/admin fixture are written only into the private fixture directory; the script prints the location but never the passwords.

The helper recovers140 byte-identical files and the old visual modules into ignored `.private-preview/resources`, starts a new uniquely named local H2 fixture, stops only its own JVM, applies a transactional image remap and restarts on loopback. It has no production database argument. Nine product photo pairs, six photographic looks and three Scene covers return. The two later products without original photos use an honest missing-photo state; no invented image replaces them.

Every table is exported before/after the image remap. Exact CSV equality protects all22 tables except the permitted image/Scene presentation columns. Product identifiers/names, variants/prices/stock, accounts, orders, order snapshots, audit and Flyway history stay unchanged. Existing V4 files and checksums are not repaired or rewritten.

Original image bytes are never edited. Some historical file extensions differ from the actual PNG/AVIF/JPEGXL payload; the manifest records the actual format. The unused JPEGXL archive file is preserved, not silently converted. Any future optimized derivative must have a separate path and source checksum.

## Verification and approval

```sh
node tools/original-assets.mjs check
node tools/test-original-assets.mjs
node tools/original-assets.mjs verify
```

CI checks the owner-approved publication boundary, all original bytes/design files, catalog business data and migration invariants. One positive and eight negative controls detect deleted/changed entries, altered image bytes, forged clearance, modified applied migrations, SVG substitutions, missing approval and unlisted assets. Private verification remains available for the historical review. Photo-bearing screenshots/videos stay outside CI artifacts.

Owner review used real running-app screenshots at1920/1440/768/390 and customer/admin recordings. The owner's subsequent explicit hosting request authorizes publication of that reviewed restoration; it does not establish or fabricate license verification. No new photographs or image edits are part of this release.
