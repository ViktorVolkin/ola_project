import {beforeAll, describe, expect, it, vi} from "vitest";
import {spawnSync} from "node:child_process";
import {writeFileSync} from "node:fs";
import {studioConfig, type StudioField} from "./studio-config.fixture";
vi.mock("server-only", () => ({}));
import {parseHome} from "@/content/sanity/home";
import {parseAbout} from "@/content/sanity/about";
import {parseBalloons} from "@/content/sanity/balloons";
import {parseBouquets, type BouquetCopy} from "@/content/sanity/bouquets";
import {parseContact} from "@/content/sanity/contact";
import {parseWeddings} from "@/content/sanity/weddings";
import {contactShape} from "@/content/sanity/shapes";
import {syntheticPilotDocument} from "./sanity-attribute-pilot.fixture";
import {pilotGroups} from "@/content/sanity/pilot-arrays";

// Synthetic offline data only; the legacy parser arguments are not content sources.
const decoders = {
  home: parseHome, about: parseAbout, balloons: parseBalloons, weddings: parseWeddings,
  bouquets: (value: unknown, locale: Locale) => parseBouquets(value, locale, {} as BouquetCopy),
  contact: (value: unknown, locale: Locale) => parseContact(value, locale, contactShape()),
};
const locales = ["en", "ru", "sr"] as const;
type Locale = typeof locales[number];
type Doc = Record<string, unknown>;
type Entry = {name: string; document: Doc; valid: boolean; paths?: string[]; assetMissing?: boolean; badMime?: boolean};
type Result = {name: string; valid: boolean; complete: boolean; errors: {path: (string | number | {_key: string})[]; message: string}[]};
const evidence = "docs/qa/quality/current-project-audit-001/r1-authoring";
const image = {_type: "image", asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-jpg`}};
function fieldsValue(fields: StudioField[]): Doc {
  return Object.fromEntries(fields.map(field => [field.name, field.type === "image" ? structuredClone(image) : field.fields ? fieldsValue(field.fields) : "Synthetic editorial text"]));
}
function set(doc: Doc, path: string, value: unknown) {
  const keys = path.split("."), last = keys.pop()!;
  const parent = keys.reduce<Doc>((node, key) => {
    const selector = /^(\w+)\[_key=="([^"]+)"\]$/.exec(key);
    return selector ? (node[selector[1]] as Doc[]).find(item => item._key === selector[2])! : node[key] as Doc;
  }, doc);
  if (value === undefined) delete parent[last]; else parent[last] = value;
}
function paths(fields: StudioField[], prefix = ""): {text: string[]; image: string[]; section: string[]} {
  const result = {text: [] as string[], image: [] as string[], section: [] as string[]};
  for (const field of fields) {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    if (field.type === "image") result.image.push(path);
    else if (field.type === "array") {
      result.section.push(path);
      const member = field.of![0], spec = Object.values(pilotGroups).find(spec => spec.type === member.name)!;
      for (const key of spec.keys) {
        const nested = paths(member.fields!.filter(field => field.name !== "id"), `${path}[_key=="${key}"]`);
        for (const kind of ["text", "image", "section"] as const) result[kind].push(...nested[kind]);
      }
    }
    else if (field.fields?.some(child => child.name === "en")) result.text.push(path);
    else if (field.fields) {
      result.section.push(path);
      const nested = paths(field.fields, path);
      for (const kind of ["text", "image", "section"] as const) result[kind].push(...nested[kind]);
    }
  }
  return result;
}
const pages = Object.entries(decoders).map(([page, decode]) => {
  const fields = studioConfig.schema.types.find(type => type.name === `${page}Page`)!.fields!;
  const document: Doc = page === "bouquets" || page === "balloons" ? syntheticPilotDocument(`${page}Page`) : {_id: `${page}Page`, _type: `${page}Page`, ...fieldsValue(fields)};
  const slots = paths(fields);
  // Discover consumed slots through the actual strict decoders, not the new schema rules.
  const required = (path: string) => {
    const missing = structuredClone(document); set(missing, path, undefined);
    return locales.every(locale => decode(missing, locale) === null);
  };
  return {page, decode, document, slots, required};
});
const cases: Entry[] = [];
const matrix = pages.map(({page, document, slots, required}) => ({page,
  ...Object.fromEntries(Object.entries(slots).map(([kind, entries]) => [kind, entries.map(path => ({path, required: required(path)}))])), document,
}));
for (const {page, document, slots, required} of pages) {
  cases.push({name: `${page}:complete`, document, valid: true});
  cases.push({name: `${page}:missing:all-root-fields`, document: {_id: document._id, _type: document._type}, valid: false});
  // Retain the exact initial RED input (Home hero.title.en), plus each locale.
  for (const locale of locales) {
    const path = page === "home" ? `hero.title.${locale}` : `${slots.text.find(required)}.${locale}`;
    const missing = structuredClone(document); set(missing, path, undefined);
    cases.push({name: `${page}:text:${locale}:isolated-missing`, document: missing, valid: false, paths: [path]});
  }
  for (const path of [...slots.section, ...slots.text, ...slots.image]) {
    const missing = structuredClone(document); set(missing, path, undefined);
    cases.push({name: `${page}:missing:${path}`, document: missing, valid: !required(path), paths: required(path) ? [path] : []});
  }
  // All leaves in each locale are checked by exact native error path, avoiding
  // thousands of identical full-document validations without sampling fields.
  for (const locale of locales) {
    for (const [kind, value] of [["missing", undefined], ["whitespace", " \n\t"], ["length", "x".repeat(10001)], ["angle", "unsafe <text>"], ["type", 42]] as const) {
      const doc = structuredClone(document);
      const targets = slots.text.filter(required).map(path => `${path}.${locale}`);
      targets.forEach(path => set(doc, path, value));
      cases.push({name: `${page}:text:${locale}:${kind}`, document: doc, valid: false, paths: targets});
    }
    const boundary = structuredClone(document);
    slots.text.filter(required).forEach(path => set(boundary, `${path}.${locale}`, "x".repeat(10000)));
    cases.push({name: `${page}:text:${locale}:boundary`, document: boundary, valid: true});
  }
  const badImages: [string, unknown][] = [
    ["empty", {_type: "image"}], ["ref", {...image, asset: {_type: "reference", _ref: "image-invalid"}}],
    ["svg", {...image, asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-svg`}}],
    ["assetUrl", {...image, asset: {...image.asset, url: "https://untrusted.invalid/a.jpg"}}],
    ["rootRef", {...image, _ref: image.asset._ref}], ["rootId", {...image, _id: "ambiguous"}],
    ["cropNull", {...image, crop: null}], ["cropPartial", {...image, crop: {left: 0}}],
    ["cropOutside", {...image, crop: {left: -0.1, right: 0, top: 0, bottom: 0}}],
    ["cropEmpty", {...image, crop: {left: 0.5, right: 0.5, top: 0, bottom: 0}}],
    ["cropSubpixel", {...image, crop: {left: 0, right: 0.99999, top: 0, bottom: 0}}],
    ["hotspotNull", {...image, hotspot: null}], ["hotspotPartial", {...image, hotspot: {x: 0.5}}],
    ["hotspotZero", {...image, hotspot: {x: 0.5, y: 0.5, width: 0, height: 1}}],
    ["hotspotOutside", {...image, hotspot: {x: 1.1, y: 0.5, width: 1, height: 1}}],
  ];
  for (const [kind, value] of badImages) {
    const doc = structuredClone(document), targets = slots.image.filter(required);
    targets.forEach(path => set(doc, path, value));
    cases.push({name: `${page}:image:${kind}`, document: doc, valid: false, paths: targets});
  }
  for (const flag of ["assetMissing", "badMime"] as const)
    cases.push({name: `${page}:image:${flag}`, document, valid: false, paths: slots.image.filter(required), [flag]: true});
  const geometry = structuredClone(document);
  slots.image.filter(required).forEach(path => set(geometry, path, {...image,
    crop: {left: 0.1, right: 0.2, top: 0.1, bottom: 0.2},
    hotspot: {x: 0.4, y: 0.4, width: 0.2, height: 0.2}}));
  cases.push({name: `${page}:image:geometry`, document: geometry, valid: true});
}
// Preserve optional collections, empty/absent poster and product text behavior.
const text = {en: "Product <text>" + "x".repeat(10001), ru: "Товар", sr: "Proizvod"};
const product: Doc = {_id: "synthetic-product", _type: "product", title: text, description: text,
  slug: {_type: "slug", current: "synthetic"}, category: "bouquets", priceCents: 0, active: true,
  images: [{...image, _key: "cover", alt: {en: "Rose", ru: "Роза", sr: "Ruža"}}]};
