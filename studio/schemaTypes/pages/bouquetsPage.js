import { defineType } from "sanity";
import {pilotArray} from "../shared/pilotArrays.js";
import { editorialLocalized as localized, editorialPhoto as photo, localized as optionalLocalized, photo as optionalPhoto } from "../shared/fields.js";

export const bouquetsPage = defineType({
  name: "bouquetsPage",
  title: "Bouquets / Букеты / Buketi",
  type: "document",
  description:
    "Listing content including hero. Used EN/RU/SR text and shared photos are required; no website defaults. Legacy filter labels, pending label, selectors and seasonal montage are unused and optional. Links and card availability remain code-owned.",
  groups: [
    { name: "hero", title: "Hero" },
    { name: "listing", title: "Listing" },
  ],
  fields: [
    ...[
      ["breadcrumb", "Breadcrumb (Home / Bouquets)"],
      ["title", "Heading"],
      ["subtitle", "Subtitle"],
      ["body", "Description"],
      ["script", "Handwritten text"],
      ["explore", "Explore button"],
    ].map(([name, title]) => ({ ...localized(name, title, name === "body"), group: "hero" })),
    { ...photo("hero", "Hero photo"), group: "hero" },
    ...[
      "heading",
      "all",
      "soft",
      "bright",
      "natural",
      "statement",

      "enquire",
      "pending",
      "customEyebrow",
      "customTitle",
      "customBody",
      "customAction",
      "seasonalEyebrow",
      "seasonalTitle",
      "seasonalBody",

    ].map((name) => ({ ...(["all", "soft", "bright", "natural", "statement", "pending"].includes(name) ? optionalLocalized(name, name) : localized(name, name)), group: "listing" })),
    ...[
      "selector1",
      "selector2",
      "selector3",
      "selector4",
      "selector5",

      "custom",
    ].map((name) => ({ ...(name.startsWith("selector") ? optionalPhoto(name, name) : photo(name, name)), group: "listing" })),
    ...[
      ["seasonal", "Seasonal fallback montage (optional)"],

    ].map(([name, title]) => ({ ...(name === "seasonal" ? optionalPhoto(name, title) : photo(name, title)), group: "listing" })),
    {...pilotArray("cards"), group: "listing"},
    {...pilotArray("seasons"), group: "listing"},
  ],
  preview: {
    prepare: () => ({ title: "OLA · Bouquets", subtitle: "EN · RU · SR — listing and hero" }),
  },
});
