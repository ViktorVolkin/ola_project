# Sanity migration — read-only stage one

Captured: 2026-11-30T14:32:40.949Z
Target: zhn2ddaj/production; published=ok; drafts=unknown.

No CMS writes, uploads or publishing. This planner has no write mode.

| Page | Locale | Schema leaves | Status counts |
|---|---|---:|---|
| home | en | 53 | {"EMPTY_FILLABLE":37,"FILLED_DIFFERENT":15,"FILLED_MATCH":1} |
| home | ru | 53 | {"EMPTY_FILLABLE":37,"FILLED_MATCH":16} |
| home | sr | 53 | {"EMPTY_FILLABLE":37,"FILLED_MATCH":4,"FILLED_DIFFERENT":12} |
| about | en | 43 | {"EMPTY_FILLABLE":28,"FILLED_MATCH":1,"FILLED_DIFFERENT":14} |
| about | ru | 43 | {"FILLED_MATCH":19,"EMPTY_FILLABLE":24} |
| about | sr | 43 | {"EMPTY_FILLABLE":28,"FILLED_DIFFERENT":10,"FILLED_MATCH":5} |
| weddings | en | 52 | {"FILLED_DIFFERENT":23,"EMPTY_FILLABLE":29} |
| weddings | ru | 52 | {"FILLED_MATCH":24,"EMPTY_FILLABLE":28} |
| weddings | sr | 52 | {"FILLED_DIFFERENT":16,"EMPTY_FILLABLE":29,"FILLED_MATCH":7} |
| balloons | en | 49 | {"EMPTY_FILLABLE":27,"FILLED_DIFFERENT":22} |
| balloons | ru | 49 | {"EMPTY_FILLABLE":27,"FILLED_MATCH":22} |
| balloons | sr | 49 | {"EMPTY_FILLABLE":27,"FILLED_MATCH":10,"FILLED_DIFFERENT":12} |
| bouquets | en | 33 | {"EMPTY_FILLABLE":33} |
| bouquets | ru | 33 | {"EMPTY_FILLABLE":28,"FILLED_MATCH":5} |
| bouquets | sr | 33 | {"EMPTY_FILLABLE":33} |
| contact | en | 52 | {"EMPTY_FILLABLE":52} |
| contact | ru | 52 | {"EMPTY_FILLABLE":18,"FILLED_MATCH":34} |
| contact | sr | 52 | {"EMPTY_FILLABLE":52} |

## Separate totals
{
  "pageLocales": 18,
  "textLeaves": 846,
  "text": {
    "EMPTY_FILLABLE": 574,
    "FILLED_DIFFERENT": 124,
    "FILLED_MATCH": 148
  },
  "structurallyEligibleMissingText": 436,
  "altImageReviewHeld": 138,
  "sharedImageSlots": 72,
  "images": {
    "FILLED_DIFFERENT": 66,
    "UPLOAD_NEEDED": 2,
    "FILLED_NO_LOCAL_SOURCE": 4
  },
  "seoSlots": 54,
  "seo": {
    "BLOCKED_SCHEMA": 54
  },
  "localOnly": {
    "CODE_OWNED_UI": 3
  },
  "sharedEditorial": {
    "CODE_OWNED_UI": 162,
    "UNMAPPED_EDITORIAL": 3
  }
}

## Approval blockers
- DRAFT_VISIBILITY_UNKNOWN
- ALT_IMAGE_IDENTITY_REVIEW_REQUIRED
- NEW_IMAGE_PRESENTATION_REVIEW_REQUIRED
- SEO_BLOCKED_SCHEMA
- SHARED_EDITORIAL_NO_CMS_SLOT
- READER_COVERAGE_GAP (weddings)

SEO slots are unsupported by the current schema; no fields were invented. Filled-different values remain CMS-owned and are never proposed for replacement. Shared photos are counted once, not per locale. See conflicts.json, asset-plan.json, coverage.json and plan.json for every exact field and value.

