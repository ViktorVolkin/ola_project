import type { ReactNode } from "react";

export type CatalogCardProps = {
  title: string;
  image: string;
  imageAlt: string;
  value: string;
  detailsLabel: string;
  action?: ReactNode;
};
