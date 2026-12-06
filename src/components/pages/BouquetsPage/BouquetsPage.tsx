import { getLocale } from "next-intl/server";
import { bouquetCards, bouquetImages } from "@/content/bouquets";
import { BouquetsHero } from "@/components/widgets/BouquetBlocks/BouquetsHero/BouquetsHero";
import { BouquetsInspiration } from "@/components/widgets/BouquetBlocks/BouquetsInspiration/BouquetsInspiration";
import { BouquetsEditorial } from "@/components/widgets/BouquetBlocks/BouquetsEditorial/BouquetsEditorial";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import { BouquetFragmentFocus } from "./BouquetFragmentFocus";
import { resolveBouquetsContent } from "@/content/sanity/bouquets";
import { createPageEditing } from "@/content/sanity/editing";
import { type BouquetImageKey } from "@/content/sanity/bouquets";
import { CmsPreviewStatus } from "@/components/shared/CmsPreviewStatus";
import {requireCmsImage} from "@/content/sanity/image";
import {pilotSourcePath, bouquetCardSources} from "@/content/sanity/pilot-arrays";

export default async function BouquetsPage() {
  const locale = await getLocale();

  const { content, images, source, preview, sourcePaths } = await resolveBouquetsContent(locale);
  const editing = createPageEditing({
    documentId: "bouquetsPage",
    documentType: "bouquetsPage",
    locale,
    sourcePath: path => pilotSourcePath(sourcePaths, path),
    enabled:
      source === "preview" &&
      !!process.env.SANITY_API_READ_TOKEN &&
      !!process.env.SANITY_PREVIEW_ORIGIN,
  });


  const seasons = [
    ["spring", "seasonalSpring"],
    ["summer", "seasonalSummer"],
    ["autumn", "seasonalAutumn"],
    ["winter", "seasonalWinter"],
  ] as const;
  const image = (key: BouquetImageKey, geometry: typeof bouquetImages.custom) =>
    ({...geometry, ...requireCmsImage(images[key])});
  return (
    <main id="main-content" data-locale={locale} className="layout-full">
      <BouquetFragmentFocus
        targetIds={["bouquet-inspiration", ...bouquetCards.map((card) => card.id)]}
      />
      <BouquetsHero
        content={{
          breadcrumb: content.breadcrumb,
          title: content.title,
          subtitle: content.subtitle,
          body: content.body,
          script: content.script,
          actionLabel: content.explore,
        }}
        inspirationHref="#bouquet-inspiration"
        image={image("hero", bouquetImages.hero)}
        editing={{
          breadcrumb: editing.text("breadcrumb"),
          title: editing.text("title"),
          subtitle: editing.text("subtitle"),
          description: editing.text("body"),
          handwritten: editing.text("script"),
          action: editing.text("explore"),
          image: editing.image("hero"),
        }}
      />
      {source === "preview" && (
        <CmsPreviewStatus
          locale={locale}
          route="/bouquets"
          preview={preview}
          testId="data-bouquets-preview"
        />
      )}
      <BouquetsInspiration
        heading={content.heading}
        headingEdit={editing.text("heading")}

        cards={bouquetCards.map((item) => ({
          ...item,
          image: image(bouquetCardSources[item.id][1], item.image),
          imageEdit: editing.image(bouquetCardSources[item.id][1]),
          title: content[bouquetCardSources[item.id][0]],
          titleEdit: editing.text(bouquetCardSources[item.id][0]),

        }))}

      />
      <BouquetsEditorial
        custom={{
          eyebrow: content.customEyebrow,
          eyebrowEdit: editing.text("customEyebrow"),
          title: content.customTitle,
          titleEdit: editing.text("customTitle"),
          body: content.customBody,
          bodyEdit: editing.text("customBody"),
          action: <EnquiryLink>{content.customAction}</EnquiryLink>,
          actionEdit: editing.text("customAction"),
          image: image("custom", bouquetImages.custom),
          imageEdit: editing.image("custom"),
        }}
        seasonal={{
          eyebrow: content.seasonalEyebrow,
          eyebrowEdit: editing.text("seasonalEyebrow"),
          title: content.seasonalTitle,
          titleEdit: editing.text("seasonalTitle"),
          body: content.seasonalBody,
          bodyEdit: editing.text("seasonalBody"),
          items: seasons.map(([labelKey, imageKey]) => ({
            label: content[labelKey],
            labelEdit: editing.text(labelKey),
            image: image(imageKey, bouquetImages.seasonal),
            imageEdit: editing.image(imageKey),
          })),
        }}
      />
    </main>
  );
}
