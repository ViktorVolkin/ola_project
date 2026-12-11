import {createClient} from "@sanity/client";
import {
  readFile,
  writeFile,
  rename,
  stat
} from "node:fs/promises";
import {createHash} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {execFileSync} from "node:child_process";
import path from "node:path";

const work = ".local-tools/image-enhancement-010";
const mode = process.argv[2] ?? "dry-run";

const readJson = async file =>
  JSON.parse(await readFile(file, "utf8"));

const hash = (data, algorithm = "sha256") =>
  createHash(algorithm).update(data).digest("hex");

const planFile = `${work}/migration-plan.json`;
const planData = await readFile(planFile);
const plan = JSON.parse(planData);
const planHash = hash(planData);

const journalFile = `${work}/migration-batch-journal.json`;

if (!["dry-run", "apply", "rollback"].includes(mode)) {
  throw new Error("Invalid mode");
}

if (
  plan.projectId !== "zhn2ddaj" ||
  plan.dataset !== "staging" ||
  plan.issues.length ||
  plan.validated !== plan.candidates ||
  plan.candidates !== 89 ||
  plan.changes.length !== 122
) {
  throw new Error("Unexpected migration plan");
}

const token = process.env.SANITY_API_WRITE_TOKEN;

if (!token) {
  throw new Error("Missing write token");
}

const client = createClient({
  projectId: plan.projectId,
  dataset: plan.dataset,
  apiVersion: "2025-02-19",
  useCdn: false,
  perspective: "raw",
  token
});

const ids = [...new Set(
  plan.changes.map(c => c.document)
)];

const oldRefs = [...new Set(
  plan.replacements.map(a => a.oldRef)
)];

const replacements = new Map();

for (const asset of plan.replacements) {
  const previous = replacements.get(asset.predictedRef);

  if (previous && previous.sha256 !== asset.sha256) {
    throw new Error("Conflicting asset deduplication");
  }

  replacements.set(asset.predictedRef, asset);
}

function content(doc) {
  const rest = {...doc};
  delete rest._rev;
  delete rest._updatedAt;
  return rest;
}

function equalContent(a, b) {
  return Boolean(a && b) &&
    isDeepStrictEqual(content(a), content(b));
}

async function fetchDocuments() {
  return client.fetch(
    '*[_id in $ids]',
    {ids}
  );
}

function scanReferences(
  value,
  targets,
  parts = [],
  out = []
) {
  if (!value || typeof value !== "object") {
    return out;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      if (!item || typeof item !== "object") {
        continue;
      }

      const key = item._key;

      if (
        typeof key !== "string" ||
        value.filter(v => v?._key === key).length !== 1
      ) {
        const text = JSON.stringify(item);

        if ([...targets].some(ref => text.includes(ref))) {
          throw new Error("Unsafe array reference");
        }

        continue;
      }

      scanReferences(
        item,
        targets,
        [...parts, `[_key==${JSON.stringify(key)}]`],
        out
      );
    }

    return out;
  }

  for (const [key, child] of Object.entries(value)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      const text = JSON.stringify(child) ?? "";

      if ([...targets].some(ref => text.includes(ref))) {
        throw new Error("Unsafe field reference");
      }

      continue;
    }

    const next = [
      ...parts,
      parts.length ? `.${key}` : key
    ];

    if (key === "_ref" && targets.has(child)) {
      out.push({
        path: next.join(""),
        ref: child,
        object: value
      });
    } else {
      scanReferences(child, targets, next, out);
    }
  }

  return out;
}

async function saveJournal(journal, initial = false) {
  if (initial) {
    await writeFile(
      journalFile,
      JSON.stringify(journal, null, 2),
      {flag: "wx", mode: 0o600, flush: true}
    );

    return;
  }

  await writeFile(
    `${journalFile}.tmp`,
    JSON.stringify(journal, null, 2),
    {mode: 0o600, flush: true}
  );

  await rename(`${journalFile}.tmp`, journalFile);
}