for (const poster of [undefined, {_type: "image"}]) {
  const doc = structuredClone(product);
  (doc.images as unknown[]).push({_type: "video", _key: "video", asset: {_type: "reference", _ref: `file-${"b".repeat(40)}-mp4`}, description: {en: "Video", ru: "Видео", sr: "Video"}, ...(poster ? {poster} : {})});
  cases.push({name: `product:optional-poster:${poster ? "empty" : "absent"}`, document: doc, valid: true});
}
cases.push({name: "product:optional-collections", document: product, valid: true});
// Native schema compilation stays in Node (not Vitest's module mocks). Keeping
// this harness here makes the configured root test independent of ignored docs.
const nativeValidation = `
import config from './studio/sanity.config.js';
import {createSchema} from 'sanity';
import {validateDocument} from '@sanity/validation';
import {of} from 'rxjs';
import {readFileSync} from 'node:fs';
const schema = createSchema({name: config.name, types: config.schema.types});
const output = [];
for (const entry of JSON.parse(readFileSync(0, 'utf8'))) {
  const client = {
    withConfig() { return this; },
    async fetch(query, params) {
      const id = params?.id;
      if (id?.startsWith('image-')) return entry.assetMissing ? null : {_id: id, _type: 'sanity.imageAsset', mimeType: entry.badMime ? 'image/gif' : 'image/' + (id.endsWith('-jpg') ? 'jpeg' : id.split('-').at(-1)), extension: id.split('-').at(-1)};
      if (id?.startsWith('file-')) return {_id: id, _type: 'sanity.fileAsset', mimeType: 'video/mp4', extension: 'mp4'};
      if (query.startsWith('!defined(')) return true;
      throw Error('Unexpected offline query: ' + query);
    },
    getDataUrl() { return '/synthetic'; },
    async request() { throw Error('Network forbidden'); },
    observable: {fetch() { return of(null); }},
  };
  const result = await validateDocument({document: entry.document, schema, client, getDocumentExists: async () => true, validateReferenceTypes: false});
  const errors = result.markers.filter(marker => marker.level === 'error');
  output.push({name: entry.name, complete: result.complete, valid: result.complete && !errors.length, errors: errors.map(({path, message}) => ({path, message}))});
}
console.log(JSON.stringify(output));
`;
let results: Result[];
beforeAll(() => {
  const run = spawnSync(process.execPath, ["--input-type=module", "--eval", nativeValidation], {input: JSON.stringify(cases), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 240000});
  if (run.error || run.status !== 0) throw Error(`${run.error ?? run.status}: ${run.stderr}`);
  results = JSON.parse(run.stdout);
  if (process.env.OLA_AUTHORING_EVIDENCE === "1") {
    writeFileSync(`${evidence}/field-matrix.json`, JSON.stringify(matrix, null, 2));
    writeFileSync(`${evidence}/native-results.json`, JSON.stringify(results, null, 2));
    writeFileSync(`${evidence}/native-cases.json`, JSON.stringify(cases.map(({document: _document, ...entry}) => { void _document; return entry; }), null, 2));
  }
}, 250000);

