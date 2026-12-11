import {createClient} from "@sanity/client";
import {readFile, writeFile, rename} from "node:fs/promises";
import {createHash} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {execFileSync} from "node:child_process";
import path from "node:path";

const work = ".local-tools/image-enhancement-010";

const mode = process.argv[2] ?? "dry-run";

if (!["dry-run", "apply", "rollback"].includes(mode)) {
  throw new Error("Invalid mode");
}

const readJson = async file =>
  JSON.parse(await readFile(file, "utf8"));

const hash = (buffer, algorithm = "sha256") =>
  createHash(algorithm).update(buffer).digest("hex");

const plan = await readJson(
  `${work}/migration-plan.json`
);

if (
  plan.projectId !== "zhn2ddaj" ||
  plan.dataset !== "staging" ||
  plan.issues.length ||
  plan.validated !== plan.candidates
) {
  throw new Error("Migration plan not validated");
}

const token = process.env.SANITY_API_WRITE_TOKEN;

if (!token) {
  throw new Error("Write token missing");
}

const client = createClient({
  projectId: plan.projectId,
  dataset: plan.dataset,
  apiVersion: "2025-02-19",
  useCdn: false,
  perspective: "raw",
  token
});

const sourceHash =
  "b7aa2eb2fb058456a0efd5b03079da68f47aa95c";

const asset = plan.replacements.find(
  item => item.sourceHash === sourceHash
);

if (!asset) {
  throw new Error("Pilot asset not found");
}

const changes = plan.changes.filter(
  item => item.oldRef === asset.oldRef
);

if (!changes.length) {
  throw new Error("No references to replace");
}

const journalFile =
  `${work}/migration-pilot-journal.json`;

const ids = [...new Set(
  changes.map(item => item.document)
)];

function content(doc) {
  const rest = {...doc};
  delete rest._rev;
  delete rest._updatedAt;
  return rest;
}

async function fetchDocuments() {
  return client.fetch(
    '*[_id in $ids]',
    {ids}
  );
}

async function saveJournal(journal, initial = false) {
  if (initial) {
    await writeFile(
      journalFile,
      JSON.stringify(journal, null, 2),
      {mode: 0o600, flag: "wx"}
    );
    return;
  }

  await writeFile(
    `${journalFile}.tmp`,
    JSON.stringify(journal, null, 2),
    {mode: 0o600}
  );

  await rename(`${journalFile}.tmp`, journalFile);
}

function findReferences(value, target, parts = [], out = []) {
  if (!value || typeof value !== "object") {
    return out;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== "object") continue;

      const key = item._key;

      if (
        typeof key !== "string" ||
        value.filter(v => v?._key === key).length !== 1
      ) {
        const nested = JSON.stringify(item);

        if (nested.includes(target)) {
          throw new Error("Unsafe array reference");
        }

        continue;
      }

      findReferences(
        item,
        target,
        [...parts, `[_key==${JSON.stringify(key)}]`],
        out
      );
    }

    return out;
  }

  for (const [key, child] of Object.entries(value)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      if (JSON.stringify(child)?.includes(target)) {
        throw new Error("Unsafe field reference");
      }
      continue;
    }

    const next = [
      ...parts,
      parts.length ? `.${key}` : key
    ];

    if (key === "_ref" && child === target) {
      out.push({
        path: next.join(""),
        object: value
      });
    } else {
      findReferences(child, target, next, out);
    }
  }

  return out;
}

async function preflight() {
  const data = await readFile(asset.output);

  if (hash(data) !== asset.sha256) {
    throw new Error("Enhanced file checksum mismatch");
  }

  const docs = await fetchDocuments();

  if (docs.length !== ids.length) {
    throw new Error("Missing documents");
  }

  const related = await client.fetch(
    '*[references($ref)]{_id}',
    {ref: asset.oldRef}
  );

  if (
    !isDeepStrictEqual(
      related.map(d => d._id).sort(),
      [...ids].sort()
    )
  ) {
    throw new Error("Unexpected referencing documents");
  }

  const original = await client.getDocument(asset.oldRef);

  if (!original || original._type !== "sanity.imageAsset") {
    throw new Error("Original asset missing");
  }

  const snapshots = [];

  for (const doc of docs) {
    const planned = changes.filter(
      item => item.document === doc._id
    );

    if (planned.some(c => c.revision !== doc._rev)) {
      throw new Error(`Revision changed: ${doc._id}`);
    }

    const after = structuredClone(doc);

    const found = findReferences(after, asset.oldRef);

    if (
      !isDeepStrictEqual(
        found.map(r => r.path).sort(),
        planned.map(r => r.path).sort()
      )
    ) {
      throw new Error(`Reference paths differ: ${doc._id}`);
    }

    for (const ref of found) {
      ref.object._ref = asset.predictedRef;
    }

    snapshots.push({
      id: doc._id,
      before: doc,
      after,
      changes: planned
    });
  }

  return {data, snapshots};
}

async function verifyBackup() {
  const archive = process.env.OLA_IMAGE_BACKUP;

  if (!archive) {
    throw new Error("Fresh verified backup required");
  }

  const report = await readJson(
    path.join(path.dirname(archive), "backup-report.json")
  );

  if (report.assetCompletenessVerified !== true) {
    throw new Error("Backup completeness not verified");
  }

  const expected = (
    await readFile(
      path.join(path.dirname(archive), "SHA256SUMS"),
      "utf8"
    )
  ).trim().split(/\s+/)[0];

  const actual = execFileSync(
    "sha256sum", [archive], {encoding: "utf8"}
  ).trim().split(/\s+/)[0];

  if (expected !== actual) {
    throw new Error("Backup checksum mismatch");
  }

  const {stat} = await import("node:fs/promises");

  const age = Date.now() - (await stat(archive)).mtimeMs;

  if (age < 0 || age > 60 * 60 * 1000) {
    throw new Error("Backup must be less than 60 minutes old");
  }

  return {archive, sha256: actual};
}

