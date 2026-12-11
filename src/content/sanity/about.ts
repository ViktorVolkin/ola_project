import {s3StorageView} from "./s3-arrays";
import type {PilotSourcePaths} from "./pilot-arrays";
import type { Locale } from "next-intl";
import { loadPage, type CmsPreview } from "./fetch";
import { ABOUT_QUERY } from "./queries";
import type { AboutContent as AboutPageContent } from "@/content/types/about";
import {aboutShape} from "./shapes";
import { imagePresentation, type CmsImage } from "./image";

type Obj = Record<string, unknown>;
const object = (value: unknown): Obj | null =>
  value !== null && typeof value === "object" ? (value as Obj) : null;
const at = (value: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, key) => object(node)?.[key], value);
const text = (value: unknown): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= 10000 && !/[<>]/.test(value);
/** Fixed object slots preserve the supplied editorial order; icons are not CMS content. */
export function aboutContentPath(path: string): string {
  return path
    .replace(/^story\.paragraphs\.(\d)$/, (_, i) => `story.paragraph${Number(i) + 1}`)
    .replace(/^principles\.(\d)\.label$/, (_, i) => `principles.item${Number(i) + 1}.label`)
    .replace(/^style\.imageAlts\.(\d)$/, (_, i) => `style.alt${Number(i) + 1}`)
    .replace(/^why\.reasons\.(\d)\./, (_, i) => `why.reason${Number(i) + 1}.`);
}
export const aboutImagePaths = {
  hero: "hero.photo",
  story: "story.photo",
  style0: "style.photo1",
  style1: "style.photo2",
  style2: "style.photo3",
  why: "why.photo",
  cta: "cta.photo",
} as const;
export const aboutLabelKeys = [
  "ourStory",
  "exploreBouquets",
  "messageUs",
  "principlesLabel",
] as const;
export type AboutImages = Partial<Record<keyof typeof aboutImagePaths, CmsImage>>;
export type CmsAbout = {
  content: AboutPageContent;
  images: AboutImages;
  labels: Partial<Record<(typeof aboutLabelKeys)[number], string>>;
  sourcePaths: PilotSourcePaths;
};
function parse(value: unknown, locale: Locale, published: CmsAbout | null, draft: boolean) {
  const view = s3StorageView(value, "aboutPage");
  if (!view) return null;
  const doc = object(view.value);
  if (
    !doc ||
    !["en", "ru", "sr"].includes(locale) ||
    doc._type !== "aboutPage" ||
    !(draft ? ["aboutPage", "drafts.aboutPage"].includes(String(doc._id)) : doc._id === "aboutPage")
  )
    return null;
  const content = aboutShape();
  const fallbackPaths: string[] = [];
  function walk(node: Obj, prefix = "") {
    for (const key of Object.keys(node)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (key === "icon" || key === "botanicalAlt") continue;
      if (typeof node[key] === "string") {
        const source = `${aboutContentPath(path)}.${locale}`;
        const candidate = at(doc, source);
        if (text(candidate)) node[key] = candidate;
        else fallbackPaths.push(source);
      } else if (object(node[key])) walk(node[key] as Obj, path);
    }
  }
  walk(content as unknown as Obj);
  const images: AboutImages = {};
  for (const [key, path] of Object.entries(aboutImagePaths)) {
    const image = imagePresentation(at(doc, path));
    if (image) images[key as keyof AboutImages] = image;
    else fallbackPaths.push(path);
  }
  const labels: CmsAbout["labels"] = {};
  for (const key of aboutLabelKeys) {
    const path = `labels.${key}.${locale}`,
      candidate = at(doc, path);
    if (text(candidate)) labels[key] = candidate;
    else fallbackPaths.push(path);
  }
  return fallbackPaths.length ? null : { content, images, labels, fallbackPaths, sourcePaths: view.sourcePaths };
}
export function parseAbout(value: unknown, locale: Locale): CmsAbout | null {
  const result = parse(value, locale, null, false);
  return result ? { content: result.content, images: result.images, labels: result.labels, sourcePaths: result.sourcePaths } : null;
}
export function parsePreviewAbout(value: unknown, locale: Locale, published: CmsAbout | null) {
  const result = parse(value, locale, published, true);
  if (!result) throw Error("Invalid About preview document");
  return result;
}
export type AboutPreview = CmsPreview;
export function resolveAboutContent(locale: Locale) {
  return loadPage(ABOUT_QUERY, (value, draft) => draft ? parsePreviewAbout(value, locale, null) : parseAbout(value, locale));
}
