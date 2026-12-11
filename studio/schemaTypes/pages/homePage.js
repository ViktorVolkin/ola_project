import { defineType } from "sanity";
import {s3Fields} from "../shared/s3Fields.js";
import { editorialLocalized as localized, editorialSection as section, editorialPhoto as photo, photo as optionalPhoto, editorial, card } from "../shared/fields.js";

const groups = [
  { name: "hero", title: "1 · Welcome / Первый экран", default: true },
  { name: "services", title: "2 · Services / Услуги" },
  { name: "mood", title: "3 · Flowers by mood / Настроение" },
  { name: "custom", title: "4 · Custom & extras / Заказ и дополнения" },
  { name: "meet", title: "5 · Meet OLA / О студии" },
  { name: "events", title: "6 · Weddings & events / События" },
  { name: "labels", title: "Buttons & accessibility / Кнопки и доступность" },
];

export const homeLegacyDefinition = {
  name: "homePage",
  title: "Home page / Главная / Početna",
  type: /** @type {const} */ ("document"),
  description:
    "Edit texts and photos through Home preview or section forms. Used text requires EN, RU and SR; used shared photos are required. No website defaults. The legacy mobile weddings photo is unused and optional.",
  groups,
  fields: [
    section("hero", "Hero", [...editorial(true), photo("photo", "Hero photo")]),
    section("services", "Services", [
      card("flowers", "Flowers"),
      card("balloons", "Balloons and gifts"),
      card("weddings", "Weddings and events"),
      optionalPhoto("weddingsMobile", "Weddings photo on mobile"),
    ]),
    section("mood", "Mood introduction", editorial(false, false)),
    section("moods", "Mood cards", [
      card("romantic", "Romantic", false),
      card("bright", "Bright", false),
      card("natural", "Natural", false),
    ]),
    section("custom", "Custom flowers", [...editorial(), photo("photo", "Photo")]),
    section("extras", "Extras", [
      localized("title", "Heading"),
      localized("description", "Description", true),
      ...["balloons", "card", "chocolates"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("title", "Label"),
          localized("alt", "Photo description (accessibility)"),
          photo("photo", "Photo"),
        ]),
      ),
    ]),
    section("meet", "Meet OLA", [...editorial(true), photo("photo", "Photo")]),
    section("events", "Events", [...editorial(), photo("photo", "Photo")]),
    section("labels", "Home page buttons and labels", [
      localized("shopBouquets", "Shop bouquets button"),
      localized("letOlaChoose", "Let OLA choose button"),
      localized("servicesLabel", "Services section accessibility label"),
      localized("viewAllBouquets", "View all bouquets link"),
      localized("viewBouquet", "View bouquet link"),
      localized("moodRailLabel", "Mood cards accessibility label"),
      localized("letOlaCreate", "Let OLA create button"),
      localized("aboutOla", "About OLA button"),
      localized("exploreEvents", "Explore events button"),
    ]),
  ].map((field) => ({
    ...field,
    group: field.name === "moods" ? "mood" : field.name === "extras" ? "custom" : field.name,
  })),
  preview: {
    prepare: () => ({
      title: "OLA · Home / Главная / Početna",
      subtitle: "EN · RU · SR — six sections, fourteen photos",
    }),
  },
};

export const homePage = defineType({...homeLegacyDefinition, fields: s3Fields("homePage", homeLegacyDefinition.fields)});
