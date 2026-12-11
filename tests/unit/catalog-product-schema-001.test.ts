/* eslint-disable @typescript-eslint/no-explicit-any -- Sanity schema definitions and the isolated StructureBuilder test double are runtime DSLs. */
import { describe, expect, it } from "vitest";
import { studioConfig } from "./studio-config.fixture";
import {collectionCategories} from "@/content/catalogCollections";

type Validator = (value: unknown) => unknown;
function validations(field: { validation?: (rule: any) => unknown }): {
  required: boolean;
  limits: Array<[string, number]>;
  custom: Validator[];
} {
  const result = {
    required: false,
    limits: [] as Array<[string, number]>,
    custom: [] as Validator[],
  };
  const rule: any = {
    required() {
      result.required = true;
      return this;
    },
    unique() { result.limits.push(["unique", 1]); return this; },
    integer() {
      result.limits.push(["integer", 1]);
      return this;
    },
    min(value: number) {
      result.limits.push(["min", value]);
      return this;
    },
    max(value: number) {
      result.limits.push(["max", value]);
      return this;
    },
    warning() { return this; },
    custom(fn: Validator) {
      result.custom.push(fn);
      return this;
    },
  };
  field.validation?.(rule);
  return result;
}
const field = (fields: any[], name: string) => {
  const found = fields.find((candidate) => candidate.name === name);
  if (!found) throw new Error(`Missing schema field ${name}`);
  return found;
};
const locales = { en: "English text", ru: "Русский текст", sr: "Srpski tekst" };

describe("catalog product Studio schema", () => {
  const product = studioConfig.schema.types.find((type) => type.name === "product") as any;
  it("registers one repeatable product document without changing the six page singletons", () => {
    expect(product).toBeDefined();
    expect(product.type).toBe("document");
    expect(studioConfig.schema.types.filter((type) => type.name === "product")).toHaveLength(1);
    expect(studioConfig.document.singletons).toEqual([
      "homePage",
      "aboutPage",
      "weddingsPage",
      "balloonsPage",
      "contactPage",
      "bouquetsPage",
    ]);
    const structure = studioConfig.plugins.find((plugin) => typeof plugin.structure === "function");
    expect(structure).toBeDefined();
    const entries: Array<{ title?: string; type?: string; singleton?: boolean }> = [];
    const S: any = {
      list: () => ({ title: () => ({ items: (items: unknown[]) => ({ items }) }) }),
      listItem: () => {
        const entry: { title?: string; type?: string; singleton?: boolean } = { singleton: true };
        entries.push(entry);
        return {
          title: (title: string) => {
            entry.title = title;
            return { child: () => entry };
          },
        };
      },
      document: () => ({ schemaType: (type: string) => ({ documentId: () => ({ type }) }) }),
      documentTypeListItem: (type: string) => {
        const entry: { title?: string; type?: string; singleton?: boolean } = {
          type,
          singleton: false,
        };
        entries.push(entry);
        return {
          title: (title: string) => {
            entry.title = title;
            return entry;
          },
        };
      },
    };
    (structure!.structure as (s: unknown) => any)(S);
    expect(
      entries.filter(
        (entry) => entry.type === "product" && entry.title === "Products" && !entry.singleton,
      ),
    ).toHaveLength(1);
    expect(entries.filter((entry) => entry.singleton)).toHaveLength(6);
  });

  it("preserves owner fields and validates all three nonblank title and description locales", () => {
    const fields = product.fields;
    expect(fields.map((entry: any) => entry.name)).toEqual([
      "title",
      "slug",
      "category",
      "collections",
      "priceCents",
      "images",
      "active",
      "description",
      "seo",
    ]);
    expect(field(fields, "slug").options.source).toBe("title.en");
    expect(field(fields, "category").options.list.map((item: any) => item.value)).toEqual([
      "bouquets",
      "balloons",
      "gifts",
    ]);
    // New products default visible only after a separate publication action.
    expect(field(fields, "active").initialValue).toBe(true);
    const collections = field(fields, "collections");
    expect(collections.of[0].options.list.map((item: {value: string}) => item.value).sort()).toEqual(Object.keys(collectionCategories).sort());
    expect(validations(collections).required).toBe(false);
    expect(validations(collections).limits).toContainEqual(["unique", 1]);
    expect(validations(collections).custom[0](undefined)).toBe(true);
    expect(validations(collections).custom[0](["bouquet-soft-romance", "bouquet-sunset"])).toBe(true);
    expect(validations(collections).custom[0](["unknown"])).toEqual(expect.any(String));
    for (const name of ["title", "description"]) {
      const localized = field(fields, name);
      const localesFound = localized.fields.map((item: any) => item.name);
      expect(localesFound).toEqual(["en", "ru", "sr"]);
      expect(validations(localized).custom[0](locales)).toBe(true);
      for (const locale of localesFound) {
        expect(validations(localized).custom[0]({ ...locales, [locale]: " \t " })).toEqual(
          expect.any(String),
        );
        expect(validations(field(localized.fields, locale)).custom[0]("  ")).toEqual(
          expect.any(String),
        );
      }
    }
  });

  it("keeps euro-cent integer/minimum semantics and accepts zero, rejecting negative, fractional and nonfinite values", () => {
    const priceRule = validations(field(product.fields, "priceCents"));
    expect(priceRule.required).toBe(true);
    expect(priceRule.limits).toContainEqual(["integer", 1]);
    expect(priceRule.limits).toContainEqual(["min", 0]);
    expect(priceRule.custom[0](0)).toBe(true);
    for (const value of [1.5, Infinity, NaN, "100"])
      expect(priceRule.custom[0](value)).toEqual(expect.any(String));
    expect(priceRule.custom[0](-1)).toBe(true); // Sanity's native min(0) rejects this value.
  });

  it("requires 1–10 real image assets, preserves hotspot and requires nonblank localized alt text", () => {
    const gallery = field(product.fields, "images");
    expect(validations(gallery).required).toBe(true);
    expect(validations(gallery).limits).toEqual([
      ["min", 1],
      ["max", 10],
    ]);
    const image = gallery.of[0];
    expect(image.options.hotspot).toBe(true);
    expect(
      validations(image).custom[0]({
        _type: "image",
        asset: { _type: "reference", _ref: "image-id" },
      }),
    ).toBe(true);
    expect(validations(image).custom[0]({ _type: "image" })).toEqual(expect.any(String));
    const alt = field(image.fields, "alt");
    expect(alt.fields.map((entry: any) => entry.name)).toEqual(["en", "ru", "sr"]);
    expect(validations(alt).custom[0](locales)).toBe(true);
    for (const locale of ["en", "ru", "sr"]) {
      expect(validations(alt).custom[0]({ ...locales, [locale]: "  " })).toEqual(
        expect.any(String),
      );
      expect(validations(field(alt.fields, locale)).custom[0](" \n ")).toEqual(expect.any(String));
    }
  });

  it("uses the first gallery image and retains category in the document preview", () => {
    expect(product.preview.select).toEqual({
      title: "title.en",
      subtitle: "category",
      media: "images.0",
    });
  });
});
