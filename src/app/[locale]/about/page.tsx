import {editorialMetadata} from "@/content/sanity/seo";
import AboutPage from "@/components/pages/AboutPage/AboutPage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default function Page() {
  return (
    <>
      <AboutPage />
      <Footer />
    </>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("about", (await params).locale);
}
