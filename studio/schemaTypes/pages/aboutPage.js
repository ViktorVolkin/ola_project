import { defineType } from "sanity";
import {s3Fields} from "../shared/s3Fields.js";
import { editorialLocalized as localized, editorialSection as section, editorialPhoto as photo } from "../shared/fields.js";

export const aboutLegacyDefinition = {
  name: "aboutPage",
  title: "About OLA / О студии / O studiju",
  type: /** @type {const} */ ("document"),
  description:
    "Existing About content only. All EN/RU/SR text and shared photos are required; no website defaults. Icons and botanical decoration are not editable photos.",
  groups: ["hero", "story", "principles", "style", "why", "cta", "labels"].map((name, index) => ({
    name,
    title: name[0].toUpperCase() + name.slice(1),
    ...(index === 0 ? { default: true } : {}),
  })),
  fields: [
    section("hero", "Hero", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("handwritten", "Handwritten caption", true),
      localized("alt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section("story", "Our story", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("paragraph1", "First paragraph", true),
      localized("paragraph2", "Second paragraph", true),
      localized("signature", "Signature", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section(
      "principles",
      "Principles",
      [1, 2, 3, 4].map((i) =>
        section(`item${i}`, `Principle ${i}`, [localized("label", "Label", true)]),
      ),
    ),
    section("style", "Our style", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      ...[1, 2, 3].flatMap((i) => [
        localized(`alt${i}`, `Photo ${i} description`),
        photo(`photo${i}`, `Photo ${i}`),
      ]),
    ]),
    section("why", "Why choose OLA", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageOverlay", "Handwritten caption", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
      ...[1, 2, 3, 4].map((i) =>
        section(`reason${i}`, `Reason ${i}`, [
          localized("title", "Title"),
          localized("description", "Description", true),
        ]),
      ),
    ]),
    section("cta", "Final invitation", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageOverlay", "Handwritten caption", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section("labels", "Buttons and accessibility", [
      localized("ourStory", "Our story button"),
      localized("exploreBouquets", "Explore bouquets button"),
      localized("messageUs", "WhatsApp button label (destination unchanged)"),
      localized("principlesLabel", "Principles accessibility label"),
    ]),
  ].map((field) => ({ ...field, group: field.name })),
  preview: {
    prepare: () => ({
      title: "OLA · About / О студии / O studiju",
      subtitle: "EN · RU · SR — six sections, seven photos",
    }),
  },
};

export const aboutPage = defineType({...aboutLegacyDefinition, fields: s3Fields("aboutPage", aboutLegacyDefinition.fields)});
