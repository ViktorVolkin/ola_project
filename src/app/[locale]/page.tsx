import {editorialMetadata} from "@/content/sanity/seo";
import HomePage from "@/components/pages/HomePage/HomePage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default function Page() {
  return (
    <>
      <HomePage />
      <Footer />
    </>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("home", (await params).locale);
}
