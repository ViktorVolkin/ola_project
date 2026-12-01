export type AboutContent = {
  hero: { eyebrow: string; title: string; body: string; handwritten: string; alt: string };
  story: {
    eyebrow: string;
    title: string;
    paragraphs: readonly [string, string];
    signature: string;
    imageAlt: string;
    botanicalAlt: string;
  };
  principles: readonly { label: string; icon: string }[];
  style: {
    eyebrow: string;
    title: string;
    body: string;
    imageAlts: readonly [string, string, string];
  };
  why: {
    eyebrow: string;
    title: string;
    body: string;
    imageOverlay: string;
    imageAlt: string;
    reasons: readonly { title: string; description: string; icon: string }[];
  };
  cta: { eyebrow: string; title: string; body: string; imageOverlay: string; imageAlt: string };
};
