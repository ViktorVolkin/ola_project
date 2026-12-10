import { defineType } from "sanity";
import {s3Fields} from "../shared/s3Fields.js";
import { editorialLocalized as localized, editorialSection as section, editorialPhoto as photo } from "../shared/fields.js";

export const contactLegacyDefinition = {
  name: "contactPage",
  title: "Contact / Контакты / Kontakt",
  type: /** @type {const} */ ("document"),
  description: "All EN/RU/SR text fields and six shared photos are required; no website defaults.",
  groups: [
    { name: "hero", title: "1 · Introduction", default: true },
    { name: "geography", title: "2 · Location & date" },
    { name: "topics", title: "3 · Enquiry topics" },
    { name: "process", title: "4 · Process" },
    { name: "faq", title: "5 · FAQ" },
  ],
  fields: [
    ...["home", "page", "heroTitle", "heroBody", "heroAction", "heroScript"].map((name) => ({
      ...localized(name, name),
      group: "hero",
    })),
    { ...section("hero", "Hero photo", [photo("photo", "Hero photo")]), group: "hero" },

    ...[
      "geoEyebrow",
      "geoTitle",
      "geoBody",
      "row1Title",
      "row1Body",
      "row2Title",
      "row2Body",
      "row3Title",
      "row3Body",
      "panelEyebrow",
      "panelTitle",
      "panelBody",
      "panelAction",
    ].map((name) => ({ ...localized(name, name), group: "geography" })),
    {
      ...section("geography", "Location photo", [photo("photo", "Location photo")]),
      group: "geography",
    },

    ...["topic1Title", "topic1Body", "topic2Title", "topic2Body", "topic3Title", "topic3Body"].map(
      (name) => ({ ...localized(name, name), group: "topics" }),
    ),
    ...[
      ["question", "Question photo"],
      ["custom", "Custom request photo"],
      ["events", "Events photo"],
    ].map(([name, title]) => ({
      ...section(name, title, [photo("photo", title)]),
      group: "topics",
    })),

    ...[
      "processEyebrow",
      "processTitle",
      "step1Title",
      "step1Body",
      "step2Title",
      "step2Body",
      "step3Title",
      "step3Body",
      "step4Title",
      "step4Body",
      "caption",
    ].map((name) => ({ ...localized(name, name), group: "process" })),
    {
      ...section("editorial", "Editorial photo", [photo("photo", "Editorial photo")]),
      group: "process",
    },

    ...[
      "faqEyebrow",
      "faqTitle",
      "q1",
      "a1",
      "q2",
      "a2",
      "q3",
      "a3",
      "q4",
      "a4",
      "q5",
      "a5",
      "q6",
      "a6",
      "q7",
      "a7",
    ].map((name) => ({ ...localized(name, name), group: "faq" })),
  ],
  preview: {
    prepare: () => ({
      title: "OLA · Contact / Контакты / Kontakt",
      subtitle: "EN · RU · SR — six shared photos",
    }),
  },
};

export const contactPage = defineType({...contactLegacyDefinition, fields: s3Fields("contactPage", contactLegacyDefinition.fields)});
