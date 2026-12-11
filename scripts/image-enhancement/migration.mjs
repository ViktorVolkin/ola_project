import sharp from "sharp";
import {createClient} from "@sanity/client";
import {readFile, writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";

const work = ".local-tools/image-enhancement-010";

const mode = process.argv[2] ?? "dry-run";

if (mode !== "dry-run") {
  throw new Error("Only dry-run is enabled");
}

const readJson = async file =>
  JSON.parse(await readFile(file, "utf8"));

const hash = (buffer, algorithm) =>
  createHash(algorithm).update(buffer).digest("hex");

const plan = await readJson(
  `${work}/enhancement-plan.json`
);

if (
  plan.projectId !== "zhn2ddaj" ||
  plan.dataset !== "staging"
) {
  throw new Error("Unexpected project or dataset");
}

const token = process.env.SANITY_API_WRITE_TOKEN;

if (!token) {
  throw new Error("Token missing");
}

const client = createClient({
  projectId: plan.projectId,
  dataset: plan.dataset,
  apiVersion: "2025-02-19",
  useCdn: false,
  perspective: "raw",
  token
});

const candidates = plan.assets.filter(
  asset => asset.status === "UPSCALE"
);

const replacements = [];
const issues = [];

let originalBytes = 0;
let enhancedBytes = 0;

console.log("=== FINAL ASSET VALIDATION ===");

for (const asset of candidates) {
  const stem = asset.hash;

  const receipt = await readJson(
    `${work}/receipts/${stem}.json`
  );

  const source = await readFile(
    `${work}/source-assets/${stem}.${asset.format}`
  );

  const output =
    `${work}/enhanced/${stem}.webp`;

  const data = await readFile(output);

  const meta = await sharp(data).metadata();

  await sharp(data).stats();

  const aspectError = Math.abs(
    (meta.width / meta.height) /
    (asset.width / asset.height) - 1
  );

  const checks = {
    originalHash: hash(source, "sha1") === stem,
    enhancedHash: hash(data, "sha256") === receipt.sha256,
    sourceRef: receipt.sourceRef === asset.ref,
    format: meta.format === "webp",
    width: meta.width >= asset.targetWidth - 1,
    height: meta.height >= asset.targetHeight - 1,
    receiptWidth: meta.width === receipt.width,
    receiptHeight: meta.height === receipt.height,
    fileSize: data.length === receipt.bytes,
    aspectRatio: aspectError <= 0.002,
    model: receipt.model === plan.config.engine.model,
    quality: receipt.quality === plan.config.output.quality
  };

  if (!Object.values(checks).every(Boolean)) {
    issues.push({ref: asset.ref, checks});
    continue;
  }

  const newHash = hash(data, "sha1");

  const predictedRef =
    `image-${newHash}-${meta.width}x${meta.height}-webp`;

  replacements.push({
    oldRef: asset.ref,
    predictedRef,
    sourceHash: stem,
    sha256: receipt.sha256,
    output,
    width: meta.width,
    height: meta.height,
    originalBytes: source.length,
    enhancedBytes: data.length,
    references: asset.references,
    browserMeasurements: asset.browserMeasurements,
    browserScale: asset.browserScale,
    studioScale: asset.studioScale
  });

  originalBytes += source.length;
  enhancedBytes += data.length;
}

console.log("Candidates:", candidates.length);
console.log("Validated:", replacements.length);
console.log("Invalid:", issues.length);

console.log("\n=== LIVE DOCUMENT VALIDATION ===");

const ids = [...new Set(
  replacements.flatMap(
    item => item.references.map(ref => ref.document)
  )
)];

const documents = await client.fetch(
  '*[_id in $ids]',
  {ids}
);

const byId = new Map(
  documents.map(doc => [doc._id, doc])
);

const changes = [];

for (const item of replacements) {
  for (const ref of item.references) {
    const doc = byId.get(ref.document);

    if (!doc) {
      issues.push({
        document: ref.document,
        reason: "DOCUMENT_MISSING"
      });
      continue;
    }

    if (doc._rev !== ref.revision) {
      issues.push({
        document: ref.document,
        reason: "REVISION_CHANGED"
      });
      continue;
    }

    let current = doc;
    let safePath = [];

    for (const part of ref.path) {
      if (typeof part === "number") {
        const entry = current?.[part];

        if (
          !Array.isArray(current) ||
          !entry?._key ||
          current.filter(
            value => value?._key === entry._key
          ).length !== 1
        ) {
          current = null;
          break;
        }

        safePath.push(
          `[_key==${JSON.stringify(entry._key)}]`
        );

        current = entry;
      } else {
        if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(part)) {
          current = null;
          break;
        }

        safePath.push(
          safePath.length ? `.${part}` : part
        );

        current = current?.[part];
      }
    }

    if (current?.asset?._ref !== item.oldRef) {
      issues.push({
        document: ref.document,
        path: ref.path,
        reason: "ASSET_REFERENCE_MISMATCH"
      });
      continue;
    }

    changes.push({
      document: doc._id,
      revision: doc._rev,
      type: doc._type,
      path: safePath.join("") + ".asset._ref",
      oldRef: item.oldRef,
      predictedRef: item.predictedRef
    });
  }
}

