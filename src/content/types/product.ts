import type { CmsImage } from "@/content/sanity/image";

export type ProductCategory = "bouquets" | "balloons" | "gifts";

export type CatalogProduct = {
  id: string;
  title: string;
  slug: string;
  category: ProductCategory;
  priceCents: number;
  image: CmsImage;
  imageAlt: string;
};

export type CatalogFilters = {
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
};

export type CatalogPagination = {
  page: number;
  totalPages: number;
  showPagination: boolean;
};

export type CatalogResult = {
  items: CatalogProduct[];
  total: number;
  pagination: CatalogPagination;
};
