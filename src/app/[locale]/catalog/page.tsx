import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";
import { Footer } from "@/components/widgets/Footer/Footer";
import { parseCatalogQuery, type CatalogSearchParams } from "@/content/catalogQuery";

export default async function Page({searchParams}: {searchParams: Promise<CatalogSearchParams>}) {
  const query = parseCatalogQuery(await searchParams);
  return <><CatalogPage query={query} /><Footer /></>;
}
