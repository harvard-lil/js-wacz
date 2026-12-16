# Changelog

## 0.3.0 - Unreleased

### Compatibility notes

- **Minimum node version (breaking).** js-wacz now requires Node.js 26 or later, replacing the previous declared minimum of 20. Node.js 20 reached end-of-life on 2026-04-30; Node.js 26 is the current LTS line.
- **CLI rejects extra arguments (breaking).** `js-wacz create` now exits with code 1 and `error: too many arguments for 'create'` when given a positional argument, instead of ignoring it. This includes an unquoted `--file` glob that the shell expands into several paths: previously only the first file was archived; now the command fails. Quote glob patterns, as the `--file` help already advises. The error is followed by a hint saying so.
- **Order of WARCs from a glob.** When a `--file` glob (or an `input` glob) matches several WARCs, they are now added in the order `glob` 15 lists them, which on the macOS system tested is the reverse of the previous order. The `archive/` entries in the ZIP and their `resources` entries in `datapackage.json` follow that order; the WARC bytes and hashes are unchanged, and the set of matched files was the same for every pattern tested. Glob order was never guaranteed; do not rely on it.
- **Compressed index bytes.** For archives with 3,000 or more CDX entries, `indexes/index.cdx.gz` is now compressed the way Node.js `zlib` compresses (the `pako` 3 default), so its bytes, the offsets, lengths and digests in `indexes/index.idx`, and the matching `datapackage.json` hashes differ from earlier versions for the same input. The decompressed index is unchanged. Smaller indexes (`indexes/index.cdx`) are not affected.
- **Pages in deeply nested HTML.** Page detection used to skip an HTML page silently when its elements were nested deeply enough to overflow the indexing worker's stack. `node-html-parser` 9 parses such pages, so they now appear in `pages.jsonl`. Detected page titles were unchanged in the cases tested, including entities, whitespace, multiple and SVG `<title>` elements, and malformed markup.
- **Index number fields are strings (upgrading from 0.1.x).** `status`, `offset` and `length` in `indexes/index.cdx` and `indexes/index.cdx.gz` entries are JSON strings (`"status":"200"`), not numbers. This is `warcio`'s CDXJ format since 2.3.0, and js-wacz 0.2.0 already required a `warcio` version that writes it, so nothing changes when upgrading from 0.2.0. An install of 0.1.x locked to an older `warcio` wrote numbers. replayweb.page converts these fields when it reads an index; code that does arithmetic on them directly must convert them first. The `offset` and `length` that js-wacz writes in `indexes/index.idx` are still numbers. The same `warcio` versions also normalise the query string in each entry's sort key differently: spaces stay `%20` where they used to become `+`, and percent-escapes are lower case (`%7c`), which mostly shows on POST entries. The `url` field in the entry is unchanged, but the index bytes, its hash in `datapackage.json`, and the order of entries sharing a path can differ from 0.1.x output. replayweb.page computes keys the same way as these `warcio` versions.

### Fixes

