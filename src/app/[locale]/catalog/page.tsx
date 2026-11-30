import CatalogPage from "@/components/pages/CatalogPage/CatalogPage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default async function Page({searchParams}: {searchParams: Promise<{page?: string | string[]}>}) {
  const {page} = await searchParams;
  return <><CatalogPage requestedPage={page} /><Footer /></>;
}
