import type { SanityImageCrop, SanityImageHotspot } from "@sanity/image-url/lib/types/types";
import type { Locale } from "next-intl";

/** Manual query contracts from studio/sanity.config.js; no schema deployment or
 * credential-dependent CLI setup. Optional Studio fields can be absent/null.
 * These describe SDK results, not validation: decoders still check raw values.
 * Queries project whole named sections so image refs/crop/hotspot stay intact.
 */
export type LocalizedText = Partial<Record<Locale, string | null>>;
type TextFields<K extends string> = { [P in K]?: LocalizedText | null };
export type QueryImage = {
  _key?: string;
  _type?: "image";
  asset?: { _type?: "reference"; _ref: string; _weak?: boolean } | null;
  crop?: SanityImageCrop;
  hotspot?: SanityImageHotspot;
};
type Photo = { photo?: QueryImage | null };
type Sections<T> = { [K in keyof T]?: T[K] | null };
type Identity<T extends string> = { _id: string; _type: T };
type Editorial = TextFields<"eyebrow" | "title" | "description" | "alt">;
type HomeCard = TextFields<"title" | "description" | "alt"> & Photo;
type Extra = TextFields<"title" | "alt"> & Photo;
type EventCard = TextFields<"title" | "description" | "imageAlt"> & Photo;
type TitledPhoto = TextFields<"title" | "imageAlt"> & Photo;
/** Storage contracts retain native keys and payloads; decoder rejects mixed data. */
type PilotItem<T extends string, V> = {_key: string; _type: T; id: string; value: V};
type PilotPhotoItem<T extends string> = {_key: string; _type: T; id: string; title: LocalizedText; photo: QueryImage};
type NativeItem<T extends string, V> = {_key: string; _type: T; id: string} & V;
type Step = TextFields<"title" | "description">;

export type HomeQueryResult =
  | (Identity<"homePage"> &
      Sections<{
        hero: Editorial & TextFields<"handwritten"> & Photo;
        services: Sections<{
          flowers: HomeCard;
          balloons: HomeCard;
          weddings: HomeCard;
          weddingsMobile: QueryImage;
        }> & {items?: PilotItem<"editorialServiceCard", HomeCard>[] | null};
        mood: TextFields<"eyebrow" | "title" | "description">;
        moods: Sections<{ romantic: Extra; bright: Extra; natural: Extra }> & {items?: PilotItem<"editorialMoodCard", Extra>[] | null};
        custom: Editorial & Photo;
        extras: TextFields<"title" | "description"> &
          Sections<{ balloons: Extra; card: Extra; chocolates: Extra }> & {items?: PilotItem<"editorialExtraCard", Extra>[] | null};
        meet: Editorial & TextFields<"handwritten"> & Photo;
        events: Editorial & Photo;
        labels: TextFields<
          | "shopBouquets"
          | "letOlaChoose"
          | "servicesLabel"
          | "viewAllBouquets"
          | "viewBouquet"
          | "moodRailLabel"
          | "letOlaCreate"
          | "aboutOla"
          | "exploreEvents"
        >;
      }>)
  | null;

export type AboutQueryResult =
  | (Identity<"aboutPage"> &
      Sections<{
        hero: TextFields<"eyebrow" | "title" | "body" | "handwritten" | "alt"> & Photo;
        story: TextFields<
          "eyebrow" | "title" | "paragraph1" | "paragraph2" | "signature" | "imageAlt"
        > &
          Photo & {paragraphs?: NativeItem<"editorialParagraphsItem", TextFields<"text">>[] | null};
        principles: Sections<{
          item1: TextFields<"label">;
          item2: TextFields<"label">;
          item3: TextFields<"label">;
          item4: TextFields<"label">;
        }> & {items?: PilotItem<"editorialPrinciple", TextFields<"label">>[] | null};
        style: TextFields<"eyebrow" | "title" | "body" | "alt1" | "alt2" | "alt3"> &
          Sections<{ photo1: QueryImage; photo2: QueryImage; photo3: QueryImage }> & {items?: NativeItem<"editorialStyleItem", TextFields<"alt"> & Photo>[] | null};
        why: TextFields<"eyebrow" | "title" | "body" | "imageOverlay" | "imageAlt"> &
          Photo &
          Sections<{ reason1: Step; reason2: Step; reason3: Step; reason4: Step }> & {items?: PilotItem<"editorialReason", Step>[] | null};
        cta: TextFields<"eyebrow" | "title" | "body" | "imageOverlay" | "imageAlt"> & Photo;
        labels: TextFields<"ourStory" | "exploreBouquets" | "messageUs" | "principlesLabel">;
      }>)
  | null;

