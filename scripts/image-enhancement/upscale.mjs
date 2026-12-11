import sharp from "sharp";
import {
  readFile,
  writeFile,
  mkdir,
  stat,
  rename,
  rm
} from "node:fs/promises";
import {createHash} from "node:crypto";
import {spawn} from "node:child_process";
import path from "node:path";

const work = ".local-tools/image-enhancement-010";

const config = JSON.parse(
  await readFile(
    new URL("./config.json", import.meta.url),
    "utf8"
  )
);

const plan = JSON.parse(
  await readFile(
    `${work}/enhancement-plan.json`,
    "utf8"
  )
);

const limit = Number(
  process.env.OLA_UPSCALE_LIMIT ?? "3"
);

if (!Number.isSafeInteger(limit) || limit < 1) {
  throw new Error("Invalid processing limit");
}

if (
  plan.projectId !== config.projectId ||
  plan.dataset !== config.dataset
) {
  throw new Error("Plan dataset mismatch");
}

const backup = process.env.OLA_IMAGE_BACKUP;

if (!backup) {
  throw new Error("OLA_IMAGE_BACKUP is required");
}

const backupReport = JSON.parse(
  await readFile(
    path.join(path.dirname(backup), "backup-report.json"),
    "utf8"
  )
);

if (backupReport.assetCompletenessVerified !== true) {
  throw new Error("Backup completeness not verified");
}

for (const folder of [
  "source-assets",
  "intermediate",
  "enhanced",
  "logs",
  "receipts"
]) {
  await mkdir(`${work}/${folder}`, {recursive: true});
}

const hash = (buffer, algorithm = "sha256") =>
  createHash(algorithm).update(buffer).digest("hex");

const candidates = plan.assets
  .filter(asset => asset.status === "UPSCALE");

const results = [];

function execute(binary, args, capture = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      stdio: [
        "ignore",
        capture ? "pipe" : "inherit",
        "inherit"
      ]
    });

    const chunks = [];

    if (capture) {
      child.stdout.on("data", chunk => chunks.push(chunk));
    }

    child.on("error", reject);

    child.on("close", code => {
      if (code !== 0) {
        reject(new Error(`${binary} exited with ${code}`));
      } else {
        resolve(Buffer.concat(chunks));
      }
    });
  });
}

console.log("=== VERIFY BACKUP CHECKSUM ===");

const expectedArchiveHash = (
  await readFile(
    path.join(path.dirname(backup), "SHA256SUMS"),
    "utf8"
  )
).trim().split(/\s+/)[0];

const archiveHashOutput = await execute(
  "sha256sum", [backup], true
);

const actualArchiveHash = archiveHashOutput
  .toString().trim().split(/\s+/)[0];

if (expectedArchiveHash !== actualArchiveHash) {
  throw new Error("Backup checksum mismatch");
}

console.log("=== INDEX BACKUP ===");

const members = (
  await execute("tar", ["-tzf", backup], true)
).toString().split("\n");

let processed = 0;
let skipped = 0;

console.log("=== UPSCALE START ===");
console.log("Candidates:", candidates.length);
console.log("Processing limit:", limit);

