type EditorialCopy = {eyebrow: string; title: string; description: string};
export type HomeCopy = {
  hero: EditorialCopy & {handwritten: string; alt: string};
  services: Record<"flowers" | "balloons" | "weddings", {title: string; description: string; alt: string}>;
  mood: EditorialCopy;
  moods: Record<"romantic" | "bright" | "natural", {title: string; alt: string}>;
  custom: EditorialCopy & {alt: string};
  extras: {title: string; description: string; balloons: string; card: string; chocolates: string; balloonAlt: string; cardAlt: string; chocolateAlt: string};
  meet: EditorialCopy & {handwritten: string; alt: string};
  events: EditorialCopy & {alt: string};
};
