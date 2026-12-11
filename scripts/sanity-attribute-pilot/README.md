# Two-page attribute pilot — LOCAL, PRE-IMPORT

This directory is offline tooling, not a restored maintenance command. It imports no CMS SDK and performs no HTTP, dataset creation, upload, import, login or credential lookup. **Do not run Studio/Presentation against production. Do not import anything at this checkpoint.**

## Storage contract

Only five families move: bouquets `cards`, `seasons`; balloons `categories.items`, `favourites.items`, `personalisation.items`. The exact mapping is in `analyzer.MANIFEST`. Technical `_key` comes from the original fixed slot; explicit `id` is independent domain identity. Bouquet IDs come from `src/content/bouquets.ts`, balloons IDs from the existing content shape, seasons from the existing season slots. Product IDs, slugs, collections and media are not migrated.

`src/content/sanity/pilot-arrays.ts` provides one bounded adapter per page, preserving the existing view contract and separate source-path identity. Transitional published reads accept one **complete old OR complete native representation per group**, never merge them or substitute display defaults. Native keys, IDs, type, cardinality, order and required payload/locales are validated; unknown nested fields reject. Native arrays remain unchanged in GROQ. Bouquets uses whole-document projection because named projections turn absent old fields into null, defeating exact mixed-format detection. Only finite decoded fields reach UI. All public/draft transport, `stega:false`, route allowlists and cookie/origin policy remain unchanged.

The native Studio schemas use standard object-array dialogs (`options.modal.type = "dialog"`); the shared helper also accepts the documented `"popover"` option for later isolated UX comparison. Neither actual dialog nor popover editing UX has been accepted here. No custom editor/plugin was added.

## Readiness and permissions

Owner personally reported `sanity datasets list` containing **only production**: second slot owner-confirmed free; `staging` **RESERVED_NOT_CREATED**. This is OWNER PROVIDED verification, not our anonymous metadata proof. Our earlier single anonymous GET returned 401; no retry or credential lookup was made.

`studio/sanity.pilot.config.js` is a dedicated staging-only configuration with no Presentation plugin. `src/content/sanity/pilot-config.ts` is an **inactive**, side-effect-free, exact-target Next read/image configuration factory. The normal application still defaults to production for its existing published reads and manual annotations. Real staging activation/wiring of the isolated Next reader, image builder and annotation dataset is a future explicitly approved step; this module is not a claim that staging preview currently works. No read/write credential is provisioned or inherited by this tooling.

Official sources checked 2026-12-05:
- https://www.sanity.io/pricing — Free has two public datasets.
- https://www.sanity.io/docs/user-guides/roles — Free Administrator accesses all datasets; Viewer is read-only across datasets; custom roles/granular restrictions are Enterprise. A token restricted server-side to one dataset on Free has **not** been established. Software target checks are not server RBAC. Owner must decide how to address production-rights risk before any credential/use approval.
- https://www.sanity.io/docs/content-lake/importing-data — assets require import/upload handling; validation is client-side, imports can trigger webhooks/functions.
- https://www.sanity.io/docs/studio/array-type and installed `@sanity/types/lib/index.d.ts` — native modal `dialog | popover`, fixed array validation, sortable option.

No CLI import/export/list/login command is needed to run offline checks. The default Studio CLI/production config must not be used to connect to staging by assumption.

## Owner offline command — requires a genuinely available full backup

Both exact supplied backup paths were absent in this Docker environment. Real subset/binaries and actual five-group counts are **NOT PREPARED / NOT RUN**. A sanitized simulation report cannot reconstruct content, references or binary assets. Full owner 19-group S3=1307 is **not** this five-group pilot result; never sum its historical global marginal savings to derive a pilot count.

When the owner provides the complete local raw backup, run from this repository (choose a NEW output name):

```sh
python3 -B scripts/sanity-attribute-pilot/pilot.py \
  --backup "$HOME/Backups/ola-sanity/production-20261204-183359.tar.gz" \
  --output /root/deliverables/ola-sanity-attribute-optimization-002-pilot/owner-private-subset-r1
```

`--member exact/path/data.ndjson` supports a nonstandard exact member name. No extraction to disk of the input archive; no `extractall`. Path traversal, absolute paths, links/devices, ambiguous NDJSON, duplicate document/JSON keys, invalid JSON/types, excessive expansion/line/document/depth/member counts are rejected. Default decompressed cap is 512,000,000 bytes; RAM use can exceed that due to JSON objects/copies. Larger inputs require an explicit resource-policy decision, not an automatic limit bypass. Diagnostics emit only safe codes, ordinals and known schema paths, never content, IDs, refs or original exceptions.

Preparation selects both published editorial documents and any corresponding drafts separately, plus deterministic actual active product samples for bouquets/balloons/gifts. It follows hard-reference closure, includes existing weak references/drafts, rejects cross-dataset refs and nonallowlisted plugin/secret/service documents. It requires the asset documents and matching binary members from the full backup (canonical export filenames, SHA1/size/extension/MIME metadata checks). Missing/ambiguous/mismatched binaries stop preparation; they are not downloaded or invented. This verifies byte identity/completeness, not an independent media transcoding/codec certification.

All documents remain intact in `recovery-original.ndjson`; transformed documents preserve `_system` and every original value/metadata subtree exactly through inverse roundtrip. Root `_system` is exempt **only** from the custom schema whitelist, still counted in paths/datatypes and peak unions. Nested `_system`/other unknown custom fields still reject. Required locales/media are separately checked for preparation; explicit null is preserved by the transform but invalid required null blocks import readiness.

