import {studioConfig} from "./studio-config.fixture";
import {createRequire} from "node:module";
import {describe, expect, expectTypeOf, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {client} from "@/content/sanity/client";
import {fetchPublished, fetchDraft} from "@/content/sanity/fetch";
import * as queries from "@/content/sanity/queries";
import type * as results from "@/content/sanity/query-results";
import {parseHome} from "@/content/sanity/home";
import {parseAbout} from "@/content/sanity/about";
import {parseWeddings} from "@/content/sanity/weddings";
import {parseBalloons} from "@/content/sanity/balloons";
import {parseBouquets} from "@/content/sanity/bouquets";
import {parseContact} from "@/content/sanity/contact";
import bouquetCopy from "@/i18n/messages/bouquets/en.json";
import contactCopy from "@/i18n/messages/contact/en.json";
import mapping from "../../scripts/content-diff/mapping.json";
import {syntheticPilotDocument, legacyPilotDocument} from "./sanity-attribute-pilot.fixture";

// Existing installed GROQ engine is a local test oracle, never a network mock
// claimed as live CMS evidence. No TypeGen/CLI or environment-file loading.
const {parse, evaluate} = createRequire(import.meta.url)("groq-js");
type Field = {name: string; type: string; fields?: Field[]};
const schema = studioConfig.schema.types;
const queryFor = {home: queries.HOME_QUERY, about: queries.ABOUT_QUERY, weddings: queries.WEDDINGS_QUERY, balloons: queries.BALLOONS_QUERY, bouquets: queries.BOUQUETS_QUERY, contact: queries.CONTACT_QUERY};
const image = {asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-jpg`}, crop: {top: 0.1, bottom: 0.2, left: 0.1, right: 0.2}, hotspot: {x: 0.4, y: 0.4, width: 0.2, height: 0.2}};
function fieldsValue(fields: Field[], page: string, prefix = ""): Record<string, unknown> {
  return Object.fromEntries(fields.map(field => {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    return [field.name, field.type === "image" ? image : field.fields ? fieldsValue(field.fields, page, path) : `CMS ${page} ${path}`];
  }));
}
function at(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => node !== null && typeof node === "object" ? Reflect.get(node, key) : undefined, value);
}
const decoders = {home: parseHome, about: parseAbout, weddings: parseWeddings, balloons: parseBalloons,
  bouquets: (value: unknown, locale: "en" | "ru" | "sr") => parseBouquets(value, locale, bouquetCopy),
  contact: (value: unknown, locale: "en" | "ru" | "sr") => parseContact(value, locale, contactCopy)};

describe("six result-typed GROQ projections", () => {
  it("infers concrete SDK, published and draft results without result casts", () => {
    // These functions are not executed: project tsc verifies all 18 contracts.
    const contracts = () => {
      expectTypeOf(client.fetch(queries.HOME_QUERY)).toEqualTypeOf<Promise<results.HomeQueryResult>>();
      expectTypeOf(client.fetch(queries.ABOUT_QUERY)).toEqualTypeOf<Promise<results.AboutQueryResult>>();
      expectTypeOf(client.fetch(queries.WEDDINGS_QUERY)).toEqualTypeOf<Promise<results.WeddingsQueryResult>>();
      expectTypeOf(client.fetch(queries.BALLOONS_QUERY)).toEqualTypeOf<Promise<results.BalloonsQueryResult>>();
      expectTypeOf(client.fetch(queries.BOUQUETS_QUERY)).toEqualTypeOf<Promise<results.BouquetsQueryResult>>();
      expectTypeOf(client.fetch(queries.CONTACT_QUERY)).toEqualTypeOf<Promise<results.ContactQueryResult>>();
      expectTypeOf(fetchPublished(queries.HOME_QUERY)).toEqualTypeOf<Promise<results.HomeQueryResult>>();
      expectTypeOf(fetchPublished(queries.ABOUT_QUERY)).toEqualTypeOf<Promise<results.AboutQueryResult>>();
      expectTypeOf(fetchPublished(queries.WEDDINGS_QUERY)).toEqualTypeOf<Promise<results.WeddingsQueryResult>>();
      expectTypeOf(fetchPublished(queries.BALLOONS_QUERY)).toEqualTypeOf<Promise<results.BalloonsQueryResult>>();
      expectTypeOf(fetchPublished(queries.BOUQUETS_QUERY)).toEqualTypeOf<Promise<results.BouquetsQueryResult>>();
      expectTypeOf(fetchPublished(queries.CONTACT_QUERY)).toEqualTypeOf<Promise<results.ContactQueryResult>>();
      type Draft<T> = Promise<{value: T; error: null} | {value: null; error: "configuration" | "unavailable"}>;
      expectTypeOf(fetchDraft(queries.HOME_QUERY)).toEqualTypeOf<Draft<results.HomeQueryResult>>();
      expectTypeOf(fetchDraft(queries.ABOUT_QUERY)).toEqualTypeOf<Draft<results.AboutQueryResult>>();
      expectTypeOf(fetchDraft(queries.WEDDINGS_QUERY)).toEqualTypeOf<Draft<results.WeddingsQueryResult>>();
      expectTypeOf(fetchDraft(queries.BALLOONS_QUERY)).toEqualTypeOf<Draft<results.BalloonsQueryResult>>();
      expectTypeOf(fetchDraft(queries.BOUQUETS_QUERY)).toEqualTypeOf<Draft<results.BouquetsQueryResult>>();
      expectTypeOf(fetchDraft(queries.CONTACT_QUERY)).toEqualTypeOf<Draft<results.ContactQueryResult>>();
    };
    expect(contracts).toBeTypeOf("function");
  });
  it.each(Object.keys(queryFor) as (keyof typeof queryFor)[])("retains every schema field, mapped locale and image geometry: %s", async page => {
    const type = schema.find(field => field.name === `${page}Page`);
    if (!type?.fields) throw Error("Missing page schema");
    const document = page === "bouquets" || page === "balloons" ? syntheticPilotDocument(`${page}Page`) : {_id: `${page}Page`, _type: `${page}Page`, ...fieldsValue(type.fields, page)};
    delete (document as Record<string, unknown>)._rev;
    const semanticView = page === "bouquets" || page === "balloons" ? legacyPilotDocument(document) : document;
    const tree = parse(queryFor[page]);
    const projected = await (await evaluate(tree, {dataset: [document]})).get();
    // Named projection must retain the full nested data, not only title samples.
    expect(projected).toEqual(document);
    expect(await (await evaluate(tree, {dataset: []})).get()).toBeNull();
    const pageMapping = mapping[page];
    for (const locale of ["en", "ru", "sr"] as const) {
      const decoded = decoders[page](projected, locale);
      expect(decoded).not.toBeNull();
      for (const [localPath, cmsPath] of Object.entries(pageMapping)) {
        const actual = localPath.startsWith("content.") ? at(decoded?.content, localPath.slice(8)) :
          ["bouquets", "contact"].includes(page) ? at(decoded?.content, localPath) : at(decoded, `labels.${localPath}`);
        expect(actual, `${page}.${cmsPath}.${locale}`).toBe(at(semanticView, `${cmsPath}.${locale}`));
      }
    }
  });
  it("pins the existing mapping contract to 846 localized destinations", () => {
    expect(Object.values(mapping).reduce((sum, fields) => sum + Object.keys(fields).length * 3, 0)).toBe(846);
  });
});
