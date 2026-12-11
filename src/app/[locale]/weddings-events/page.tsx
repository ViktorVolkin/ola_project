import {editorialMetadata} from "@/content/sanity/seo";
import WeddingsPage from "@/components/pages/WeddingsPage/WeddingsPage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default function Page() {
  return (
    <>
      <WeddingsPage />
      <Footer />
    </>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("weddings", (await params).locale);
}
