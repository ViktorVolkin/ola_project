import { getLocale } from "next-intl/server";
import { resolveWeddingsContent } from "@/content/sanity/weddings";
import { weddingsEditing } from "@/components/widgets/WeddingsBlocks/WeddingsCommon/weddingsEditing";
import { WeddingsHeroBlock } from "@/components/widgets/WeddingsBlocks/WeddingsHeroBlock";
import { WeddingsCategoriesBlock } from "@/components/widgets/WeddingsBlocks/WeddingsCategoriesBlock";
import { WeddingsApproachBlock } from "@/components/widgets/WeddingsBlocks/WeddingsApproachBlock";
import { WeddingsProcessBlock } from "@/components/widgets/WeddingsBlocks/WeddingsProcessBlock";
import { WeddingsInspirationBlock } from "@/components/widgets/WeddingsBlocks/WeddingsInspirationBlock";
import { WeddingsCtaBlock } from "@/components/widgets/WeddingsBlocks/WeddingsCtaBlock";
import styles from "./WeddingsPage.module.css";
import clsx from "clsx";

export default async function WeddingsPage() {
  const locale = await getLocale();
  const { content, images, labels, source, preview, sourcePaths } = await resolveWeddingsContent(locale);
  const subject = content.hero.title.replace(/\n/g, " ");
  const editing = weddingsEditing(
    locale,
    source === "preview" &&
      !!process.env.SANITY_API_READ_TOKEN &&
      !!process.env.SANITY_PREVIEW_ORIGIN,
    sourcePaths,
  );
  return (
    <main id="main-content" className={clsx(styles.page, "layout-full")} data-locale={locale}>
      <WeddingsHeroBlock
        content={content.hero}
        previewStatus={source === "preview" ? { locale, preview, content } : undefined}
        image={images.hero}
        editing={editing}
        eventSubject={subject}
        homeLabel={labels.home!}
        planLabel={labels.planEvent!}
      />
      <WeddingsCategoriesBlock
        items={content.categories}

        images={images}
        editing={editing}
        label={labels.categoriesLabel!}
      />
      <WeddingsApproachBlock
        content={content.approach}
        image={images.approach}
        editing={editing}
        processLabel={labels.ourProcess!}
      />
      <WeddingsProcessBlock content={content.process} editing={editing} />
      <WeddingsInspirationBlock
        content={content.inspiration}
        images={images}
        editing={editing}
        discussLabel={labels.discussEvent!}
        eventSubject={subject}
      />
      <WeddingsCtaBlock
        content={content.cta}
        image={images.weddings}
        editing={editing}
        contactLabel={labels.contactWhatsapp!}
        eventSubject={subject}
      />
    </main>
  );
}