if (mode === "dry-run") {
  const {snapshots} = await preflight();

  console.log("=== PILOT MIGRATION DRY RUN ===");
  console.log("Old asset:", asset.oldRef);
  console.log("New asset:", asset.predictedRef);
  console.log("Documents:", snapshots.length);
  console.log("References:", changes.length);

  for (const item of changes) {
    console.log(item.document, item.path);
  }

  console.log("Revision checks: PASS");
  console.log("Exact reference checks: PASS");
  console.log("File checksum: PASS");
  console.log("Sanity mutations: 0");
  console.log("=== PILOT READY ===");
}

if (mode === "apply") {
  if (process.env.OLA_CONFIRM !== "APPLY_PILOT") {
    throw new Error("Explicit pilot confirmation required");
  }

  const backup = await verifyBackup();

  const {data, snapshots} = await preflight();

  const journal = {
    projectId: plan.projectId,
    dataset: plan.dataset,
    createdAt: new Date().toISOString(),
    state: "PREPARED",
    backup,
    oldRef: asset.oldRef,
    newRef: asset.predictedRef,
    snapshots
  };

  // Journal is written before any remote modification.
  await saveJournal(journal, true);

  console.log("=== UPLOAD PILOT ASSET ===");

  let uploaded = await client.getDocument(
    asset.predictedRef
  );

  if (!uploaded) {
    uploaded = await client.assets.upload(
      "image",
      data,
      {
        filename: `${asset.sourceHash}-enhanced.webp`,
        contentType: "image/webp"
      }
    );
  }

  if (
    uploaded._id !== asset.predictedRef ||
    uploaded.sha1hash !== hash(data, "sha1") ||
    uploaded.size !== data.length
  ) {
    throw new Error("Uploaded asset verification failed");
  }

  journal.state = "UPLOADED";

  await saveJournal(journal);

  console.log("Upload verified:", uploaded._id);

  const tx = client.transaction();

  for (const entry of snapshots) {
    const fields = Object.fromEntries(
      entry.changes.map(change => [
        change.path,
        change.predictedRef
      ])
    );

    tx.patch(entry.id, patch =>
      patch.ifRevisionId(entry.before._rev).set(fields)
    );
  }

  journal.state = "COMMIT_PENDING";

  await saveJournal(journal);

  await tx.commit({visibility: "sync"});

  const updated = await fetchDocuments();

  for (const entry of snapshots) {
    const doc = updated.find(d => d._id === entry.id);

    if (
      !doc ||
      !isDeepStrictEqual(
        content(doc),
        content(entry.after)
      )
    ) {
      throw new Error(
        `Post-migration verification failed: ${entry.id}`
      );
    }
  }

  journal.state = "APPLIED";
  journal.appliedAt = new Date().toISOString();

  await saveJournal(journal);

  console.log("Document verification: PASS");
  console.log("Original assets deleted: 0");
  console.log("=== PILOT APPLIED ===");
}

if (mode === "rollback") {
  if (process.env.OLA_CONFIRM !== "ROLLBACK_PILOT") {
    throw new Error("Explicit rollback confirmation required");
  }

  const journal = await readJson(journalFile);

  if (
    journal.projectId !== plan.projectId ||
    journal.dataset !== plan.dataset ||
    journal.oldRef !== asset.oldRef ||
    journal.newRef !== asset.predictedRef
  ) {
    throw new Error("Journal does not match pilot");
  }

  const original = await client.getDocument(journal.oldRef);

  if (!original) {
    throw new Error("Cannot rollback: original asset missing");
  }

  const docs = await fetchDocuments();

  const tx = client.transaction();

  let pending = 0;

  for (const entry of journal.snapshots) {
    const doc = docs.find(d => d._id === entry.id);

    if (!doc) {
      throw new Error("Rollback blocked: missing document");
    }

    if (
      isDeepStrictEqual(
        content(doc),
        content(entry.before)
      )
    ) {
      console.log("Already original:", entry.id);
      continue;
    }

    if (
      !isDeepStrictEqual(
        content(doc),
        content(entry.after)
      )
    ) {
      throw new Error(
        `Rollback blocked: subsequent edits in ${entry.id}`
      );
    }

    const fields = Object.fromEntries(
      entry.changes.map(change => [
        change.path,
        change.oldRef
      ])
    );

    tx.patch(entry.id, patch =>
      patch.ifRevisionId(doc._rev).set(fields)
    );

    pending++;
  }

  if (pending) {
    await tx.commit({visibility: "sync"});
  }

  const restored = await fetchDocuments();

  for (const entry of journal.snapshots) {
    const doc = restored.find(d => d._id === entry.id);

    if (
      !doc ||
      !isDeepStrictEqual(
        content(doc),
        content(entry.before)
      )
    ) {
      throw new Error("Rollback verification failed");
    }
  }

  journal.state = "ROLLED_BACK";
  journal.rolledBackAt = new Date().toISOString();

  await saveJournal(journal);

  console.log("Restored documents:", pending);
  console.log("Deleted assets: 0");
  console.log("Rollback verification: PASS");
  console.log("=== ROLLBACK COMPLETE ===");
}
