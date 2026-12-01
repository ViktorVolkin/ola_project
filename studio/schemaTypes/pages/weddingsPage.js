import { defineType } from "sanity";
import { localized, section, photo } from "../shared/fields.js";

export const weddingsPage = defineType({
  name: "weddingsPage",
  title: "Weddings & events / Свадьбы и события / Venčanja i događaji",
  type: "document",
  description:
    "Existing editorial content only. Optional independent EN/RU/SR fields and shared photos; missing fields retain same-language defaults. Actions and destinations remain code-owned.",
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
});
