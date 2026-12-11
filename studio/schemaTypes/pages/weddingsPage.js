import { defineType } from "sanity";
import {s3Fields} from "../shared/s3Fields.js";
import { editorialLocalized as localized, editorialSection as section, editorialPhoto as photo } from "../shared/fields.js";

export const weddingsLegacyDefinition = {
  name: "weddingsPage",
  title: "Weddings & events / Свадьбы и события / Venčanja i događaji",
  type: /** @type {const} */ ("document"),
  description:
    "Existing editorial content only. All EN/RU/SR text and shared photos are required; no website defaults. Actions and destinations remain code-owned.",
  groups: ["hero", "categories", "approach", "process", "inspiration", "cta", "labels"].map(
    (name, index) => ({
      name,
      title: name[0].toUpperCase() + name.slice(1),
      ...(index === 0 ? { default: true } : {}),
    }),
  ),
  fields: [
    section("hero", "Hero", [
      localized("title", "Heading", true),
      localized("lead", "Lead", true),
      localized("body", "Body", true),
      localized("handwritten", "Handwritten caption", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section(
      "categories",
      "Event categories",
      ["weddings", "private", "corporate", "rentals"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("title", "Title"),
          localized("description", "Description", true),
          localized("imageAlt", "Photo description"),
          photo("photo", "Photo"),
        ]),
      ),
    ),
    section("approach", "Approach", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section("process", "Process", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      ...[1, 2, 3, 4].map((i) =>
        section(`step${i}`, `Step ${i}`, [
          localized("title", "Title"),
          localized("description", "Description", true),
        ]),
      ),
    ]),
    section("inspiration", "Inspiration", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      ...["ceremony", "dinner", "engagement", "gathering"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("caption", "Caption"),
          localized("imageAlt", "Photo description"),
          photo("photo", "Photo"),
        ]),
      ),
    ]),
    section("cta", "Final invitation", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("handwritten", "Handwritten caption", true),
      localized("imageAlt", "Photo description"),
    ]),
    section("labels", "Buttons and accessibility", [
      localized("home", "Home breadcrumb"),
      localized("planEvent", "Plan event button"),
      localized("ourProcess", "Our process link"),
      localized("discussEvent", "Discuss event button"),
      localized("contactWhatsapp", "WhatsApp button label (destination unchanged)"),
      localized("categoriesLabel", "Categories accessibility label"),
    ]),
  ].map((field) => ({ ...field, group: field.name })),
  preview: {
    prepare: () => ({
      title: "OLA · Weddings & events",
      subtitle: "EN · RU · SR — six sections, ten shared photos",
    }),
  },
};

export const weddingsPage = defineType({...weddingsLegacyDefinition, fields: s3Fields("weddingsPage", weddingsLegacyDefinition.fields)});
