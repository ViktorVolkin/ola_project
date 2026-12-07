import {CmsPreviewStatus} from "@/components/shared/CmsPreviewStatus";
import type {Locale} from "next-intl";
import {getMessages} from "next-intl/server";
import {notFound} from "next/navigation";
import {resolveProductContent} from "@/content/sanity/products";
import {ProductDetailSection} from "@/components/widgets/ProductPresentation/ProductDetailSection";
import {productStructuredData, serializeJsonLd} from "@/content/seo-structured";
import {Footer} from "@/components/widgets/Footer/Footer";

export default async function ProductPage({locale, slug}: {locale: Locale; slug: string}) {
  const result = await resolveProductContent(locale, slug);
  // Deliberately outside the resolver's CMS error boundary: null is a real 404,
  // while transport/required-content errors reach the native localized error UI.
  if (!result) notFound();
  const {Catalog: labels, Navigation: navigation} = await getMessages({locale});
  const structuredData = productStructuredData({
    origin: process.env.SITE_URL, locale, product: result.product,
    draft: result.preview, catalogLabel: navigation?.catalog,
  });
  const value = new Intl.NumberFormat(locale, {style: "currency", currency: "EUR"}).format(result.product.priceCents / 100);
  return <>
    {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(structuredData)}} />}
    <main id="main-content" data-locale={locale}>
      <>
      {result.preview && (
        <CmsPreviewStatus
          locale={locale}
          route={`/catalog/${result.product.slug}`}
          preview={null}
          testId="data-product-preview"
        />
      )}
      <ProductDetailSection product={result.product} value={value} preview={result.preview} labels={{...labels, notice: labels.productNotice}} />
    </>
    </main>
    <Footer />
  </>;
}
