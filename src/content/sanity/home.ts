import {s3StorageView} from "./s3-arrays";
import type {PilotSourcePaths} from "./pilot-arrays";
import type {Locale} from "next-intl";
import type { HomeCopy as HomePageContent } from "@/content/types/home";
import {homeShape} from "./shapes";
import { loadPage } from "./fetch";
import {HOME_QUERY} from "./queries";
import {imagePresentation, type CmsImage} from "./image";
// Legacy import compatibility; other pages import the shared image module directly.
export {imageUrl, imagePresentation, type CmsImage} from "./image";

type Obj = Record<string, unknown>;
const object = (value: unknown): Obj | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Obj : null;
const at = (value: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, key) => object(node)?.[key], value);
const validText = (value: unknown): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= 10000 && !/[<>]/.test(value);

export const imagePaths = {
  hero: ["hero", "photo"], flowers: ["services", "flowers", "photo"],
  balloons: ["services", "balloons", "photo"], weddings: ["services", "weddings", "photo"],
  romantic: ["moods", "romantic", "photo"],
  bright: ["moods", "bright", "photo"], natural: ["moods", "natural", "photo"],
  custom: ["custom", "photo"], extraBalloons: ["extras", "balloons", "photo"],
  card: ["extras", "card", "photo"], chocolates: ["extras", "chocolates", "photo"],
  meet: ["meet", "photo"], events: ["events", "photo"],
} as const;
const labelKeys = ["shopBouquets", "letOlaChoose", "servicesLabel", "viewAllBouquets", "viewBouquet", "moodRailLabel", "letOlaCreate", "aboutOla", "exploreEvents"] as const;
export type CmsImages = Partial<Record<keyof typeof imagePaths, CmsImage>>;
export type CmsLabels = Partial<Record<(typeof labelKeys)[number], string>>;
export type CmsHome = {content: HomePageContent; images: CmsImages; labels: CmsLabels; sourcePaths: PilotSourcePaths};
const extrasPaths: Record<string, string> = {
  balloons: "balloons.title", card: "card.title", chocolates: "chocolates.title",
  balloonAlt: "balloons.alt", cardAlt: "card.alt", chocolateAlt: "chocolates.alt",
};
export function homeContentPath(path: string): string {
  const [section, field] = path.split(".");
  return section === "extras" && extrasPaths[field] ? `extras.${extrasPaths[field]}` : path;
}

/** One decoder and path map for published and draft documents. */
function parse(value: unknown, locale: Locale, published: CmsHome | null, draft: boolean) {
  const view = s3StorageView(value, "homePage");
  if (!view) return null;
  const doc = object(view.value);
  if (!doc || !["en", "ru", "sr"].includes(locale) || doc._type !== "homePage" ||
    (draft ? !["homePage", "drafts.homePage"].includes(String(doc._id)) : doc._id !== "homePage")) return null;
  const content = homeShape();
  const fallbackPaths: string[] = [];
  function walk(node: Obj, prefix = "") {
    for (const key of Object.keys(node)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof node[key] === "string") {
        const source = `${homeContentPath(path)}.${locale}`;
        const candidate = at(doc, source);
        if (validText(candidate)) node[key] = candidate;
        else fallbackPaths.push(source);
      } else {
        const child = object(node[key]);
        if (child) walk(child, path);
      }
    }
  }
  walk(content);
  const images: CmsImages = {};
  for (const [key, path] of Object.entries(imagePaths)) {
    const image = imagePresentation(at(doc, path.join(".")));
    if (image) images[key as keyof CmsImages] = image;
    else fallbackPaths.push(path.join("."));
  }
  const labels: CmsLabels = {};
  for (const key of labelKeys) {
    const source = `labels.${key}.${locale}`, candidate = at(doc, source);
    if (validText(candidate)) labels[key] = candidate;
    else fallbackPaths.push(source);
  }
  return fallbackPaths.length ? null : {content, images, labels, fallbackPaths, sourcePaths: view.sourcePaths};
}
export function parseHome(value: unknown, locale: Locale): CmsHome | null {
  const result = parse(value, locale, null, false);
  return result && {content: result.content, images: result.images, labels: result.labels, sourcePaths: result.sourcePaths};
}
export function parsePreviewHome(value: unknown, locale: Locale, published: CmsHome | null) {
  const result = parse(value, locale, published, true);
  if (!result) throw Error("Invalid Home preview document");
  return result;
}
export function resolveHomeContent(locale: Locale) {
  return loadPage(HOME_QUERY, (value, draft) => draft ? parsePreviewHome(value, locale, null) : parseHome(value, locale));
}
