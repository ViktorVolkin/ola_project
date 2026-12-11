import {defineType, defineField} from "sanity";
import {localized, photo} from "./fields.js";

// Optional overrides: no requirement to populate all languages.
export const seoSettings = defineType({
  name: "seoSettings",
  title: "SEO settings",
  type: "object",
  fields: [
    {...localized("title", "SEO title"), description: "Optional. Leave blank to use the existing page/product title. Do not include the brand suffix."},
    {...localized("description", "SEO description", true), description: "Optional. Leave blank to use existing page/product copy."},
    {...photo("ogImage", "Social sharing image"), description: "Optional. Otherwise the main page/product photo is used. Recommended composition: 1200 × 630."},
  ],
});

export const seoField = (name = "seo", title = "SEO settings") => defineField({
  name, title, type: "seoSettings", options: {collapsible: true, collapsed: false},
});
