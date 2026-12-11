import {productMetadata} from "@/content/sanity/seo";
import {hasLocale} from "next-intl";
import {notFound} from "next/navigation";
import {routing} from "@/i18n/routing";
import {isProductSlug} from "@/content/productPath";
import ProductPage from "@/components/pages/ProductPage/ProductPage";

export default async function Page({params}: {params: Promise<{locale: string; slug: string}>}) {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale) || !isProductSlug(slug)) notFound();
  return ProductPage({locale, slug});
}

export async function generateMetadata({params}: {params: Promise<{locale: string; slug: string}>}) {
  const {locale, slug} = await params;
  return productMetadata(locale, slug);
}
