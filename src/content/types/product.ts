import type { CmsImage } from "@/content/sanity/image";
import type { CollectionId } from "@/content/catalogCollections";

export type ProductCategory = "bouquets" | "balloons" | "gifts";

export type ProductMedia =
  | { type: "image"; image: CmsImage; alt: string }
  | { type: "video"; src: string; mimeType: "video/mp4" | "video/webm"; description: string; poster?: CmsImage };

export type CatalogProduct = {
  id: string;
  title: string;
  slug: string;
  category: ProductCategory;
  priceCents: number;
  image: CmsImage;
  imageAlt: string;
  description: string;
  images: ProductMedia[];
  editing?: {
    title?: string;
    description?: string;
    price?: string;
    image?: string;
    images: (string | undefined)[];
  };
};

export type CatalogFilters = {
  category?: ProductCategory;
  collection?: CollectionId;
  collections?: CollectionId[];
  minPrice?: number;
  maxPrice?: number;
};

export type CatalogPagination = {
  page: number;
  totalPages: number;
  showPagination: boolean;
};

export type CatalogResult = {
  preview: boolean;
  items: CatalogProduct[];
  total: number;
  pagination: CatalogPagination;
};