export type WeddingsQueryResult =
  | (Identity<"weddingsPage"> &
      Sections<{
        hero: TextFields<"title" | "lead" | "body" | "handwritten" | "imageAlt"> & Photo;
        categories: Sections<{
          weddings: EventCard;
          private: EventCard;
          corporate: EventCard;
          rentals: EventCard;
        }> & {items?: PilotItem<"editorialCategoryCard", EventCard>[] | null};
        approach: TextFields<"eyebrow" | "title" | "body" | "imageAlt"> & Photo;
        process: TextFields<"eyebrow" | "title"> &
          Sections<{ step1: Step; step2: Step; step3: Step; step4: Step }> & {items?: PilotItem<"editorialProcessStep", Step>[] | null};
        inspiration: TextFields<"eyebrow" | "title"> &
          Sections<{
            ceremony: TextFields<"caption" | "imageAlt"> & Photo;
            dinner: TextFields<"caption" | "imageAlt"> & Photo;
            engagement: TextFields<"caption" | "imageAlt"> & Photo;
            gathering: TextFields<"caption" | "imageAlt"> & Photo;
          }> & {items?: PilotItem<"editorialInspirationCard", TextFields<"caption" | "imageAlt"> & Photo>[] | null};
        cta: TextFields<"eyebrow" | "title" | "body" | "handwritten" | "imageAlt">;
        labels: TextFields<
          | "home"
          | "planEvent"
          | "ourProcess"
          | "discussEvent"
          | "contactWhatsapp"
          | "categoriesLabel"
        >;
      }>)
  | null;

export type BalloonsQueryResult =
  | (Identity<"balloonsPage"> &
      TextFields<"pageTitle"> &
      Sections<{
        hero: TextFields<"title" | "titleTablet" | "titleDesktop" | "body" | "imageAlt"> & Photo;
        categories: Sections<{
          sets: EventCard;
          balloons: EventCard;
          gifts: EventCard;
          personalised: EventCard;
        }> & {items?: PilotItem<"editorialCategoryCard", EventCard>[] | null};
        favourites: TextFields<"eyebrow" | "title"> &
          Sections<{
            blush: TitledPhoto;
            birthday: TitledPhoto;
            colourful: TitledPhoto;
            neutral: TitledPhoto;
          }> & {items?: PilotItem<"editorialFavouriteCard", TitledPhoto>[] | null};
        personalisation: TextFields<"eyebrow" | "title" | "body" | "imageAlt"> &
          Photo &
          Sections<{
            chocolates: TitledPhoto;
            teddy: TitledPhoto;
            card: TitledPhoto;
            personalisation: TitledPhoto;
          }> & {items?: PilotItem<"editorialGiftOption", TitledPhoto>[] | null};
        cta: TextFields<"title" | "body" | "imageAlt"> & Photo;
        labels: TextFields<
          "home" | "exploreSets" | "categoriesLabel" | "enquire" | "askSets" | "createGift"
        >;
      }>)
  | null;

