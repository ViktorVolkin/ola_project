import {createClient} from "@sanity/client";
import {readFile, writeFile} from "node:fs/promises";

const work = ".local-tools/image-enhancement-010";

const plan = JSON.parse(await readFile(
  `${work}/migration-plan.json`, "utf8"
));

if (
  plan.projectId !== "zhn2ddaj" ||
  plan.dataset !== "staging" ||
  plan.issues.length
) {
  throw new Error("Invalid migration plan");
}

const token = process.env.SANITY_API_WRITE_TOKEN;

if (!token) {
  throw new Error("Missing token");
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

const live = await client.fetch(`{
  "assets": *[
    _type in ["sanity.imageAsset", "sanity.fileAsset"]
  ]{_id,_type,sha1hash,size},
  "documents": *[_id in $ids]{_id,_rev}
}`, {ids});

if (live.documents.length !== ids.length) {
  throw new Error("Missing migration documents");
}

for (const change of plan.changes) {
  const doc = live.documents.find(
    d => d._id === change.document
  );

  if (doc?._rev !== change.revision) {
    throw new Error(`Changed revision: ${change.document}`);
  }
}

await writeFile(
  `${work}/pre-migration-live.json`,
  JSON.stringify(live, null, 2),
  {mode: 0o600}
);

console.log("Live assets:", live.assets.length);
console.log("Live migration documents:", live.documents.length);
console.log("Migration revisions: PASS");
