# RETIRED — local JSON → Sanity migration planner

The owner retired this planner after the move to Sanity-first. `content:migrate` is no longer supported and its implementation and dedicated Node test were removed from active source, not repaired or executed. The earlier missing-core test failure remains historical evidence. The text below is preserved as **historical documentation only**; its commands and proposals are not operational guidance or permission to write/publish. Exact prior bytes are retained in the task's ignored local QA archive `docs/qa/quality/current-project-audit-001/r4-retirement/before/`; historical reports remain untouched. The owner also retired `content:diff` and `content:sync`.

## Historical stage-one planner documentation (superseded)

```sh
npm run content:migrate
npm run content:migrate -- --dry-run
node --test tests/unit/content-migrate-to-sanity.test.mjs
```

Run from the repository root. Default and `--dry-run` are the same **read-only** operation. All six current singleton IDs (`homePage`, `aboutPage`, `weddingsPage`, `balloonsPage`, `bouquetsPage`, `contactPage`) and EN/RU/SR are always audited together. Exit 0 = no readiness blockers, 1 = audit/report completed with blockers (or an operational error, distinguished by output), 2 = invalid arguments. No dependencies or lockfiles changed; this uses existing TypeScript and Sharp dependencies and Node's test runner.

## Deliberate stage boundary

**There is no `--write` mode, asset upload, mutation endpoint, import, seed, publish or frontend/schema edit.** `--write` is rejected before any request. Stage one emits a complete missing-only field/asset manifest and inert revision-CAS patch examples only when authenticated draft visibility is available. It is not an execution-ready importer, and a successful preview is never production-write approval. With draft visibility unknown, every candidate is still audited but no mutation examples are emitted. Implementing/reviewing the separate apply entry point belongs to a later explicitly approved execution-readiness task.

This conservative boundary avoids building an unapproved writer against unknown existing drafts and unresolved SEO/image presentation decisions. Any future apply must take an independently pinned, complete frozen manifest; preflight all local/schema/asset hashes and published/draft revisions; abort the entire cohort before side effects on any drift; then commit the exact captured proposals, not a freshly re-planned substitute. The inert examples demonstrate parent initialization and HTTP `ifRevisionID` serialization, not a claim that an apply path or production transaction has been exercised. Uploads and document transactions are not jointly atomic; orphan assets require explicit reconciliation, not automatic deletion. Missing singleton documents are not implicitly created.

## Data rules

- Reuses `content-diff`'s actual **raw published GET loader**, complete schema text inventory, explicit correspondence map and code-owned technical IDs, without changing `content-diff`/`content-sync` semantics or writing local dictionaries. This is the opposite direction of `content:sync`.
- Traverses all current schema text/image slots independently of the mapper; no historical 120-field assumption. Unknown schema/local/raw fields are visible coverage gaps, not silently discarded. All source dictionaries and relevant TS/adapters/resolvers/page composition/CSS are hashed.
- Existing valid nonblank strings are `FILLED_MATCH` or `FILLED_DIFFERENT`; neither is proposed for replacement. Malformed non-string fields/ancestors (including `0` and `false` in string slots) are `INVALID_EXISTING`, never missing. Absent/null/empty/whitespace-only string slots are fill candidates only with well-typed nonblank local strings accepted by the current adapters (≤10000 UTF-16 units, no angle brackets). Equality preserves original whitespace and Unicode.
- Only missing leaves are candidates; unknown properties and localized siblings survive. Absent/null object parents can be initialized in separate ordered inert patches, never by replacing a populated object. Current CMS schemas use fixed named object slots, including explicit translations from local array order. CMS arrays/rich text are unsupported; no numeric index/key guessing, array replacement or Portable Text fabrication.
- Existing image references, crop, hotspot and any nonempty ambiguous image object are preserved. `images.json` is an explicit technical-source → schema map, with local values extracted from the inspected TS literals (not executed as frontend code). Asset reuse needs matching local SHA1, size, MIME, dimensions and canonical asset ID from **real asset metadata**; no filename/visual guessing. SHA256 binds local asset bytes. No local photo is generated/substituted/downloaded.
- `EMPTY_FILLABLE` describes structural absence, not write authorization. A local alt description is **not automatically eligible when its currently published photo differs from, or cannot be verified against, the local original**. Explicit schema-slot pairing records `relatedImagePaths` and `imageGuard`; these alt candidates get `migrationEligible:false`, appear in conflicts and are excluded from inert patch examples until reviewed. This includes Weddings CTA sharing `categories.weddings.photo` and Home weddings alt shared with its separate mobile image. Missing captions must describe the retained CMS photo, not blindly describe an old fallback photograph.
- Shared image slots are counted once, separate from the 18 page-locale text rows. Per-season Bouquets slots have no separate local original and are not populated with guessed copies of the montage. Existing values there are `FILLED_NO_LOCAL_SOURCE`, not falsely called a local difference. Bouquets and Contact decorative empty alt values are intentional; localized editorial alt fields elsewhere remain normal mapped leaves.
- Metadata is not inferred from H1 copy. Current six-page schemas have no SEO title/description/OG slots, and routes inherit the layout's `site.name` title. The desired 54 page-locale SEO slots are `BLOCKED_SCHEMA`, not 54 existing empty editable fields. No description/OG content is fabricated. Shared `Footer.description` is explicitly unmapped editorial copy; global navigation/cart/technical UI stays code-owned.