describe("AUDIT-R1 native authoring/runtime regression", () => {
  it.each(pages)("complete synthetic $page is accepted in EN/RU/SR", ({decode, document}) => {
    for (const locale of locales) expect(decode(document, locale)).not.toBeNull();
  });
  it.each(pages)("every consumed $page text locale rejects isolated missing/whitespace/length/angles", ({decode, document, slots, required}) => {
    for (const path of slots.text.filter(required)) for (const locale of locales) {
      for (const value of [undefined, " \n\t", "x".repeat(10001), "unsafe <text>", 42]) {
        const doc = structuredClone(document); set(doc, `${path}.${locale}`, value);
        expect(decode(doc, locale), `${path}.${locale}`).toBeNull();
      }
    }
  });
  it.each(cases)("native SDK: $name", entry => {
    const result = results.find(item => item.name === entry.name)!;
    expect(result.complete).toBe(true);
    expect(result.valid, JSON.stringify(result.errors)).toBe(entry.valid);
    const sourcePath = (segments: Result["errors"][number]["path"]) => segments.reduce<string>((path, segment) => typeof segment === "object" ? `${path}[_key=="${segment._key}"]` : `${path}${path ? "." : ""}${segment}`, "");
    for (const path of entry.paths ?? []) expect(result.errors.some(error => sourcePath(error.path) === path), `${entry.name}: missing error at ${path}`).toBe(true);
    const page = pages.find(page => entry.name.startsWith(`${page.page}:`));
    if (page && !entry.assetMissing && !entry.badMime) for (const locale of locales) {
      const changedLocale = /:text:(en|ru|sr):/.exec(entry.name)?.[1];
      // Array payload readiness validates all required locales together; the
      // unchanged fields keep their requested-locale-only parser behavior.
      const movedLocale = page.page === "balloons" || page.page === "bouquets" ? entry.paths?.some(path => path.includes("[_key==")) : false;
      const shouldReject = !entry.valid && (!changedLocale || changedLocale === locale || movedLocale);
      expect(page.decode(entry.document, locale) === null, `${entry.name} / ${locale}`).toBe(shouldReject);
    }
  });
  it("keeps product visibility default TRUE", () => {
    const active = studioConfig.schema.types.find(type => type.name === "product")!.fields!.find(field => field.name === "active");
    expect(active).toMatchObject({initialValue: true});
  });
});
