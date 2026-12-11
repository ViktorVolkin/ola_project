import {draftMode} from "next/headers";
import {websiteStructuredData, serializeJsonLd} from "@/content/seo-structured";
import {editorialMetadata} from "@/content/sanity/seo";
import HomePage from "@/components/pages/HomePage/HomePage";
import { Footer } from "@/components/widgets/Footer/Footer";

export default async function Page() {
  const structuredData = websiteStructuredData(process.env.SITE_URL, (await draftMode()).isEnabled);
  return (
    <>
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(structuredData)}} />}
      <HomePage />
      <Footer />
    </>
  );
}

export async function generateMetadata({params}: {params: Promise<{locale: string}>}) {
  return editorialMetadata("home", (await params).locale);
}