export type BouquetsQueryResult =
  | (Identity<"bouquetsPage"> &
      {cards?: PilotPhotoItem<"editorialCardsItem">[] | null; seasons?: PilotPhotoItem<"editorialSeasonsItem">[] | null} &
      TextFields<
        | "breadcrumb"
        | "title"
        | "subtitle"
        | "body"
        | "script"
        | "explore"
        | "heading"
        | "all"
        | "soft"
        | "bright"
        | "natural"
        | "statement"
        | "cardSoft"
        | "cardNatural"
        | "cardPeachy"
        | "cardWild"
        | "cardSunset"
        | "cardLavender"
        | "cardGarden"
        | "cardBeauty"
        | "enquire"
        | "pending"
        | "customEyebrow"
        | "customTitle"
        | "customBody"
        | "customAction"
        | "seasonalEyebrow"
        | "seasonalTitle"
        | "seasonalBody"
        | "spring"
        | "summer"
        | "autumn"
        | "winter"
      > &
      Sections<{
        hero: QueryImage;
        selector1: QueryImage;
        selector2: QueryImage;
        selector3: QueryImage;
        selector4: QueryImage;
        selector5: QueryImage;
        card1: QueryImage;
        card2: QueryImage;
        card3: QueryImage;
        card4: QueryImage;
        card5: QueryImage;
        card6: QueryImage;
        card7: QueryImage;
        card8: QueryImage;
        custom: QueryImage;
        seasonal: QueryImage;
        seasonalSpring: QueryImage;
        seasonalSummer: QueryImage;
        seasonalAutumn: QueryImage;
        seasonalWinter: QueryImage;
      }>)
  | null;

export type ContactQueryResult =
  | (Identity<"contactPage"> & {
        rows?: NativeItem<"editorialRowsItem", TextFields<"title" | "body">>[] | null;
        topics?: NativeItem<"editorialTopicsItem", TextFields<"title" | "body"> & {media?: Photo | null}>[] | null;
        steps?: NativeItem<"editorialStepsItem", TextFields<"title" | "body">>[] | null;
        faqItems?: NativeItem<"editorialFaqItem", TextFields<"question" | "answer">>[] | null;
      } &
      TextFields<
        | "home"
        | "page"
        | "heroTitle"
        | "heroBody"
        | "heroAction"
        | "heroScript"
        | "geoEyebrow"
        | "geoTitle"
        | "geoBody"
        | "row1Title"
        | "row1Body"
        | "row2Title"
        | "row2Body"
        | "row3Title"
        | "row3Body"
        | "panelEyebrow"
        | "panelTitle"
        | "panelBody"
        | "panelAction"
        | "topic1Title"
        | "topic1Body"
        | "topic2Title"
        | "topic2Body"
        | "topic3Title"
        | "topic3Body"
        | "processEyebrow"
        | "processTitle"
        | "step1Title"
        | "step1Body"
        | "step2Title"
        | "step2Body"
        | "step3Title"
        | "step3Body"
        | "step4Title"
        | "step4Body"
        | "caption"
        | "faqEyebrow"
        | "faqTitle"
        | "q1"
        | "a1"
        | "q2"
        | "a2"
        | "q3"
        | "a3"
        | "q4"
        | "a4"
        | "q5"
        | "a5"
        | "q6"
        | "a6"
        | "q7"
        | "a7"
      > &
      Sections<{
        hero: Photo;
        geography: Photo;
        question: Photo;
        custom: Photo;
        events: Photo;
        editorial: Photo;
      }>)
  | null;

export type CatalogItemQueryResult = {
  _id: string;
  _type: "product";

  title: LocalizedText | null;
  description: LocalizedText | null;
  images: ((QueryImage & { alt?: LocalizedText | null }) | {
    _key?: string; _type: "video"; asset?: { _ref: string } | null;
    description?: LocalizedText | null; poster?: QueryImage | null;
    fileAsset?: { url?: string | null; mimeType?: string | null } | null;
  })[] | null;

  category: string | null;

  priceCents: number | null;

  slug: string | null;

  image:
    | (QueryImage & {
        alt?: LocalizedText | null;
      })
    | null;
};

export type CatalogItemsQueryResult = CatalogItemQueryResult[];

export type CatalogCountQueryResult = number;
