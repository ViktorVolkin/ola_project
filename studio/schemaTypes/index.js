import { homePage } from "./pages/homePage.js";
import { aboutPage } from "./pages/aboutPage.js";
import { weddingsPage } from "./pages/weddingsPage.js";
import { balloonsPage } from "./pages/balloonsPage.js";
import { contactPage } from "./pages/contactPage.js";
import { bouquetsPage } from "./pages/bouquetsPage.js";
import { product } from "./pages/productItem.js";
import {seoSettings, seoField} from "./shared/seoSettings.js";
import {ProductSeoInput} from "../components/ProductSeoInput.js";

const editorialPages = [
  homePage,
  aboutPage,
  weddingsPage,
  balloonsPage,
  contactPage,
  bouquetsPage,
];

export const schemaTypes = [
  ...editorialPages.map(page => ({
    ...page,
    groups: [...page.groups, {name: "seo", title: "SEO"}],
    fields: [
      ...page.fields,
      {...seoField(), group: "seo"},
      ...(page.name === "homePage" ? [{...seoField("catalogSeo", "Catalog SEO"), group: "seo"}] : []),
    ],
  })),
  {...product, fields: [...product.fields, {...seoField(), components: {input: ProductSeoInput}}]},
  seoSettings,
];