Outputs are exclusively created under a NEW private task-root directory (0700; document files 0600), never inside the repository. Never commit or distribute these private outputs:
- `recovery-original.ndjson`: authoritative selected documents including system fields and assets;
- `pilot-transformed.ndjson`: exact native local documents;
- `import-policy-documents.ndjson`: separately serialized editorial/product documents only; known `_rev`/`_system` omitted explicitly, unknown service/root metadata rejects;
- `binaries/` and `private-binary-map.json`: verified selected bytes and private source-asset mapping;
- `report.json`: sanitized counts/union/max-document/peak/integrity results only.

**These files are not an import-ready bundle.** Asset documents cannot be replayed via `payload()`: binary upload is mandatory. Installed `@sanity/import` (`importFromFolder.ts`, `importFromArray.ts`, `uploadAssets.ts`, `validateAssetDocuments.ts`) reads file asset entries/asset maps, uploads or finds assets in the TARGET dataset and then rebinds references. It derives fresh blob fields such as uploadId/size/hash. Merely copying production asset metadata does not make binaries available in staging; `_sanityAsset` and rewritten export representations must not be substituted for raw input. The original source asset metadata remains in the private recovery copy; no cross-dataset CDN reuse is assumed.

The serialized document policy conservatively allows id/type/createdAt/updatedAt and explicit schema fields, not blanket immutable/server metadata replay. This policy has offline tests, **not server admission proof**. Count original/transformed/serialized/asset-upload-derived paths again before a future import; server-generated asset/system/plugin paths and concurrent writers need reserve. The subset gate currently requires additive union <=1800 and maximum transformed document <=1000, not just a net decrease. Full-backup and subset five-group unions are separately reported; per-type totals are never summed for the budget.

## Fail-closed future write contract

`guard_target` accepts exactly `{projectId: "zhn2ddaj", dataset: "staging"}`. Case/whitespace/empty/aliases/URL overrides and extra target fields reject before transport. `future_write` defaults to dry-run and refuses every apply request at this checkpoint, even a valid target; the injected-transport tests assert zero calls. There is deliberately **no live transport adapter**. `patch_plan` constructs only exact pilot transforms with per-document `ifRevisionID` and normalized idempotent no-ops; it never submits them. No production write/default or credential fallback exists on this path.

## Local checks

```sh
python3 -B -m unittest discover -s scripts/sanity-attribute-pilot -p 'test_*.py' -v
node node_modules/vitest/vitest.mjs run tests/unit/sanity-attribute-pilot.test.ts
npm run lint
OLA_AUTHORING_EVIDENCE=0 npm run test:unit
```

`analyzer.py` is a derived working copy of the restored 001 analyzer (input ZIP provenance in the persistent task packet), with the root `_system` fix, only five active manifest families and explicit domain IDs. It is not the unchanged historical analyzer or an independent 001 acceptance. Use `pilot.py`, not its historical standalone scenario CLI. Existing retired `content:migrate/diff/sync` commands remain retired.

`source-export.mjs NEW_OUTPUT` creates an environment-free task-owned source export, reusing installed dependency directories, not a clean npm install. Use a persistent task-root source export for builds: this Docker `/tmp` is only 512 MiB. Run configured typegen/build from that export's working directory, never accidentally in the root. Default Turbopack cannot resolve the external node_modules symlink in these exports; the documented `npm run build -- --webpack` alternative is separately labelled in evidence. No root .next/3000 cleanup is authorized.

Browser scripts are explicitly synthetic: local Next webpack development exports, published-only fixture fetch boundary, fake image-optimizer response, native UI in Chromium 156 at 390/1440 across EN/RU/SR. They do not prove actual production copy/photo crops, Studio editing UX or live VE. Persistent before/after screenshots/metrics/source manifests record the boundary; no auth is exercised. Only the task's direct Next process group on localhost:3001 is started/stopped, with finally cleanup and port rebind evidence. No port 3000/foreign process is touched.

## Separate future acceptance — DO NOT EXECUTE NOW

1. Independent actual Sol Supervisor review of this branch and current packet; no self-PASS.
2. Owner supplies a complete raw backup. Run offline preparation, inspect exact selected IDs/drafts/refs/assets privately; verify actual counts, serialized paths and upload-generated path reserve. No manual content re-entry.
3. Obtain NEW personal approval for creating the reserved staging dataset, server permissions/credential provisioning/use, uploads/import and a credential-free isolated Next/Studio activation. Resolve token scope risk explicitly; never silently use production-capable credentials.
4. After authorization and read-back verification of staging, activate only zhn2ddaj/staging in isolated Next client/image/annotation configuration. Import/upload with target guards/revision policy, verify exact target read-back; do not promote drafts.
5. Record native standard dialog versus documented popover UX on this safe staging content. Across EN/RU/SR, click each migrated title/image/card (and relevant catalog caption); assert the exact keyed field, correct item opening/focus, locale suffix only on text, image or its own `.asset` child. Edit draft text/image, observe live preview update, reload/navigation/back and verify published state remains unchanged. Capture a source-bound video/screenshots and actual document revisions without exposing credentials/content in public reports.
6. Stop on mismatched source identity, unavailable binaries, server rejection, stale revisions, mixed data, budget uncertainty or unknown metadata. Production migration/commit/push/merge/deployment remain separately prohibited.
