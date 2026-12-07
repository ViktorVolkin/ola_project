import {editorialMetadata} from "@/content/sanity/seo";
import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";
import { Footer } from "@/components/widgets/Footer/Footer";
import { parseCatalogQuery, type CatalogSearchParams } from "@/content/catalogQuery";

export default async function Page({searchParams}: {searchParams: Promise<CatalogSearchParams>}) {
  const query = parseCatalogQuery(await searchParams);
  return <><CatalogPage query={query} /><Footer /></>;
}

export async function generateMetadata({params, searchParams}: {params: Promise<{locale: string}>; searchParams: Promise<CatalogSearchParams>}) {
  const query = await searchParams;
  return editorialMetadata("catalog", (await params).locale, Object.keys(query).length > 0);
}
