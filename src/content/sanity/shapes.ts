import type { HomeCopy as HomePageContent } from "@/content/types/home";
import type { AboutContent as AboutPageContent } from "@/content/types/about";
import type { WeddingsContent } from "@/content/types/weddings";
import type { BalloonsContent } from "@/content/types/balloons";
import type {ContactContent} from "./contact";

// Technical field/slot shapes, NOT display defaults. Every empty leaf must be
// replaced by the requested CMS locale before a decoder can return a page.
const editorial = () => ({eyebrow: "", title: "", description: ""});
export function homeShape(): HomePageContent {
  return {
    hero: {...editorial(), handwritten: "", alt: ""},
    services: {flowers: {title: "", description: "", alt: ""}, balloons: {title: "", description: "", alt: ""}, weddings: {title: "", description: "", alt: ""}},
    mood: editorial(), moods: {romantic: {title: "", alt: ""}, bright: {title: "", alt: ""}, natural: {title: "", alt: ""}},
    custom: {...editorial(), alt: ""},
    extras: {title: "", description: "", balloons: "", card: "", chocolates: "", balloonAlt: "", cardAlt: "", chocolateAlt: ""},
    meet: {...editorial(), handwritten: "", alt: ""}, events: {...editorial(), alt: ""},
  };
}
export function aboutShape(): AboutPageContent {
  return {
    hero: {eyebrow: "", title: "", body: "", handwritten: "", alt: ""},
    story: {eyebrow: "", title: "", paragraphs: ["", ""], signature: "", imageAlt: "", botanicalAlt: ""},
    principles: ["seasonal_flower.svg", "selected_flowers.svg", "pencil.svg", "heart.svg"].map(icon => ({label: "", icon})),
    style: {eyebrow: "", title: "", body: "", imageAlts: ["", "", ""]},
    why: {eyebrow: "", title: "", body: "", imageOverlay: "", imageAlt: "", reasons: ["seasonal_flower.svg", "pencil.svg", "leaf.svg", "heart.svg"].map(icon => ({title: "", description: "", icon}))},
    cta: {eyebrow: "", title: "", body: "", imageOverlay: "", imageAlt: ""},
  };
}
export function weddingsShape(): WeddingsContent {
  return {
    hero: {title: "", lead: "", body: "", handwritten: "", imageAlt: ""},
    categories: (["weddings", "private", "corporate", "rentals"] as const).map(id => ({id, title: "", description: "", imageAlt: ""})),
    approach: {eyebrow: "", title: "", body: "", imageAlt: ""},
    process: {eyebrow: "", title: "", steps: Array.from({length: 4}, () => ({title: "", description: ""}))},
    inspiration: {eyebrow: "", title: "", items: (["ceremony", "dinner", "engagement", "gathering"] as const).map(id => ({id, caption: "", imageAlt: ""}))},
    cta: {eyebrow: "", title: "", body: "", handwritten: "", imageAlt: ""},
  };
}
export function balloonsShape(): BalloonsContent {
  return {
    pageTitle: "", hero: {title: "", titleTablet: "", titleDesktop: "", body: "", imageAlt: ""},
    categories: (["sets", "balloons", "gifts", "personalised"] as const).map(id => ({id, title: "", description: "", imageAlt: ""})),
    favourites: {eyebrow: "", title: "", items: (["blush", "birthday", "colourful", "neutral"] as const).map(id => ({id, title: "", imageAlt: ""}))},
    personalisation: {eyebrow: "", title: "", body: "", imageAlt: "", extras: (["chocolates", "teddy", "card", "personalisation"] as const).map(id => ({id, title: "", imageAlt: ""}))},
    cta: {title: "", body: "", imageAlt: ""},
  };
}
export const contactKeys = ["home", "page", "heroTitle", "heroBody", "heroAction", "heroScript", "geoEyebrow", "geoTitle", "geoBody", "row1Title", "row1Body", "row2Title", "row2Body", "row3Title", "row3Body", "panelEyebrow", "panelTitle", "panelBody", "panelAction", "topic1Title", "topic1Body", "topic2Title", "topic2Body", "topic3Title", "topic3Body", "processEyebrow", "processTitle", "step1Title", "step1Body", "step2Title", "step2Body", "step3Title", "step3Body", "step4Title", "step4Body", "caption", "faqEyebrow", "faqTitle", "q1", "a1", "q2", "a2", "q3", "a3", "q4", "a4", "q5", "a5", "q6", "a6", "q7", "a7"] as const;
export function contactShape(): ContactContent {
  // The exact flat contract is supplied below by Contact's explicit key list.
  return Object.fromEntries(contactKeys.map(key => [key, ""])) as ContactContent;
}