## Reader coverage (SANITY-FIRST-R1 correction)

Schema/local correspondence and actual CMS reader consumption are distinct. `coverage.readers` enumerates all 846 localized text/alt leaves and 72 shared images separately from unchanged fill counts. `readers.json` is an explicit, source-hash-bound inspection of the current six published parsers, their local getter/dictionary dependencies, shared image parser, locked SDK and schema. Drift invalidates claims as `READER_NOT_VERIFIED` and adds `READER_COVERAGE_GAP`; it never changes CMS fill counts. The planner does not execute frontend code or infer consumption from a schema match.

Current gap: `categories.{weddings,private,corporate,rentals}.description.{en,ru,sr}` — all 12 leaves exist in schema/local content but the Weddings parser spreads the local item and overrides only title/imageAlt. The widget renders that unchanged description. They are `CMS_VALUE_IGNORED`, including filled CMS leaves; they must not be filled/overwritten as a workaround. A future adapter correction needs **separate owner permission**. Remaining bindings are present for valid values in inspected parsers, not proof of active `CONTENT_SOURCE`, UI rendering, visual equivalence or fallback independence.

The focused regression runs the actual six parsers/getters against actual 18 JSON dictionaries in test-only in-memory TypeScript execution: unique markers for every 846 text/alt leaf and all 72 image slots across three locales, real image SDK, no network. It confirms the 12 omissions and checks no analogous omission in the other inspected parser leaves. It is not a universal static analyzer, browser test or live-source-selection assertion. Frozen reconciliation includes reader coverage and source identity. Before any future apply, independently export the dataset **with assets**, pin the snapshot and verify the recovery target/restore procedure; scheduling daily backups remains later work.

## Remote scope and credential handling

Only fixed query-path HTTPS **GET** requests to the configured project API, with explicit published/raw perspective, are possible through the guarded transport. Redirects, POST, request bodies, foreign hosts and asset/mutation paths are rejected. First read failure stops remote follow-ups: a network/auth failure never becomes “all fields missing.” Wrong/duplicate/revisionless docs are `INVALID_COHORT`; a successfully queried but absent singleton is `MISSING_DOCUMENT`.

Public reads do not prove draft absence. If an already configured `SANITY_API_READ_TOKEN` is available in the process environment, it is used solely for an authenticated raw read of the six canonical `drafts.*` IDs. No environment/token files or vault are loaded or searched; no tokens enter output. Draft-bearing documents are deferred wholesale and their raw revision/snapshot identity is recorded. Authenticated read visibility assumes the supplied credential actually covers these documents; a future writer must establish appropriate visibility and guard draft creation races. Stage one cannot solve cross-document draft creation races and makes no execution guarantee.

## Reports and frozen read-only reconciliation

Each invocation creates an exclusive timestamp/UUID directory under `reports/sanity-migration/`, never overwriting the last packet:

- `plan.json` + `plan.sha256`: full field inventory, exact local/CMS values, raw presence, parent paths, statuses, target/cohort, source/asset hashes, document revisions/snapshot hashes, asset-metadata hash, sanitized request log, matrix and blockers;
- `raw-published.json`: captured published documents, projected asset metadata and authenticated drafts if available (`null` = not visible/unknown, not absent); internal `_system` metadata removed;
- `conflicts.json`: filled differences/invalid fields and draft-held paths; all records remain in the plan;
- `asset-plan.json`, `coverage.json`, `REPORT.md`: shared image identity/upload needs, complete SEO/local/shared ownership gaps and human execution plan.

Read-only reconciliation of an independently approved frozen packet:

```sh
npm run content:migrate -- --dry-run \
  --approved-plan reports/sanity-migration/<frozen-run>/plan.json \
  --approved-sha256 <independently-pinned-lowercase-sha256>
```

The file hash is checked before parsing/remote reads. Reconciliation binds all target/cohort/source/schema/asset/remote-revision/draft/field/proposal/coverage/count semantics, ignoring only capture timestamp and diagnostic request log. Equal field counts do not excuse changed values. `MATCH` is a point-in-time observation only, not a signature, write approval or promise against future concurrent changes. No report/hash should be regenerated and substituted as if the owner approved it. Changing the source/mapping intentionally makes previous approvals stale.

## Visual boundary

Same local photo bytes do not prove same rendering. For example, Home mobile weddings uses `homeImages.events` with local `object-position:86.7% center`; CMS presentation defaults to a crop-relative 50% center when no hotspot is given, and the CMS CSS branch overrides local positioning. The planner reports this approval gate, does not guess a crop/hotspot conversion and does not claim parity. Before later approval, compare actual EN/RU/SR mobile/desktop images, alt/captions and responsive sources, including Home's mobile wedding source, Contact geography's zoomed composition, and Bouquets seasonal montage vs independent seasonal photos. Current CMS photos intentionally differ from local originals and must not be replaced for parity.

Independent daily backups and removal of the local editorial fallback are future work, not part of this stage.
