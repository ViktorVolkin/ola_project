import {readFile, writeFile, mkdir} from "node:fs/promises";
import {imageTarget, imageQuality} from
  "../../studio/lib/image-quality.mjs";

const config = JSON.parse(
  await readFile(
    new URL("./config.json", import.meta.url),
    "utf8"
  )
);

const work = ".local-tools/image-enhancement-010";

await mkdir(work, {recursive: true});

const sources = [
  ".local-tools/image-geometry-008/2026-12-10T13-06-27-268Z/images.jsonl",
  ".local-tools/image-geometry-008/2026-12-10T14-56-00-953Z/images.jsonl"
];

const query = `*[
  _type in [
    "product",
    "homePage",
    "aboutPage",
    "weddingsPage",
    "balloonsPage",
    "contactPage",
    "bouquetsPage"
  ]
  && !(_id in path("drafts.**"))
  && !(_id in path("versions.**"))
]`;

const endpoint = new URL(
  `https://${config.projectId}.api.sanity.io` +
  `/v2025-02-19/data/query/${config.dataset}`
);

endpoint.searchParams.set("query", query);
endpoint.searchParams.set("perspective", "published");

const token = process.env.SANITY_API_READ_TOKEN;

const response = await fetch(endpoint, {
  headers: token
    ? {Authorization: `Bearer ${token}`}
    : {},
  signal: AbortSignal.timeout(60000)
});

if (!response.ok) {
  throw new Error(`Sanity query failed: ${response.status}`);
}

const {result: docs} = await response.json();

if (!Array.isArray(docs) || !docs.length) {
  throw new Error("No Sanity documents returned");
}

const assets = new Map();
const unknown = [];

function visit(value, doc, path = []) {
  if (!value || typeof value !== "object") return;

  if (Array.isArray(value)) {
    value.forEach((item, i) =>
      visit(item, doc, [...path, i])
    );
    return;
  }

  const ref = value.asset?._ref;

  if (typeof ref === "string" && ref.startsWith("image-")) {
    const match =
      /^image-([a-f0-9]{40})-(\d+)x(\d+)-(jpg|png|webp)$/
        .exec(ref);

    if (!match) {
      unknown.push({
        document: doc._id,
        path,
        asset: ref
      });
      return;
    }

    const [, hash, width, height, format] = match;

    if (!assets.has(ref)) {
      assets.set(ref, {
        ref,
        hash,
        width: Number(width),
        height: Number(height),
        format,
        studioScale: 1,
        browserScale: 1,
        references: [],
        browserMeasurements: 0
      });
    }

    const item = assets.get(ref);

    const target = imageTarget(doc._type, path);
    const quality = imageQuality(value, target);

    item.references.push({
      document: doc._id,
      revision: doc._rev,
      type: doc._type,
      active: doc.active,
      path,
      crop: value.crop ?? null,
      hotspot: value.hotspot ?? null,
      quality
    });

    if (quality && quality.ratio > 0) {
      item.studioScale = Math.max(
        item.studioScale,
        1 / quality.ratio
      );
    }

    return;
  }

  for (const [key, child] of Object.entries(value)) {
    visit(child, doc, [...path, key]);
  }
}

docs.forEach(doc => visit(doc, doc));

const byHash = new Map(
  [...assets.values()].map(item => [item.hash, item])
);

console.log("=== LIVE CMS INVENTORY ===");
console.log("Documents:", docs.length);
console.log("Unique referenced assets:", assets.size);
console.log("Unrecognised image references:", unknown.length);

const latestMeasurements = new Map();

let unmatchedBrowserRows = 0;

for (const source of sources) {
  const content = await readFile(source, "utf8");

  for (const line of content.split("\n")) {
    if (!line.trim()) continue;

    const row = JSON.parse(line);

    if (
      row.viewport > config.maxViewport ||
      row.dpr > config.maxDpr ||
      row.fit !== "cover" ||
      !row.currentSrc ||
      !Number.isFinite(row.boxWidth) ||
      !Number.isFinite(row.boxHeight) ||
      row.boxWidth <= 0 ||
      row.boxHeight <= 0
    ) continue;

    let url;

    try {
      url = new URL(row.currentSrc);

      if (url.pathname === "/_next/image") {
        url = new URL(url.searchParams.get("url"));
      }
    } catch {
      continue;
    }

    if (
      url.hostname !== "cdn.sanity.io" ||
      !url.pathname.startsWith(
        `/images/${config.projectId}/${config.dataset}/`
      )
    ) continue;

    const match =
      /\/([a-f0-9]{40})-(\d+)x(\d+)\./
        .exec(url.pathname);

    if (!match) continue;

    const asset = byHash.get(match[1]);

    if (!asset) {
      unmatchedBrowserRows++;
      continue;
    }

    const crop = url.searchParams.get("rect")
      ?.split(",").map(Number);

    const cw = crop ? crop[2] : asset.width;
    const ch = crop ? crop[3] : asset.height;

    if (
      !Number.isFinite(cw) ||
      !Number.isFinite(ch) ||
      cw <= 0 ||
      ch <= 0
    ) continue;

    const requiredWidth = row.boxWidth * row.dpr;
    const requiredHeight = row.boxHeight * row.dpr;

    const requiredScale = Math.max(
      1,
      requiredWidth / cw,
      requiredHeight / ch
    );

    const key = JSON.stringify([
      asset.ref,
      row.route,
      row.section,
      row.viewport,
      row.dpr,
      row.alt,
      row.boxWidth,
      row.boxHeight
    ]);

    latestMeasurements.set(key, {
      asset,
      requiredScale
    });
  }
}

for (const {asset, requiredScale} of
  latestMeasurements.values()) {
  asset.browserMeasurements++;

  asset.browserScale = Math.max(
    asset.browserScale,
    requiredScale
  );
}

const plan = [...assets.values()].map(asset => {
  const scale = Math.max(
    asset.studioScale,
    asset.browserScale
  );

  const status =
    1 / scale >= config.minCoverage
      ? "PASS"
      : scale > config.maxScale
        ? "REPLACE_ORIGINAL"
        : "UPSCALE";

  return {
    ...asset,
    status,
    scale,
    targetWidth: Math.ceil(asset.width * scale),
    targetHeight: Math.ceil(asset.height * scale)
  };
});

plan.sort((a, b) => b.scale - a.scale);

const counts = {};

for (const asset of plan) {
  counts[asset.status] =
    (counts[asset.status] ?? 0) + 1;
}

const report = {
  createdAt: new Date().toISOString(),
  projectId: config.projectId,
  dataset: config.dataset,
  config,
  sources,
  documentCount: docs.length,
  uniqueAssets: assets.size,
  unmatchedBrowserRows,
  counts,
  unknown,
  assets: plan
};

await writeFile(
  `${work}/enhancement-plan.json`,
  JSON.stringify(report, null, 2)
);

console.log("\n=== ENHANCEMENT PLAN ===");

console.log(JSON.stringify(counts, null, 2));

console.log("\n=== ASSETS REQUIRING ACTION ===");

for (const item of plan.filter(a => a.status !== "PASS")) {
  console.log(
    item.status.padEnd(17),
    `${item.width}x${item.height}`,
    "=>",
    `${item.targetWidth}x${item.targetHeight}`,
    `scale=${item.scale.toFixed(2)}`,
    `refs=${item.references.length}`,
    item.hash
  );
}

console.log("\n=== REPORT ===");
console.log(`${work}/enhancement-plan.json`);
console.log("Unmatched browser rows:", unmatchedBrowserRows);
console.log("No mutations performed.");