console.log("Documents expected:", ids.length);
console.log("Documents found:", documents.length);
console.log("References to replace:", changes.length);

console.log("\n=== OTHER ASSET REFERENCES ===");

const oldRefs = replacements.map(item => item.oldRef);

const related = await client.fetch(
  '*[references($refs)]{_id,_type}',
  {refs: oldRefs}
);

const unexpected = related.filter(
  doc => !byId.has(doc._id)
);

console.log("Other referencing documents:",
  unexpected.length);

console.log(JSON.stringify(unexpected, null, 2));

for (const doc of unexpected) {
  issues.push({
    document: doc._id,
    type: doc._type,
    reason: "UNPLANNED_REFERENCE"
  });
}

console.log("\n=== MIGRATION SUMMARY ===");

const inventory = await client.fetch(
  '{"total":count(*),"images":count(*[_type=="sanity.imageAsset"])}'
);

const existing = await client.fetch(
  '*[_id in $ids]._id',
  {ids: replacements.map(item => item.predictedRef)}
);

const newIds = new Set(
  replacements.map(item => item.predictedRef)
);

for (const id of existing) newIds.delete(id);

console.log("Current objects:", inventory.total);
console.log("Current images:", inventory.images);
console.log("Existing enhanced assets:", existing.length);
console.log("Estimated new assets:", newIds.size);
console.log("Projected objects:", inventory.total + newIds.size);
console.log("Original MB:", (originalBytes / 1e6).toFixed(2));
console.log("Enhanced MB:", (enhancedBytes / 1e6).toFixed(2));

const report = {
  createdAt: new Date().toISOString(),
  mode,
  projectId: plan.projectId,
  dataset: plan.dataset,
  candidates: candidates.length,
  validated: replacements.length,
  originalBytes,
  enhancedBytes,
  documents: ids.length,
  references: changes.length,
  inventory,
  estimatedNewAssets: newIds.size,
  replacements,
  changes,
  issues
};

await writeFile(
  `${work}/migration-plan.json`,
  JSON.stringify(report, null, 2),
  {mode: 0o600}
);

console.log("\n=== ISSUES ===");
console.log(JSON.stringify(issues, null, 2));

const ok =
  issues.length === 0 &&
  replacements.length === candidates.length;

console.log("\n=== FINAL RESULT ===");
console.log("Technical dry-run:", ok ? "PASS" : "FAIL");
console.log("Validated assets:", replacements.length);
console.log("Affected documents:", ids.length);
console.log("References to replace:", changes.length);
console.log("Issues:", issues.length);
console.log("Sanity mutations: 0");
console.log("Report:", `${work}/migration-plan.json`);
console.log("=== COMPLETE ===");

if (!ok) process.exitCode = 1;
