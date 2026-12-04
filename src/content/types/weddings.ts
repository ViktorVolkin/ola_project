export type WeddingsContent = {
  hero: { title: string; lead: string; body: string; handwritten: string; imageAlt: string };
  categories: readonly {
    description: string;
    id: "weddings" | "private" | "corporate" | "rentals";
    title: string;
    imageAlt: string;
  }[];
  approach: { eyebrow: string; title: string; body: string; imageAlt: string };
  process: {
    eyebrow: string;
    title: string;
    steps: readonly { title: string; description: string }[];
  };
  inspiration: {
    eyebrow: string;
    title: string;
    items: readonly {
      id: "ceremony" | "dinner" | "engagement" | "gathering";
      caption: string;
      imageAlt: string;
    }[];
  };
  cta: { eyebrow: string; title: string; body: string; handwritten: string; imageAlt: string };
};