- Prevent an intermittent Node.js process abort when indexing fails and the worker pool is closed while workers are still starting. Indexing workers now start on demand and load through `import()`.
- Fix a discarded export that could wait forever. When an export failed after its entries were written (for example, when the signing server's response was rejected), cleanup could wait on an output stream that never reported completion; the returned promise then never settled and the temporary `.js-wacz-*` directory beside the output was left behind.
- Write each CDXJ entry once in large indexes. With 3,000 or more entries, the entry at every 3,000-entry boundary was written twice to `indexes/index.cdx.gz`.
- Update runtime dependencies to new major versions: `archiver` 8, `chalk` 6, `commander` 15, `glob` 15, `node-html-parser` 9, `pako` 3, `piscina` 5, `sorted-btree` 2 and `uuid` 14. CLI help text wraps some option descriptions at different points. Page detection is much faster on pages with very many sibling elements. ZIP entry flags, compression method, entry times, data descriptors and zip64 use are unchanged.
- Replace the unmaintained `loglevel-plugin-prefix` with a local helper. CLI log lines keep the same timestamp, level text, colours and output streams; stack traces printed at `--log-level trace` show the helper instead of the plugin.
- Refresh locked dependency versions within the existing version ranges, clearing the `cross-spawn` and `brace-expansion` advisories reported by `npm audit` for this repository. The lockfile is not published, so installs of the package resolve these ranges themselves.
- Pin `readdir-glob` 4 in this repository's lockfile through `overrides`, clearing the `minimatch` advisories that `npm audit` reports through `archiver` 8. Overrides do not apply to installs of the published package, which still resolve `readdir-glob` 3 until `archiver` updates its dependency.

### Development

- Lint with ESLint 10 and the `neostandard` config (`eslint.config.mjs`) instead of `standard` 17, which is unmaintained and depends on the deprecated ESLint 8. The existing code passes unchanged; `npm run lint` and `npm run lint-autofix` keep their names. The unused `.vscode` editor settings, which pointed at the `standard` extension, are removed. `neostandard` does not include `standard`'s `dot-notation` or `import/*` rules: `dot-notation` is re-enabled and core `no-duplicate-imports` stands in for `import/no-duplicates`; the other five `import/*` rules are no longer checked. Removing `standard` clears the development-only `npm audit` advisories that came through it.
- CI runs on Node.js `26.x`, installs with `npm ci --ignore-scripts`, pins `actions/checkout` and `actions/setup-node` to full commit SHAs, and gives workflows read-only access to repository contents. Pull request runs trigger for `main` only.
- Hold back new dependency releases for seven days: the project `.npmrc` sets `min-release-age=7`, and Dependabot (now also covering GitHub Actions, weekly, with npm minor and patch updates grouped) uses a seven-day cooldown. See "Dependency release age" in the README.
- The `npm run publish-util` helper asks whether to skip the version bump or make a patch, minor or major bump, instead of always bumping the patch version.

## 0.2.0 - 2026-09-10

### Compatibility notes

- **Resource file hashes.** A bug was detected in versions prior to this one where files supplied by path hashed their bytes twice, resulting in spec-non-conformant hashes. This version outputs correct hashes for WARCs and copied pages, logs, and extras. Buffer/Uint8Array hashing, including the generated manifest's own hash, was already correct. See `Historical hashes` for how to validate signed historical archives with incorrect hashes.
- **Signing server checks.** Providing an invalid `signingUrl` now throws, including an empty string. Omit it or use `null`/`undefined` for unsigned output. Signing failures and responses containing an unrelated hash or an invalid cryptographic signature fail the export.
- **Atomic writes.** The destination file appears or is replaced only after ZIP generation succeeds. Construction and failed exports preserve an existing destination. Callers that watch a growing output file must instead wait for `process()` or `finalize()` to resolve. Missing inputs and archive/output stream errors reject the operation rather than producing an incomplete archive or an unhandled stream error.
- **Minimum node version.** The updated dependencies require Node.js 20 or later, replacing the previous declared minimum of 18.

### Fixes

- Select the root `datapackage.json` resource by its exact path when writing the digest and requesting a signature. An extra such as `extras/datapackage.json` no longer changes that selection.
- Check signer responses against the requested manifest hash and verify the signature with the included public key or first domain certificate. Supported encodings include ECDSA DER and IEEE P1363; domain certificates can also use RSA with PKCS#1 v1.5.
- Stage output in a private temporary directory beside the destination, await ZIP finalization and output completion, and rename the completed file into place.
- Remove a potential worker leak by initializing indexing workers only when needed and closing them after indexing. Repeated pool initialization reuses the current pool. Incremental callers can release an unfinished archive with the `dispose()` method.
- Update dependencies.
- Make signing tests self-contained using local JavaScript HTTP servers and certificate fixtures. Remove the Python development signer, its timestamp-service dependency, and the `dev-signer` command.

### Historical hashes

The old file-path hash implementation fed each read chunk into SHA-256 twice. For chunks `C1`, `C2`, etc., it computed `SHA256(C1 || C1 || C2 || C2 || ...)`. The size of the chunk is not specified but is typically 65,536 bytes.

If signed archives exist with this error, a verifier can supply legacy verification after validating the original manifest and its signature, by checking failed file hashes with this alternate algorithm and confirming each resource's signed byte length. Compatibility verification can fail if the original read chunk boundaries cannot be reproduced.
