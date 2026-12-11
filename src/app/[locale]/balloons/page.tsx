import {editorialMetadata} from "@/content/sanity/seo";
import BalloonsPage from "@/components/pages/BalloonsPage/BalloonsPage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default function Page() {
  return (
    <>
      <BalloonsPage />
      <Footer />
    </>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("balloons", (await params).locale);
}
