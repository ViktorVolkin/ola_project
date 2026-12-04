import { defineQuery } from "next-sanity";
import type {
  HomeQueryResult,
  AboutQueryResult,
  WeddingsQueryResult,
  BalloonsQueryResult,
  BouquetsQueryResult,
  ContactQueryResult,
  CatalogItemsQueryResult,
  CatalogCountQueryResult,
  CatalogItemQueryResult,
} from "./query-results";
// Canonical identity and named projections. Whole sections retain localized
// fields and raw image asset/crop/hotspot for the unchanged runtime decoders.
export const HOME_QUERY = defineQuery(
  '*[_id == "homePage" && _type == "homePage"][0]{_id, _type, hero, services, mood, moods, custom, extras, meet, events, labels}',
);
export const ABOUT_QUERY = defineQuery(
  '*[_id == "aboutPage" && _type == "aboutPage"][0]{_id, _type, hero, story, principles, style, why, cta, labels}',
);
export const WEDDINGS_QUERY = defineQuery(
  '*[_id == "weddingsPage" && _type == "weddingsPage"][0]{_id, _type, hero, categories, approach, process, inspiration, cta, labels}',
);
export const BALLOONS_QUERY = defineQuery(
  '*[_id == "balloonsPage" && _type == "balloonsPage"][0]{_id, _type, pageTitle, hero, categories, favourites, personalisation, cta, labels}',
);
export const BOUQUETS_QUERY = defineQuery(
  '*[_id == "bouquetsPage" && _type == "bouquetsPage"][0]{_id, _type, breadcrumb, title, subtitle, body, script, explore, heading, all, soft, bright, natural, statement, cardSoft, cardNatural, cardPeachy, cardWild, cardSunset, cardLavender, cardGarden, cardBeauty, enquire, pending, customEyebrow, customTitle, customBody, customAction, seasonalEyebrow, seasonalTitle, seasonalBody, spring, summer, autumn, winter, hero, selector1, selector2, selector3, selector4, selector5, card1, card2, card3, card4, card5, card6, card7, card8, custom, seasonal, seasonalSpring, seasonalSummer, seasonalAutumn, seasonalWinter}',
);
export const CONTACT_QUERY = defineQuery(
  '*[_id == "contactPage" && _type == "contactPage"][0]{_id, _type, home, page, heroTitle, heroBody, heroAction, heroScript, geoEyebrow, geoTitle, geoBody, row1Title, row1Body, row2Title, row2Body, row3Title, row3Body, panelEyebrow, panelTitle, panelBody, panelAction, topic1Title, topic1Body, topic2Title, topic2Body, topic3Title, topic3Body, processEyebrow, processTitle, step1Title, step1Body, step2Title, step2Body, step3Title, step3Body, step4Title, step4Body, caption, faqEyebrow, faqTitle, q1, a1, q2, a2, q3, a3, q4, a4, q5, a5, q6, a6, q7, a7, hero, geography, question, custom, events, editorial}',
);

export const CATALOG_ITEMS_QUERY = defineQuery(`
  *[
    _type == "product" &&
    (active == true || $includeInactive == true) &&
    ($category == null || category == $category) &&
    ($collection == null || count(coalesce(collections, [])[@ in string::split($collection, ",")]) > 0) &&
    ($minPrice == null || priceCents >= $minPrice) &&
    ($maxPrice == null || priceCents <= $maxPrice)
  ]
  | order(
    select($sort == "price-asc" => priceCents) asc,
    select($sort == "price-desc" => priceCents) desc,
    select($sort == "newest" => _createdAt) desc,
    select($sort == "name-asc" => title[$locale]) asc,
    _id asc
  )
  [$start...$end] {
    _id,
    _type,
    title,
    description,
    images[]{..., _type == "video" => {"fileAsset": asset->{url, mimeType}}},
    category,
    priceCents,
    "slug": slug.current,
    "image": images[0]
  }
`);

export const CATALOG_COUNT_QUERY = defineQuery(`
  count(*[
    _type == "product" &&
    (active == true || $includeInactive == true) &&
    ($category == null || category == $category) &&
    ($collection == null || count(coalesce(collections, [])[@ in string::split($collection, ",")]) > 0) &&
    ($minPrice == null || priceCents >= $minPrice) &&
    ($maxPrice == null || priceCents <= $maxPrice)
  ])
`);
// Published active product domain, independent of the current selection.
export const CATALOG_PRICE_DOMAIN_QUERY = defineQuery(`{
  "min": math::min(*[_type == "product" && active == true && priceCents >= 0].priceCents),
  "max": math::max(*[_type == "product" && active == true && priceCents >= 0].priceCents)
}`);
export const PRODUCT_QUERY = defineQuery(`
  *[_type == "product" && slug.current == $slug && (active == true || $includeInactive == true)][0]{
    _id, _type, title, description, images[]{..., _type == "video" => {"fileAsset": asset->{url, mimeType}}}, category, priceCents,
    "slug": slug.current, "image": images[0]
  }
`);

export interface PageQueryResults {
  [HOME_QUERY]: HomeQueryResult;
  [ABOUT_QUERY]: AboutQueryResult;
  [WEDDINGS_QUERY]: WeddingsQueryResult;
  [BALLOONS_QUERY]: BalloonsQueryResult;
  [BOUQUETS_QUERY]: BouquetsQueryResult;
  [CONTACT_QUERY]: ContactQueryResult;
}
export type PageQuery = keyof PageQueryResults;
export type PageQueryResult<Q extends PageQuery> = PageQueryResults[Q];

export interface PublishedQueryResults extends PageQueryResults {
  [CATALOG_PRICE_DOMAIN_QUERY]: {min: number | null; max: number | null};
  [PRODUCT_QUERY]: CatalogItemQueryResult | null;
  [CATALOG_ITEMS_QUERY]: CatalogItemsQueryResult;
  [CATALOG_COUNT_QUERY]: CatalogCountQueryResult;
}

export type PublishedQuery = keyof PublishedQueryResults;

export type PublishedQueryResult<Q extends PublishedQuery> = PublishedQueryResults[Q];

// Official installed SDK query registry: direct and wrapped fetch share types.
declare module "@sanity/client" {
  interface SanityQueries {
    [CATALOG_PRICE_DOMAIN_QUERY]: {min: number | null; max: number | null};
    [PRODUCT_QUERY]: CatalogItemQueryResult | null;
    [HOME_QUERY]: PageQueryResult<typeof HOME_QUERY>;
    [ABOUT_QUERY]: PageQueryResult<typeof ABOUT_QUERY>;
    [WEDDINGS_QUERY]: PageQueryResult<typeof WEDDINGS_QUERY>;
    [BALLOONS_QUERY]: PageQueryResult<typeof BALLOONS_QUERY>;
    [BOUQUETS_QUERY]: PageQueryResult<typeof BOUQUETS_QUERY>;
    [CONTACT_QUERY]: PageQueryResult<typeof CONTACT_QUERY>;
    [CATALOG_ITEMS_QUERY]: CatalogItemsQueryResult;
    [CATALOG_COUNT_QUERY]: CatalogCountQueryResult;
  }
}
