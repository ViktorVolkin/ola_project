type CategoryId = "sets" | "balloons" | "gifts" | "personalised";
type FavouriteId = "blush" | "birthday" | "colourful" | "neutral";
type ExtraId = "chocolates" | "teddy" | "card" | "personalisation";

export type BalloonsContent = {
  pageTitle: string;
  hero: {
    title: string;
    titleTablet: string;
    titleDesktop: string;
    body: string;
    imageAlt: string;
  };
  categories: readonly {
    id: CategoryId;
    title: string;
    description: string;
    imageAlt: string;
  }[];
  favourites: {
    eyebrow: string;
    title: string;
    items: readonly { id: FavouriteId; title: string; imageAlt: string }[];
  };
  personalisation: {
    eyebrow: string;
    title: string;
    body: string;
    imageAlt: string;
    extras: readonly { id: ExtraId; title: string; imageAlt: string }[];
  };
  cta: { title: string; body: string; imageAlt: string };
};
