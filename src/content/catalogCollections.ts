import type { ProductCategory } from "@/content/types/product";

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
/** Paths of the editorial cards that link to each stable collection ID. */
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
