import {studioConfig} from "./studio-config.fixture";
import captured from "../fixtures/sanity-first-cms-published.json";
import {syntheticPilotDocument, legacyPilotDocument} from "./sanity-attribute-pilot.fixture";

/** Captured anonymous SDK response, cross-checked by MCP; not a synthetic API reply. */
export function publishedDocument(page: Page): Record<string, unknown> {
  const doc = captured.documents.find(doc => doc._id === `${page}Page`);
  if (!doc) throw Error("Missing captured document");
  return structuredClone(doc);
}

type Field = {name: string; type: string; fields?: Field[]};
export const cmsSchema = studioConfig.schema.types.map(type => studioConfig.legacyTypes?.find(legacy => legacy.name === type.name) ?? type);
export type Page = "home" | "about" | "weddings" | "balloons" | "bouquets" | "contact";
export const fixturePhoto = {asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-jpg`}, crop: {left: 0, right: 0, top: 0, bottom: 0}, hotspot: {x: 0.5, y: 0.5, width: 1, height: 1}};
function fieldsValue(fields: Field[], page: Page, prefix = ""): Record<string, unknown> {
  return Object.fromEntries(fields.filter(field => field.type !== "seoSettings").map(field => {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    return [field.name, field.type === "image" ? structuredClone(fixturePhoto) : field.fields ? fieldsValue(field.fields, page, path) : `CMS ${page} ${path}`];
  }));
}
export function completeDocument(page: Page): Record<string, unknown> {
  // Keep the existing OLD-format strict parser contract; dedicated pilot tests
  // separately exercise the current native arrays and reject mixed formats.
  if (page === "bouquets" || page === "balloons") {
    const doc = legacyPilotDocument(syntheticPilotDocument(`${page}Page`));
    function originalMarker(value: unknown, prefix: string): void {
      if (!value || typeof value !== "object" || Array.isArray(value)) return;
      const object = value as Record<string, unknown>;
      for (const [key, child] of Object.entries(object)) {
        if (["en", "ru", "sr"].includes(key)) object[key] = `CMS ${page} ${prefix}.${key}`;
        else originalMarker(child, prefix ? `${prefix}.${key}` : key);
      }
    }
    originalMarker(doc, "");
    return doc;
  }
  const type = cmsSchema.find(type => type.name === `${page}Page`);
  if (!type?.fields) throw Error("Missing fixture fields");
  return {_id: `${page}Page`, _type: `${page}Page`, ...fieldsValue(type.fields, page)};
}
export function at(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => node !== null && typeof node === "object" ? Reflect.get(node, key) : undefined, value);
}
export function set(doc: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split(".");
  let node = doc;
  for (const key of keys.slice(0, -1)) {
    const next = node[key];
    if (!next || typeof next !== "object" || Array.isArray(next)) throw Error(`Fixture path: ${path}`);
    node = next as Record<string, unknown>;
  }
  node[keys[keys.length - 1]] = value;
}
export function mergeDocument(page: Page, patch: Record<string, unknown>): Record<string, unknown> {
  function merge(base: Record<string, unknown>, edit: Record<string, unknown>): Record<string, unknown> {
    for (const [key, value] of Object.entries(edit)) {
      const previous = base[key];
      base[key] = value && typeof value === "object" && !Array.isArray(value) && previous && typeof previous === "object" && !Array.isArray(previous) ? merge(previous as Record<string, unknown>, value as Record<string, unknown>) : value;
    }
    return base;
  }
  return merge(completeDocument(page), patch);
}
