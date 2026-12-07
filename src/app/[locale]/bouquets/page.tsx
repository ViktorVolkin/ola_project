import {editorialMetadata} from "@/content/sanity/seo";
import BouquetsPage from "@/components/pages/BouquetsPage/BouquetsPage";
import {Footer} from "@/components/widgets/Footer/Footer";

export default function Page() {
  return <><BouquetsPage /><Footer /></>;
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("bouquets", (await params).locale);
}
