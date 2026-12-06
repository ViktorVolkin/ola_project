import type { ProductCategory } from "@/content/types/product";
import {balloonsStorageView, bouquetsStorageView, pilotGroups} from "./sanity/pilot-arrays";

export const collectionCategories = {
  "bouquet-soft-romance": "bouquets",
  "bouquet-natural-airy": "bouquets",
  "bouquet-peachy-mood": "bouquets",
  "bouquet-wild-beauty": "bouquets",
  "bouquet-sunset": "bouquets",
  "bouquet-lavender-haze": "bouquets",
  "bouquet-garden-style": "bouquets",
  "bouquet-natural-beauty": "bouquets",
  "balloons-category-sets": "balloons",
  "balloons-category-balloons": "balloons",
  "balloons-category-gifts": "gifts",
  "balloons-category-personalised": "balloons",
  "balloons-favourite-blush": "balloons",
  "balloons-favourite-birthday": "balloons",
  "balloons-favourite-colourful": "balloons",
  "balloons-favourite-neutral": "balloons",
} as const satisfies Record<string, ProductCategory>;
export type CollectionId = keyof typeof collectionCategories;
/** Semantic VIEW paths, not storage paths. Use collectionEditorialTitle for
 * native array storage; do not split selector strings or change business IDs. */
export const collectionCardPaths: Record<CollectionId, string> = {
  "bouquet-soft-romance": "cardSoft", "bouquet-natural-airy": "cardNatural",
  "bouquet-peachy-mood": "cardPeachy", "bouquet-wild-beauty": "cardWild",
  "bouquet-sunset": "cardSunset", "bouquet-lavender-haze": "cardLavender",
  "bouquet-garden-style": "cardGarden", "bouquet-natural-beauty": "cardBeauty",
  "balloons-category-sets": "categories.sets.title", "balloons-category-balloons": "categories.balloons.title",
  "balloons-category-gifts": "categories.gifts.title", "balloons-category-personalised": "categories.personalised.title",
  "balloons-favourite-blush": "favourites.blush.title", "balloons-favourite-birthday": "favourites.birthday.title",
  "balloons-favourite-colourful": "favourites.colourful.title", "balloons-favourite-neutral": "favourites.neutral.title",
};
export function isCollectionId(value: unknown): value is CollectionId {
  return typeof value === "string" && Object.hasOwn(collectionCategories, value);
}

/** Bounded editorial title lookup through the same page storage adapters. */
export function collectionEditorialTitle(id: CollectionId, document: unknown): unknown {
  if (collectionCategories[id] === "bouquets") {
    const view = bouquetsStorageView(document);
    const index = (pilotGroups.cards.ids as readonly string[]).indexOf(id);
    return view && index >= 0 ? view.value[pilotGroups.cards.keys[index]] : undefined;
  }
  const view = balloonsStorageView(document);
  if (!view) return undefined;
  for (const group of ["categories", "favourites"] as const) {
    const spec = pilotGroups[group];
    const key = spec.keys.find(key => id === `balloons-${group === "categories" ? "category" : "favourite"}-${key}`);
    if (!key) continue;
    const section = view.value[group] as Record<string, {title?: unknown}>;
    return section[key]?.title;
  }
  return undefined;
}
