import {editorialMetadata} from "@/content/sanity/seo";
import ContactPage from "@/components/pages/ContactPage/ContactPage";
import {Footer} from "@/components/widgets/Footer/Footer";

export default function Page() {
  return <><ContactPage /><Footer /></>;
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("contact", (await params).locale);
}