## Reader coverage — separate from CMS fill counts
Published six-page parser bindings only; not resolver selection, widget rendering, visual parity or SEO readiness.
{"CMS_BINDING_PRESENT":906,"CMS_VALUE_IGNORED":12}
- home: INSPECTED_BINDINGS. Inspected current parser/getter bindings; schema text marker regression exercises actual parser output for all EN/RU/SR leaves. Published parser binding does not establish active CONTENT_SOURCE or fallback retirement.
- about: INSPECTED_BINDINGS. Inspected current parser/getter bindings; schema text marker regression exercises actual parser output for all EN/RU/SR leaves. Published parser binding does not establish active CONTENT_SOURCE or fallback retirement.
- weddings: INSPECTED_BINDINGS. parse categories spreads local item and overrides title/imageAlt only; widget renders item.description. All four descriptions ignore CMS. Published parser binding does not establish active CONTENT_SOURCE or fallback retirement.
- balloons: INSPECTED_BINDINGS. Inspected current parser/getter bindings; schema text marker regression exercises actual parser output for all EN/RU/SR leaves. Published parser binding does not establish active CONTENT_SOURCE or fallback retirement.
- bouquets: INSPECTED_BINDINGS. Inspected current parser/getter bindings; schema text marker regression exercises actual parser output for all EN/RU/SR leaves. seasonal is a legacy fallback image; four independent seasonal slots may make montage unnecessary, owner composition decision pending.
- contact: INSPECTED_BINDINGS. Inspected current parser/getter bindings; schema text marker regression exercises actual parser output for all EN/RU/SR leaves. Published parser binding does not establish active CONTENT_SOURCE or fallback retirement.

| Page | CMS leaf | Reader status | CMS fill status |
|---|---|---|---|
| weddings | categories.weddings.description.en | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.private.description.en | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.corporate.description.en | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.rentals.description.en | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.weddings.description.ru | CMS_VALUE_IGNORED | FILLED_MATCH |
| weddings | categories.private.description.ru | CMS_VALUE_IGNORED | FILLED_MATCH |
| weddings | categories.corporate.description.ru | CMS_VALUE_IGNORED | FILLED_MATCH |
| weddings | categories.rentals.description.ru | CMS_VALUE_IGNORED | FILLED_MATCH |
| weddings | categories.weddings.description.sr | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.private.description.sr | CMS_VALUE_IGNORED | FILLED_DIFFERENT |
| weddings | categories.corporate.description.sr | CMS_VALUE_IGNORED | FILLED_MATCH |
| weddings | categories.rentals.description.sr | CMS_VALUE_IGNORED | FILLED_DIFFERENT |

SANITY-FIRST-R1: all listed Weddings category descriptions remain local even when CMS is filled. Adapter remediation requires separate owner permission; no frontend/schema/resolver change is authorized here. Valid binding does not prove active resolver source, rendering, visual parity or fallback independence.

## Execution plan (future, separately authorized)
1. Review reader-coverage gaps: separately authorize and verify future adapter remediation before claiming Sanity-first consumption. Review conflicts, mapping, translations, photo rights, decorative alt policy and SEO/shared-editorial schema decisions.
2. Obtain authorized draft visibility; defer all draft-bearing documents. Choose published vs draft target explicitly. No implicit singleton creation.
3. Freeze a new complete plan including source/schema/asset hashes, exact project/dataset, published/draft revisions; approve its byte SHA256 independently after actual Supervisor PASS.
4. Before any side effect, take an independent pre-apply dataset export including assets, pin its snapshot identity and verify a recovery target/restore procedure. Implement/review the separate apply entry point: preflight the entire frozen cohort, all hashes/revisions/drafts and all assets BEFORE any upload/write. Reuse exact verified assets, explicitly approve uploads, then bind returned asset IDs.
5. Use revision-CAS transaction(s), initialization of absent/null objects only, and missing-leaf patches; never replace populated objects/arrays. Uploads are not transaction-atomic and may orphan assets on later failure; report/reconcile, do not auto-delete. No automatic publication of drafts.
6. Read back every changed document/asset. Rerun the audit/idempotence check; validate EN/RU/SR mobile/desktop text, alt, responsive crops and hotspot before future fallback retirement. Current stage proves no visual parity.

Daily independent backups and fallback retirement are future tasks, not implemented here.
