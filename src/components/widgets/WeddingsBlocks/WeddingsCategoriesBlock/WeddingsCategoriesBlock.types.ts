import type { WeddingsContent } from "@/content/types/weddings";

export interface WeddingsCategoriesBlockProps {
  items: WeddingsContent["categories"];
  label: string;
}
