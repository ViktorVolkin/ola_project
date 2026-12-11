#!/usr/bin/env bash

set -Eeuo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

PROJECT="zhn2ddaj"
DATASET="staging"

BACKUP_ROOT="$HOME/Backups/ola-sanity/image-enhancement"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

RUN="$BACKUP_ROOT/$STAMP"

mkdir -p "$BACKUP_ROOT"
mkdir "$RUN"

ARCHIVE="$RUN/staging.tar.gz"

echo "=== SANITY BACKUP ==="
echo "Project: $PROJECT"
echo "Dataset: $DATASET"
echo "Destination: $RUN"

(
  cd "$ROOT/studio"

  ./node_modules/.bin/sanity dataset export \
    "$DATASET" \
    "$ARCHIVE" \
    --project "$PROJECT" \
    --mode stream \
    --asset-concurrency 2 \
    </dev/null
) 2>&1 | tee "$RUN/export.log"

echo "=== VERIFY ARCHIVE ==="

test -s "$ARCHIVE"

gzip -t "$ARCHIVE"

tar -tzf "$ARCHIVE" > "$RUN/archive-files.txt"

echo "=== ARCHIVE CONTENTS ==="

python3 - "$ARCHIVE" "$RUN" <<'PY'
import sys
import json
import tarfile
from pathlib import Path

archive = Path(sys.argv[1])
run = Path(sys.argv[2])

documents = 0
images = 0
files = 0
ndjson_files = 0

with tarfile.open(archive, "r:gz") as tar:
    for member in tar:
        if not member.isfile():
            continue

        path = Path(member.name)

        if path.suffix == ".ndjson":
            ndjson_files += 1

            stream = tar.extractfile(member)

            for line in stream:
                if line.strip():
                    json.loads(line)
                    documents += 1

        elif path.suffix.lower() in {
            ".jpg", ".jpeg", ".png",
            ".webp", ".avif", ".gif",
            ".svg", ".tiff", ".bmp"
        }:
            images += 1
        else:
            files += 1

assert ndjson_files > 0, "No document data"
assert documents > 0, "Empty document export"
assert images > 0, "No image files in backup"

result = {
    "archiveReadable": True,
    "documents": documents,
    "imageFiles": images,
    "otherFiles": files,
    "archiveBytes": archive.stat().st_size,
    "assetCompletenessVerified": False
}

(run / "backup-report.json").write_text(
    json.dumps(result, indent=2)
)

print(json.dumps(result, indent=2))
PY

echo "=== CHECKSUM ==="

(
  cd "$RUN"
  sha256sum staging.tar.gz > SHA256SUMS
  sha256sum -c SHA256SUMS
)

echo "=== BACKUP ARCHIVE CREATED ==="

du -h "$ARCHIVE"

echo "BACKUP_DIRECTORY=$RUN"
echo "NOTE: Asset completeness still requires verification."