async function loadJournal() {
  try {
    const journal = await readJson(journalFile);

    if (
      journal.planHash !== planHash ||
      journal.projectId !== plan.projectId ||
      journal.dataset !== plan.dataset
    ) {
      throw new Error("Journal and migration plan differ");
    }

    return journal;
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function validateFiles() {
  for (const asset of plan.replacements) {
    const data = await readFile(asset.output);

    if (
      hash(data) !== asset.sha256 ||
      hash(data, "sha1") !==
        asset.predictedRef.split("-")[1] ||
      data.length !== asset.enhancedBytes
    ) {
      throw new Error(
        `File validation failed: ${asset.oldRef}`
      );
    }
  }
}

async function preflight() {
  await validateFiles();

  const docs = await fetchDocuments();

  if (docs.length !== ids.length) {
    throw new Error("Missing migration documents");
  }

  const related = await client.fetch(
    '*[references($refs)]{_id}',
    {refs: oldRefs}
  );

  if (!isDeepStrictEqual(
    related.map(d => d._id).sort(),
    [...ids].sort()
  )) {
    throw new Error("Unexpected referencing documents");
  }

  const originals = await client.fetch(
    '*[_id in $refs && _type=="sanity.imageAsset"]._id',
    {refs: oldRefs}
  );

  if (!isDeepStrictEqual(
    originals.sort(),
    [...oldRefs].sort()
  )) {
    throw new Error("Original assets missing");
  }

  const targets = new Set(oldRefs);
  const snapshots = [];

  for (const doc of docs) {
    const planned = plan.changes.filter(
      c => c.document === doc._id
    );

    if (planned.some(c => c.revision !== doc._rev)) {
      throw new Error(`Revision changed: ${doc._id}`);
    }

    const after = structuredClone(doc);

    const found = scanReferences(after, targets);

    const expectedPairs = planned.map(c =>
      JSON.stringify([c.path, c.oldRef])
    ).sort();

    const actualPairs = found.map(c =>
      JSON.stringify([c.path, c.ref])
    ).sort();

    if (!isDeepStrictEqual(expectedPairs, actualPairs)) {
      throw new Error(`Reference mismatch: ${doc._id}`);
    }

    for (const reference of found) {
      const change = planned.find(c =>
        c.path === reference.path &&
        c.oldRef === reference.ref
      );

      reference.object._ref = change.predictedRef;
    }

    snapshots.push({
      id: doc._id,
      before: doc,
      after,
      changes: planned
    });
  }

  return snapshots;
}

async function verifyBackup() {
  const archive = process.env.OLA_IMAGE_BACKUP;

  if (!archive) {
    throw new Error("Verified backup required");
  }

  const report = await readJson(
    path.join(path.dirname(archive), "backup-report.json")
  );

  if (
    report.assetCompletenessVerified !== true ||
    report.migrationDocumentsVerified !== true
  ) {
    throw new Error("Backup verification missing");
  }

  const age = Date.now() - (await stat(archive)).mtimeMs;

  if (age < 0 || age > 3600000) {
    throw new Error("Backup older than 60 minutes");
  }

  const expected = (
    await readFile(
      path.join(path.dirname(archive), "SHA256SUMS"),
      "utf8"
    )
  ).trim().split(/\s+/)[0];

  const actual = execFileSync(
    "sha256sum",
    [archive],
    {encoding: "utf8"}
  ).trim().split(/\s+/)[0];

  if (expected !== actual) {
    throw new Error("Backup checksum mismatch");
  }

  return {archive, sha256: actual};
}

async function verifyUploaded(asset, doc) {
  if (
    !doc ||
    doc._type !== "sanity.imageAsset" ||
    doc._id !== asset.predictedRef ||
    doc.sha1hash !== asset.predictedRef.split("-")[1] ||
    doc.size !== asset.enhancedBytes ||
    doc.metadata?.dimensions?.width !== asset.width ||
    doc.metadata?.dimensions?.height !== asset.height
  ) {
    throw new Error(
      `Uploaded asset validation failed: ${asset.predictedRef}`
    );
  }
}

async function verifyDocuments(snapshots, field) {
  const docs = await fetchDocuments();
  const byId = new Map(docs.map(d => [d._id, d]));

  for (const snapshot of snapshots) {
    if (!equalContent(
      byId.get(snapshot.id),
      snapshot[field]
    )) {
      throw new Error(
        `Document verification failed: ${snapshot.id}`
      );
    }
  }
}

if (mode === "dry-run") {
  const snapshots = await preflight();

  const existing = await client.fetch(
    '*[_id in $refs]',
    {refs: [...replacements.keys()]}
  );

  for (const doc of existing) {
    await verifyUploaded(replacements.get(doc._id), doc);
  }

  const total = await client.fetch("count(*)");

  const patchFields = snapshots.reduce(
    (sum, entry) => sum + entry.changes.length,
    0
  );

  const patchBytes = Buffer.byteLength(JSON.stringify(
    snapshots.map(entry => ({
      id: entry.id,
      set: Object.fromEntries(
        entry.changes.map(c => [
          c.path,
          c.predictedRef
        ])
      )
    }))
  ));

  console.log("=== BATCH MIGRATION DRY RUN ===");
  console.log("Validated files:", plan.replacements.length);
  console.log("Unique enhanced assets:", replacements.size);
  console.log("Existing verified assets:", existing.length);
  console.log("Assets to upload:", replacements.size - existing.length);
  console.log("Documents:", snapshots.length);
  console.log("References:", patchFields);
  console.log("Current objects:", total);
  console.log("Projected objects:",
    total + replacements.size - existing.length);
  console.log("Patch payload estimate:", patchBytes, "bytes");
  console.log("Original assets: PASS");
  console.log("Exact reference validation: PASS");
  console.log("Revision validation: PASS");
  console.log("Sanity mutations: 0");
  console.log("=== BATCH DRY RUN PASS ===");
}

if (mode === "apply") {
  if (process.env.OLA_CONFIRM !== "APPLY_BATCH") {
    throw new Error("Explicit batch confirmation required");
  }

  let journal = await loadJournal();

  if (!journal) {
    const backup = await verifyBackup();
    const snapshots = await preflight();

    journal = {
      projectId: plan.projectId,
      dataset: plan.dataset,
      planHash,
      createdAt: new Date().toISOString(),
      state: "PREPARED",
      backup,
      uploaded: [],
      snapshots
    };

    await saveJournal(journal, true);
  }

  if (journal.state === "ROLLED_BACK") {
    throw new Error("Batch was rolled back; rebuild plan");
  }

  const current = await fetchDocuments();
  const byId = new Map(current.map(d => [d._id, d]));

  const alreadyApplied = journal.snapshots.every(
    entry => equalContent(byId.get(entry.id), entry.after)
  );

  if (alreadyApplied) {
    await verifyDocuments(journal.snapshots, "after");

    for (const asset of replacements.values()) {
      await verifyUploaded(
        asset,
        await client.getDocument(asset.predictedRef)
      );
    }

    journal.state = "APPLIED";
    await saveJournal(journal);

    console.log("Migration already applied and verified");
    console.log("=== BATCH APPLIED ===");
    process.exit(0);
  }

  await preflight();

  console.log("=== BATCH ASSET UPLOAD ===");

  let uploadedCount = 0;
  let reusedCount = 0;

  for (const asset of replacements.values()) {
    let doc = await client.getDocument(asset.predictedRef);

    if (doc) {
      reusedCount++;
    } else {
      const data = await readFile(asset.output);

      if (hash(data) !== asset.sha256) {
        throw new Error("Asset changed before upload");
      }

      doc = await client.assets.upload(
        "image",
        data,
        {
          filename: `${asset.sourceHash}-enhanced.webp`,
          contentType: "image/webp"
        }
      );

      uploadedCount++;
    }

    await verifyUploaded(asset, doc);

    if (!journal.uploaded.includes(doc._id)) {
      journal.uploaded.push(doc._id);
    }

    await saveJournal(journal);

    console.log(
      `${journal.uploaded.length}/${replacements.size}`,
      doc._id
    );
  }

  await preflight();

  journal.state = "COMMIT_PENDING";
  await saveJournal(journal);

  const tx = client.transaction();

  for (const entry of journal.snapshots) {
    const fields = Object.fromEntries(
      entry.changes.map(c => [
        c.path,
        c.predictedRef
      ])
    );

    tx.patch(entry.id, patch =>
      patch.ifRevisionId(entry.before._rev).set(fields)
    );
  }

  await tx.commit({visibility: "sync"});

  await verifyDocuments(journal.snapshots, "after");

  journal.state = "APPLIED";
  journal.appliedAt = new Date().toISOString();

  await saveJournal(journal);

  console.log("New assets uploaded:", uploadedCount);
  console.log("Existing assets reused:", reusedCount);
  console.log("Documents verified:", ids.length);
  console.log("References replaced:", plan.changes.length);
  console.log("Original assets deleted: 0");
  console.log("=== BATCH APPLIED ===");
}

if (mode === "rollback") {
  if (process.env.OLA_CONFIRM !== "ROLLBACK_BATCH") {
    throw new Error("Explicit rollback confirmation required");
  }

  const journal = await loadJournal();

  if (!journal) {
    throw new Error("Migration journal missing");
  }

  const originals = await client.fetch(
    '*[_id in $refs && _type=="sanity.imageAsset"]._id',
    {refs: oldRefs}
  );

  if (originals.length !== oldRefs.length) {
    throw new Error("Original assets missing");
  }

  const docs = await fetchDocuments();
  const byId = new Map(docs.map(d => [d._id, d]));

  const tx = client.transaction();

  let pending = 0;

  for (const entry of journal.snapshots) {
    const doc = byId.get(entry.id);

    if (equalContent(doc, entry.before)) {
      continue;
    }

    if (!equalContent(doc, entry.after)) {
      throw new Error(
        `Rollback blocked by external edits: ${entry.id}`
      );
    }

    const fields = Object.fromEntries(
      entry.changes.map(c => [
        c.path,
        c.oldRef
      ])
    );

    tx.patch(entry.id, patch =>
      patch.ifRevisionId(doc._rev).set(fields)
    );

    pending++;
  }

  journal.state = "ROLLBACK_PENDING";
  await saveJournal(journal);

  if (pending) {
    await tx.commit({visibility: "sync"});
  }

  await verifyDocuments(journal.snapshots, "before");

  journal.state = "ROLLED_BACK";
  journal.rolledBackAt = new Date().toISOString();

  await saveJournal(journal);

  console.log("Restored documents:", pending);
  console.log("Deleted assets: 0");
  console.log("Rollback verification: PASS");
  console.log("=== BATCH ROLLBACK COMPLETE ===");
}
