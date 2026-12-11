# Full S3 release candidate — offline checkpoint

The five original pilot groups retain their accepted IDs and types. The other
14 groups use the historical mapping in `studio/schemaTypes/shared/s3-manifest.json`,
with fixed source slot names as technical keys and IDs. The manifest is shared by
the full simulator, four new page storage adapters, Studio array schemas and tests.
The existing five-group `pilot.py` is unchanged: do not use it for full S3 import.

This checkpoint changes storage/decoding and edit annotations only. It does not
switch datasets, deploy, upload, prepare an import bundle or authorize live access.
The current app and default Studio still target production; do not start them here.

Offline checks (from repository root):

    python3 -B scripts/sanity-attribute-pilot/full_s3.py --self-test
    python3 -B scripts/sanity-attribute-pilot/full_s3.py --input "$HOME/Backups/ola-sanity/attribute-audit.tar.gz"
    OLA_AUTHORING_EVIDENCE=0 npm run test:unit
    npm run typecheck
    npm run lint

Use the original raw document archive, not the CLI binary export containing
`_sanityAsset` markers. The historical local full result was 1325 attributes
(2080 original, 1746 pilot); this is not a live measurement or import readiness.

Next checkpoint: verified full staging preparation using a fresh raw snapshot
and matching binary archive, including all catalog products and dependencies;
verify media mapping, native schema/decoder validity, draft and published state,
source annotations and real attribute usage. No live import until explicitly
approved. Rollback before old production cleanup is a coordinated application
and Studio configuration/code rollback; cleanup requires a separately reviewed
backup/restore and catalog routing plan.
