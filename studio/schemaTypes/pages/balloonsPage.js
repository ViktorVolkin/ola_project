import { defineType } from "sanity";
import {pilotArray} from "../shared/pilotArrays.js";
import { editorialLocalized as localized, editorialSection as section, editorialPhoto as photo } from "../shared/fields.js";

export const balloonsPage = defineType({
  name: "balloonsPage",
  title: "Balloons & gifts / Шары и подарки / Baloni i pokloni",
  type: "document",
  description:
    "Existing editorial content only. All EN/RU/SR text and shared photos are required; no website defaults. Actions and destinations remain code-owned.",
  groups: ["hero", "categories", "favourites", "personalisation", "cta", "labels"].map(
    (name, index) => ({
      name,
      title: name[0].toUpperCase() + name.slice(1),
      ...(index === 0 ? { default: true } : {}),
    }),
  ),
  fields: [
    { ...localized("pageTitle", "Page title / breadcrumb"), group: "hero" },
    section("hero", "Hero", [
      localized("title", "Mobile heading", true),
      localized("titleTablet", "Tablet heading", true),
      localized("titleDesktop", "Desktop heading", true),
      localized("body", "Body", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section(
      "categories",
      "Categories",
      [pilotArray("categories")],
    ),
    section("favourites", "Favourites", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      pilotArray("favourites"),
    ]),
    section("personalisation", "Personalisation", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
      pilotArray("personalisation"),
    ]),
    section("cta", "Final invitation", [
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
    ]),
    section("labels", "Buttons and accessibility", [
      localized("home", "Home breadcrumb"),
      localized("exploreSets", "Explore sets button"),
      localized("categoriesLabel", "Categories accessibility label"),
      localized("enquire", "Enquiry label"),
      localized("askSets", "Ask about sets label"),
      localized("createGift", "Create gift button"),
    ]),
  ].map((field) => ({ ...field, group: field.name === "pageTitle" ? "hero" : field.name })),
  preview: {
    prepare: () => ({
      title: "OLA · Balloons & gifts",
      subtitle: "EN · RU · SR — five sections, fifteen shared photos",
    }),
  },
});