for (const asset of candidates) {
  if (processed >= limit) break;

  if (
    !/^[a-f0-9]{40}$/.test(asset.hash) ||
    !["jpg", "png", "webp"].includes(asset.format)
  ) {
    throw new Error("Invalid asset identifier");
  }

  const stem = asset.hash;

  const source =
    `${work}/source-assets/${stem}.${asset.format}`;

  const intermediate =
    `${work}/intermediate/${stem}.png`;

  const output =
    `${work}/enhanced/${stem}.webp`;

  const receipt =
    `${work}/receipts/${stem}.json`;

  console.log(`\n=== ASSET ${stem} ===`);

  try {
    const previous = JSON.parse(
      await readFile(receipt, "utf8")
    );

    const metadata = await sharp(output).metadata();

    const checksum = hash(await readFile(output));

    if (
      previous.sourceRef === asset.ref &&
      previous.model === config.engine.model &&
      previous.quality === config.output.quality &&
      previous.sha256 === checksum &&
      metadata.width === previous.width &&
      metadata.height === previous.height &&
      metadata.width >= asset.targetWidth - 1 &&
      metadata.height >= asset.targetHeight - 1
    ) {
      console.log("SKIP: verified existing result");
      results.push({...previous, status: "SKIPPED"});
      skipped++;
      continue;
    }
  } catch {
    // Missing or invalid output will be rebuilt.
  }

  const filename =
    `${stem}-${asset.width}x${asset.height}.${asset.format}`;

  const matches = members.filter(member =>
    member.endsWith(`/images/${filename}`)
  );

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one archived original: ${filename}`
    );
  }

  const original = await execute(
    "tar",
    ["-xOzf", backup, "--", matches[0]],
    true
  );

  if (hash(original, "sha1") !== stem) {
    throw new Error("Original SHA-1 mismatch");
  }

  await writeFile(source, original);

  const sourceMeta = await sharp(source).metadata();

  if (
    sourceMeta.width !== asset.width ||
    sourceMeta.height !== asset.height
  ) {
    throw new Error("Original dimensions mismatch");
  }

  // Avoid silently changing orientation or animated images.
  if (
    (sourceMeta.orientation ?? 1) !== 1 ||
    (sourceMeta.pages ?? 1) > 1
  ) {
    console.log("MANUAL REVIEW: orientation or animation");
    results.push({
      sourceRef: asset.ref,
      status: "MANUAL_REVIEW"
    });
    continue;
  }

  let aiInput = source;
  let temporaryInput = null;

  if (sourceMeta.hasAlpha) {
    const stats = await sharp(source).stats();
    const alpha = stats.channels.at(-1);

    if (!stats.isOpaque || alpha.min !== alpha.max) {
      console.log("MANUAL REVIEW: actual transparency");

      results.push({
        sourceRef: asset.ref,
        status: "MANUAL_REVIEW",
        reason: "TRANSPARENCY"
      });

      continue;
    }

    temporaryInput =
      `${work}/intermediate/${stem}-opaque.png`;

    await sharp(source)
      .removeAlpha()
      .toColourspace("srgb")
      .png()
      .toFile(temporaryInput);

    aiInput = temporaryInput;

    console.log("ALPHA: fully opaque, safely removed");
  }

  if (
    asset.targetWidth > asset.width * 4 ||
    asset.targetHeight > asset.height * 4
  ) {
    throw new Error("Requested scale exceeds 4x");
  }

  await rm(intermediate, {force: true});

  const start = Date.now();

  await execute(config.engine.binary, [
    "-i", aiInput,
    "-o", intermediate,
    "-m", config.engine.models,
    "-n", config.engine.model,
    "-z", "4",
    "-s", "4",
    "-g", String(config.engine.gpu),
    "-t", String(config.engine.tile),
    "-j", "1:1:1",
    "-f", "png"
  ]);

  const aiMeta = await sharp(intermediate).metadata();

  if (
    aiMeta.width !== asset.width * 4 ||
    aiMeta.height !== asset.height * 4
  ) {
    throw new Error("Unexpected AI output dimensions");
  }

  const temporary = `${output}.tmp`;

  await sharp(intermediate)
    .resize({
      width: asset.targetWidth,
      height: asset.targetHeight,
      fit: "inside",
      kernel: "lanczos3",
      withoutEnlargement: true
    })
    .toColourspace("srgb")
    .webp({
      quality: config.output.quality
    })
    .toFile(temporary);

  const metadata = await sharp(temporary).metadata();

  if (
    metadata.width < asset.targetWidth - 1 ||
    metadata.height < asset.targetHeight - 1
  ) {
    throw new Error("Final resolution insufficient");
  }

  // Force full decoding, not just metadata inspection.
  await sharp(temporary).stats();

  const file = await stat(temporary);

  const result = {
    sourceRef: asset.ref,
    sourceHash: stem,
    model: config.engine.model,
    quality: config.output.quality,
    originalWidth: asset.width,
    originalHeight: asset.height,
    width: metadata.width,
    height: metadata.height,
    bytes: file.size,
    sha256: hash(await readFile(temporary)),
    elapsedSeconds: (Date.now() - start) / 1000,
    status: "PREPARED",
    output,
    references: asset.references.length,
    preparedAt: new Date().toISOString()
  };

  await rename(temporary, output);

  await writeFile(
    `${receipt}.tmp`,
    JSON.stringify(result, null, 2)
  );

  await rename(`${receipt}.tmp`, receipt);

  await rm(intermediate, {force: true});

  if (temporaryInput) {
    await rm(temporaryInput, {force: true});
  }

  results.push(result);

  processed++;

  console.log(JSON.stringify(result, null, 2));
}

await writeFile(
  `${work}/upscale-results.json`,
  JSON.stringify(results, null, 2)
);

console.log("\n=== UPSCALE COMPLETE ===");
console.log("Newly processed:", processed);
console.log("Existing verified outputs:", skipped);
console.log("Results:", `${work}/upscale-results.json`);
console.log("Sanity mutations: 0");
