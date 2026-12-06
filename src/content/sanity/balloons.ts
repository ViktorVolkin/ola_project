import type { Locale } from "next-intl";
import { loadPage, type CmsPreview } from "./fetch";
import { BALLOONS_QUERY } from "./queries";
import type { BalloonsContent } from "@/content/types/balloons";
import {balloonsShape} from "./shapes";
import { imagePresentation, type CmsImage } from "./image";
import {balloonsStorageView, type PilotSourcePaths} from "./pilot-arrays";

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const at = (value: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, key) => (record(node) ? node[key] : undefined), value);
const validText = (value: unknown): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= 10000 && !/[<>]/.test(value);

export const balloonsImagePaths = {
  hero: "hero.photo",
  sets: "categories.sets.photo",
  balloons: "categories.balloons.photo",
  gifts: "categories.gifts.photo",
  personalised: "categories.personalised.photo",
  blush: "favourites.blush.photo",
  birthday: "favourites.birthday.photo",
  colourful: "favourites.colourful.photo",
  neutral: "favourites.neutral.photo",
  scene: "personalisation.photo",
  chocolates: "personalisation.chocolates.photo",
  teddy: "personalisation.teddy.photo",
  card: "personalisation.card.photo",
  personalisation: "personalisation.personalisation.photo",
  cta: "cta.photo",
} as const;
export const balloonsLabelKeys = [
  "home",
  "exploreSets",
  "categoriesLabel",
  "enquire",
  "askSets",
  "createGift",
] as const;
export type BalloonsImages = Partial<Record<keyof typeof balloonsImagePaths, CmsImage>>;
export type CmsBalloons = {
  content: BalloonsContent;
  images: BalloonsImages;
  labels: Partial<Record<(typeof balloonsLabelKeys)[number], string>>;
  sourcePaths: PilotSourcePaths;
};

function parse(value: unknown, locale: Locale, published: CmsBalloons | null, draft: boolean) {
  if (
    !record(value) ||
    !["en", "ru", "sr"].includes(locale) ||
    value._type !== "balloonsPage" ||
    (draft
      ? value._id !== "balloonsPage" && value._id !== "drafts.balloonsPage"
      : value._id !== "balloonsPage")
  )
    return null;
  const view = balloonsStorageView(value);
  if (!view) return null;
  value = view.value;
  const fallback = balloonsShape();
  const fallbackPaths: string[] = [];
  function text(path: string, existing: string): string {
    const source = `${path}.${locale}`,
      candidate = at(value, source);
    if (validText(candidate)) return candidate;
    fallbackPaths.push(source);
    return existing;
  }
  const content: BalloonsContent = {
    pageTitle: text("pageTitle", fallback.pageTitle),
    hero: {
      title: text("hero.title", fallback.hero.title),
      titleTablet: text("hero.titleTablet", fallback.hero.titleTablet),
      titleDesktop: text("hero.titleDesktop", fallback.hero.titleDesktop),
      body: text("hero.body", fallback.hero.body),
      imageAlt: text("hero.imageAlt", fallback.hero.imageAlt),
    },
    categories: fallback.categories.map((item) => ({
      ...item,
      title: text(`categories.${item.id}.title`, item.title),
      description: text(`categories.${item.id}.description`, item.description),
      imageAlt: text(`categories.${item.id}.imageAlt`, item.imageAlt),
    })),
    favourites: {
      eyebrow: text("favourites.eyebrow", fallback.favourites.eyebrow),
      title: text("favourites.title", fallback.favourites.title),
      items: fallback.favourites.items.map((item) => ({
        ...item,
        title: text(`favourites.${item.id}.title`, item.title),
        imageAlt: text(`favourites.${item.id}.imageAlt`, item.imageAlt),
      })),
    },
    personalisation: {
      eyebrow: text("personalisation.eyebrow", fallback.personalisation.eyebrow),
      title: text("personalisation.title", fallback.personalisation.title),
      body: text("personalisation.body", fallback.personalisation.body),
      imageAlt: text("personalisation.imageAlt", fallback.personalisation.imageAlt),
      extras: fallback.personalisation.extras.map((item) => ({
        ...item,
        title: text(`personalisation.${item.id}.title`, item.title),
        imageAlt: text(`personalisation.${item.id}.imageAlt`, item.imageAlt),
      })),
    },
    cta: {
      title: text("cta.title", fallback.cta.title),
      body: text("cta.body", fallback.cta.body),
      imageAlt: text("cta.imageAlt", fallback.cta.imageAlt),
    },
  };
  const images: BalloonsImages = {};
  for (const [key, path] of Object.entries(balloonsImagePaths)) {
    const image = imagePresentation(at(value, path));
    if (image) Object.assign(images, { [key]: image });
    else fallbackPaths.push(path);
  }
  const labels: CmsBalloons["labels"] = {};
  for (const key of balloonsLabelKeys) {
    const path = `labels.${key}.${locale}`,
      candidate = at(value, path);
    if (validText(candidate)) labels[key] = candidate;
    else fallbackPaths.push(path);
  }
  return fallbackPaths.length ? null : { content, images, labels, fallbackPaths, sourcePaths: view.sourcePaths };
}
export function parseBalloons(value: unknown, locale: Locale): CmsBalloons | null {
  const result = parse(value, locale, null, false);
  return result ? { content: result.content, images: result.images, labels: result.labels, sourcePaths: result.sourcePaths } : null;
}
export function parsePreviewBalloons(
  value: unknown,
  locale: Locale,
  published: CmsBalloons | null,
) {
  const result = parse(value, locale, published, true);
  if (!result) throw Error("Invalid Balloons preview document");
  return result;
}
export type BalloonsPreview = CmsPreview;
export function resolveBalloonsContent(locale: Locale) {
  return loadPage(BALLOONS_QUERY, (value, draft) => draft ? parsePreviewBalloons(value, locale, null) : parseBalloons(value, locale));
}
