import type { WeddingsContent } from "@/content/types/weddings";

export interface WeddingsCtaBlockProps {
  content: WeddingsContent["cta"];
  contactLabel: string;
  eventSubject: string;
}
