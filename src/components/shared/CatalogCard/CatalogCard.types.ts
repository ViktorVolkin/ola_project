import type { ReactNode } from "react";

export type CatalogCardProps = {
  title: string;
  image: string;
  imageAlt: string;
  imagePosition?: string;
  value: string;
  detailsLabel: string;
  detailsHref?: string;
  previewLabel?: string;
  editing?: {title?: string; image?: string; price?: string};
  action?: ReactNode;
  onPreview?: () => void;
};
