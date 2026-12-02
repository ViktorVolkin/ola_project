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
export function isCollectionId(value: unknown): value is CollectionId {
  return typeof value === "string" && Object.hasOwn(collectionCategories, value);
}
