import { defineConfig, defineField, defineType } from "sanity";
import { structureTool } from "sanity/structure";
import { presentationTool, defineLocations } from "sanity/presentation";

// Public configuration only. No read/deploy token belongs in a Studio variable.
const previewOrigin = process.env.SANITY_STUDIO_PREVIEW_ORIGIN;
const previewUrl = (() => {
  if (!previewOrigin) return null;
  try {
    const url = new URL(previewOrigin);
    return url.origin === previewOrigin &&
      (url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost"))
      ? previewOrigin
      : null;
  } catch {
    return null;
  }
})();
const groups = [
  { name: "hero", title: "1 · Welcome / Первый экран", default: true },
  { name: "services", title: "2 · Services / Услуги" },
  { name: "mood", title: "3 · Flowers by mood / Настроение" },
  { name: "custom", title: "4 · Custom & extras / Заказ и дополнения" },
  { name: "meet", title: "5 · Meet OLA / О студии" },
  { name: "events", title: "6 · Weddings & events / События" },
  { name: "labels", title: "Buttons & accessibility / Кнопки и доступность" },
];

const locales = [
  { name: "en", title: "English" },
  { name: "ru", title: "Russian" },
  { name: "sr", title: "Serbian" },
];
/** @param {string} name @param {string} title @param {boolean} [multiline] */

const localized = (name, title, multiline = false) =>
  defineField({
    name,
    title,
    type: "object",
    description: "Edit each language separately: EN, RU, SR.",
    fields: locales.map((locale) =>
      defineField({
        ...locale,
        type: multiline ? "text" : "string",
      }),
    ),
  });

/** @param {string} name @param {string} title @param {ReturnType<typeof defineField>[]} fields */
const section = (name, title, fields) =>
  defineField({
    name,
    title,
    type: "object",
    fields,
    options: {
      collapsible: true,
      collapsed: false,
    },
  });
/** @param {string} name @param {string} title */
const photo = (name, title) =>
  defineField({
    name,
    title,
    type: "image",
    options: {
      hotspot: true,
      accept: "image/jpeg,image/png,image/webp",
    },
  });
/** @param {boolean} [handwritten] @param {boolean} [alt] */
const editorial = (handwritten = false, alt = true) => [
  localized("eyebrow", "Small heading"),
  localized("title", "Heading", true),
  localized("description", "Description", true),
  ...(handwritten ? [localized("handwritten", "Handwritten caption", true)] : []),
  ...(alt ? [localized("alt", "Photo description (accessibility)")] : []),
];
/** @param {string} name @param {string} title @param {boolean} [description] */
const card = (name, title, description = true) =>
  section(name, title, [
    localized("title", "Title"),
    ...(description ? [localized("description", "Description", true)] : []),
    localized("alt", "Photo description (accessibility)"),
    photo("photo", "Photo"),
  ]);
const homePage = defineType({
  name: "homePage",
  title: "Home page / Главная / Početna",
  type: "document",
  description:
    "Edit texts and photos through Home preview or section forms. Fields are optional; missing values use the website defaults. Languages are independent, and photos are shared.",
  groups,
  fields: [
    section("hero", "Hero", [...editorial(true), photo("photo", "Hero photo")]),
    section("services", "Services", [
      card("flowers", "Flowers"),
      card("balloons", "Balloons and gifts"),
      card("weddings", "Weddings and events"),
      photo("weddingsMobile", "Weddings photo on mobile"),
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
});
const aboutPage = defineType({
  name: "aboutPage",
  title: "About OLA / О студии / O studiju",
  type: "document",
  description:
    "Existing About content only. Optional independent EN/RU/SR fields; shared photos. Missing fields retain same-language website defaults. Icons and botanical decoration are not editable photos.",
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
});
const weddingsPage = defineType({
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
const balloonsPage = defineType({
  name: "balloonsPage",
  title: "Balloons & gifts / Шары и подарки / Baloni i pokloni",
  type: "document",
  description:
    "Existing editorial content only. Optional independent EN/RU/SR fields and shared photos; missing fields retain same-language defaults. Actions and destinations remain code-owned.",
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
      ["sets", "balloons", "gifts", "personalised"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("title", "Title"),
          localized("description", "Description", true),
          localized("imageAlt", "Photo description"),
          photo("photo", "Photo"),
        ]),
      ),
    ),
    section("favourites", "Favourites", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      ...["blush", "birthday", "colourful", "neutral"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("title", "Title"),
          localized("imageAlt", "Photo description"),
          photo("photo", "Photo"),
        ]),
      ),
    ]),
    section("personalisation", "Personalisation", [
      localized("eyebrow", "Small heading"),
      localized("title", "Heading", true),
      localized("body", "Body", true),
      localized("imageAlt", "Photo description"),
      photo("photo", "Photo"),
      ...["chocolates", "teddy", "card", "personalisation"].map((name) =>
        section(name, name[0].toUpperCase() + name.slice(1), [
          localized("title", "Title"),
          localized("imageAlt", "Photo description"),
          photo("photo", "Photo"),
        ]),
      ),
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

const bouquetsPage = defineType({
  name: "bouquetsPage",
  title: "Bouquets / Букеты / Buketi",
  type: "document",
  description:
    "Listing content including hero. Optional EN/RU/SR text and shared photos; missing values retain same-language defaults. Links and card availability remain code-owned.",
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
      "cardSoft",
      "cardNatural",
      "cardPeachy",
      "cardWild",
      "cardSunset",
      "cardLavender",
      "cardGarden",
      "cardBeauty",
      "enquire",
      "pending",
      "customEyebrow",
      "customTitle",
      "customBody",
      "customAction",
      "seasonalEyebrow",
      "seasonalTitle",
      "seasonalBody",
      "spring",
      "summer",
      "autumn",
      "winter",
    ].map((name) => ({ ...localized(name, name), group: "listing" })),
    ...[
      "selector1",
      "selector2",
      "selector3",
      "selector4",
      "selector5",
      "card1",
      "card2",
      "card3",
      "card4",
      "card5",
      "card6",
      "card7",
      "card8",
      "custom",
    ].map((name) => ({ ...photo(name, name), group: "listing" })),
    ...[
      ["seasonal", "Seasonal fallback montage (optional)"],
      ["seasonalSpring", "Spring photo"],
      ["seasonalSummer", "Summer photo"],
      ["seasonalAutumn", "Autumn photo"],
      ["seasonalWinter", "Winter photo"],
    ].map(([name, title]) => ({ ...photo(name, title), group: "listing" })),
  ],
  preview: {
    prepare: () => ({ title: "OLA · Bouquets", subtitle: "EN · RU · SR — listing and hero" }),
  },
});

/** Contact uses flat localized text fields matching the frontend parser. */
const contactPage = defineType({
  name: "contactPage",
  title: "Contact / Контакты / Kontakt",
  type: "document",
  description: "EN/RU/SR text fields and six shared photos. Missing values use website defaults.",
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
});

export default defineConfig({
  name: "default",
  title: "OLA Home",
  projectId: "zhn2ddaj",
  dataset: "production",
  plugins: [
    ...(previewUrl
      ? [
          presentationTool({
            title: "Home preview / Редактировать на странице",
            allowOrigins: [previewUrl],
            previewUrl: {
              initial: `${previewUrl}/en`,
              previewMode: { enable: "/api/draft-mode/enable" },
            },
            resolve: {
              // SDK 6.24.0 dereferences a null main-document query result on selection.
              // Keep optional auto-selection disabled; overlay intents still target homePage.
              locations: {
                bouquetsPage: defineLocations({
                  locations: [
                    { title: "English · Bouquets", href: "/en/bouquets" },
                    { title: "Русский · Букеты", href: "/ru/bouquets" },
                    { title: "Srpski · Buketi", href: "/sr/bouquets" },
                  ],
                }),
                homePage: defineLocations({
                  locations: [
                    { title: "English · Home", href: "/en" },
                    { title: "Русский · Главная", href: "/ru" },
                    { title: "Srpski · Početna", href: "/sr" },
                  ],
                }),
                aboutPage: defineLocations({
                  locations: [
                    { title: "English · About", href: "/en/about" },
                    { title: "Русский · О студии", href: "/ru/about" },
                    { title: "Srpski · O studiju", href: "/sr/about" },
                  ],
                }),
                weddingsPage: defineLocations({
                  locations: [
                    { title: "English · Weddings & events", href: "/en/weddings-events" },
                    { title: "Русский · Свадьбы и события", href: "/ru/weddings-events" },
                    { title: "Srpski · Venčanja i događaji", href: "/sr/weddings-events" },
                  ],
                }),
                balloonsPage: defineLocations({
                  locations: [
                    { title: "English · Balloons & gifts", href: "/en/balloons" },
                    { title: "Русский · Шары и подарки", href: "/ru/balloons" },
                    { title: "Srpski · Baloni i pokloni", href: "/sr/balloons" },
                  ],
                }),
                contactPage: defineLocations({
                  locations: [
                    { title: "English · Contact", href: "/en/contact" },
                    { title: "Русский · Контакты", href: "/ru/contact" },
                    { title: "Srpski · Kontakt", href: "/sr/contact" },
                  ],
                }),
              },
            },
          }),
        ]
      : []),
    structureTool({
      title: previewUrl ? "Section forms / Поля" : "Home forms — preview URL not configured",
      structure: (S) =>
        S.list()
          .title("Home · EN / RU / SR")
          .items([
            S.listItem()
              .title("Bouquets · listing and hero")
              .child(S.document().schemaType("bouquetsPage").documentId("bouquetsPage")),
            S.listItem()
              .title("Home page · six sections + buttons")
              .child(S.document().schemaType("homePage").documentId("homePage")),
            S.listItem()
              .title("About OLA · six sections + buttons")
              .child(S.document().schemaType("aboutPage").documentId("aboutPage")),
            S.listItem()
              .title("Weddings & events · six sections + buttons")
              .child(S.document().schemaType("weddingsPage").documentId("weddingsPage")),
            S.listItem()
              .title("Balloons & gifts · five sections + buttons")
              .child(S.document().schemaType("balloonsPage").documentId("balloonsPage")),
            S.listItem()
              .title("Contact · enquiry + FAQ")
              .child(S.document().schemaType("contactPage").documentId("contactPage")),
          ]),
    }),
  ],
  schema: { types: [homePage, aboutPage, weddingsPage, balloonsPage, contactPage, bouquetsPage] },
  document: {
    singletons: [
      "homePage",
      "aboutPage",
      "weddingsPage",
      "balloonsPage",
      "contactPage",
      "bouquetsPage",
    ],
  },
});
