import {describe, expect, it} from "vitest";
import type {Locale} from "next-intl";
import mapping from "../../scripts/content-diff/mapping.json";
import {at, completeDocument, cmsSchema, set, type Page} from "./cms-document.fixture";

type Decoded = {content: unknown; labels?: unknown; images: unknown};
export function strictParserContract(page: Page, parse: (value: unknown, locale: Locale) => Decoded | null, preview: (value: unknown, locale: Locale) => Decoded) {
  describe(`${page}: strict Sanity-only content contract`, () => {
    for (const locale of ["en", "ru", "sr"] as const) {
      it(`${locale}: consumes every mapped field from this locale and accepts complete draft`, () => {
        const doc = completeDocument(page), decoded = parse(doc, locale);
        expect(decoded).not.toBeNull();
        for (const [local, cms] of Object.entries(mapping[page])) {
          const value = local.startsWith("content.") ? at(decoded?.content, local.slice(8)) : ["contact", "bouquets"].includes(page) ? at(decoded?.content, local) : at(decoded?.labels, local);
          expect(value, cms).toBe(at(doc, `${cms}.${locale}`));
        }
        expect(preview({...doc, _id: `drafts.${page}Page`}, locale).content).toEqual(decoded?.content);
      });
      for (const cms of Object.values(mapping[page])) {
        if (page === "bouquets" && ["all", "soft", "bright", "natural", "statement", "pending"].includes(cms)) continue;
        it(`${locale}: missing, blank or unsafe ${cms} cannot use local, another locale or published copy`, () => {
          for (const bad of [undefined, "", " ", "<script>", "x".repeat(10001), 42]) {
            const doc = completeDocument(page);
            set(doc, `${cms}.${locale}`, bad);
            expect(parse(doc, locale), `${cms}.${locale}`).toBeNull();
            expect(() => preview({...doc, _id: `drafts.${page}Page`}, locale)).toThrow();
          }
        });
      }
    }
    it("rejects absent, array, wrong identity/type and draft identity on public path", () => {
      for (const value of [null, [], {}, {...completeDocument(page), _id: 'other'}, {...completeDocument(page), _type: 'other'}, {...completeDocument(page), _id: `drafts.${page}Page`}]) expect(parse(value, "en")).toBeNull();
      expect(() => preview(null, "en")).toThrow();
    });
    it("requires every used canonical image independently, including crop/hotspot validity", () => {
      const schema = cmsSchema.find(type => type.name === `${page}Page`);
      const paths: string[] = [];
      function visit(fields: NonNullable<typeof schema>["fields"], prefix = "") {
        for (const field of fields ?? []) {
          const path = prefix ? `${prefix}.${field.name}` : field.name;
          const unusedImage =
            (page === "bouquets" && (path === "seasonal" || /^selector[1-5]$/.test(path))) ||
            (page === "home" && path === "services.weddingsMobile");

          if (field.type === "image" && !unusedImage) {
            paths.push(path);
          }
          if (field.fields) visit(field.fields, path);
        }
      }
      visit(schema?.fields);
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) for (const bad of [undefined, {asset: {url: 'https://evil.test/a.jpg'}}, {asset: {_ref: 'invalid'}}, {asset: {_ref: `image-${'a'.repeat(40)}-1200x800-jpg`}, crop: {left: 1, right: 0, top: 0, bottom: 0}}]) {
        const doc = completeDocument(page); set(doc, path, bad);
        expect(parse(doc, 'en'), path).toBeNull();
        expect(() => preview({...doc, _id: `drafts.${page}Page`}, 'en'), path).toThrow();
      }
    });
  });
}
