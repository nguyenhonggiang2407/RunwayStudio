# Original photography review

The backend baseline remains `8897fee` (Java17/Boot4.1, returns, ownership, session/CSRF, pagination and concurrency). This branch does not roll it back or modify production migrations.

`ORIGINAL_ASSETS_MANIFEST.json` inventories all140 original files removed by PR23, including canonical SHA256, size, actual format, source URL, old/new paths, catalog/model/Scene use and licensing status. Bytes match commit `2a4d31b` and the former live version `511979e`. A source URL is not a copyright license: all140 remain unverified and are withheld from new public Git/runtime/CI publication.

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

CI checks the public/private boundary, original metadata and migration invariants; positive/negative controls detect changed/deleted manifest entries, changed checksums, altered V4, unapproved original references and accidentally tracked originals. Private verification checks all140 binary payloads and the original visual modules. Photo-bearing screenshots/videos stay outside public Git/CI artifacts.

Owner review uses real running-app screenshots at1920/1440/768/390 and customer/admin recordings. Public deployment needs the owner's visual approval and a separate rights decision for unverified photographs. No new original photos, image edits or public hosting changes are authorized by running this preview.
