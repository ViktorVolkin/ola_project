import {readFileSync} from "node:fs";
import {studioConfig} from "./studio-config.fixture";
import {expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {balloonsImagePaths} from "@/content/sanity/balloons";
import mapping from "../../scripts/content-diff/mapping.json";

type Field = {name: string; type: string; fields?: Field[]; group?: string};
it("Studio singleton schema covers every resolved fallback field and photo path", () => {
  const config = studioConfig;
  const structureSource = readFileSync(
    "studio/structure/index.js", "utf8"
  );
  const presentationSource = readFileSync(
    "studio/presentation/index.js", "utf8"
  );
  expect(config.document.singletons).toContain("balloonsPage");
  const schema = config.schema.types.find(field => field.name === "balloonsPage");
  if (!schema?.fields) throw Error("Balloons fields missing");
  const paths = new Set<string>();
  function visit(fields: Field[], prefix = "") {
    for (const field of fields) {
      const path = prefix ? `${prefix}.${field.name}` : field.name;
      if (field.type === "image" || ["string", "text"].includes(field.type)) paths.add(path);
      if (field.fields) visit(field.fields, path);
    }
  }
  visit(schema.fields);
  for (const locale of ["en", "ru", "sr"] as const) {
    for (const path of [...Object.values(mapping.balloons).map(path => `${path}.${locale}`), ...Object.values(balloonsImagePaths)]) expect(paths.has(path), path).toBe(true);
  }
  expect(structureSource).toMatch(/documentId\(["']balloonsPage["']\)/);
  for (const locale of ["en", "ru", "sr"]) expect(presentationSource).toMatch(new RegExp(`href: ["']/${locale}/balloons["']`));
});
