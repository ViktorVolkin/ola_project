import json
import tarfile
import hashlib
import os
from pathlib import Path

archive = Path(os.environ["OLA_IMAGE_BACKUP"])

work = Path(".local-tools/image-enhancement-010")

live = json.loads(
    (work / "pre-migration-live.json").read_text()
)

expected = {a["_id"]: a for a in live["assets"]}

found = {}
documents = {}
invalid = []

with tarfile.open(archive, "r:gz") as tar:
    for member in tar:
        if not member.isfile():
            continue

        p = Path(member.name)

        if p.suffix == ".ndjson":
            for line in tar.extractfile(member):
                if line.strip():
                    doc = json.loads(line)
                    if "_id" in doc:
                        documents[doc["_id"]] = doc
            continue

        if p.parent.name == "images":
            asset_id = "image-" + p.stem + "-" + p.suffix[1:]
        elif p.parent.name == "files":
            asset_id = "file-" + p.stem
        else:
            continue

        digest = hashlib.sha1()

        with tar.extractfile(member) as stream:
            while chunk := stream.read(1024 * 1024):
                digest.update(chunk)

        if asset_id in found:
            invalid.append(asset_id)

        found[asset_id] = digest.hexdigest()

        asset = expected.get(asset_id)

        if asset and (
            asset.get("sha1hash") != digest.hexdigest()
            or asset.get("size") != member.size
        ):
            invalid.append(asset_id)

missing = sorted(set(expected) - set(found))
extra = sorted(set(found) - set(expected))

document_issues = []

for doc in live["documents"]:
    archived = documents.get(doc["_id"])

    if not archived or archived.get("_rev") != doc["_rev"]:
        document_issues.append(doc["_id"])

asset_ok = not (missing or extra or invalid)
document_ok = not document_issues

report_path = archive.parent / "backup-report.json"
report = json.loads(report_path.read_text())

report.update({
    "assetCompletenessVerified": asset_ok,
    "migrationDocumentsVerified": document_ok,
    "liveAssets": len(expected),
    "missingAssets": missing,
    "extraAssets": extra,
    "invalidAssets": invalid,
    "documentIssues": document_issues
})

report_path.write_text(json.dumps(report, indent=2))

print("=== BACKUP VERIFICATION ===")
print("Live assets:", len(expected))
print("Archived assets:", len(found))
print("Missing:", len(missing))
print("Extra:", len(extra))
print("Invalid:", len(invalid))
print("Migration documents:", len(live["documents"]))
print("Document issues:", len(document_issues))
print("Asset verification:", "PASS" if asset_ok else "FAIL")
print("Document verification:", "PASS" if document_ok else "FAIL")

if not (asset_ok and document_ok):
    raise SystemExit(1)

(work / "current-backup.txt").write_text(
    str(archive) + "\n"
)

print("Backup:", archive)
print("Sanity mutations: 0")
print("=== BACKUP READY ===")
