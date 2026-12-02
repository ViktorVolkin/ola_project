import { getLocale, getTranslations } from "next-intl/server";
import { resolveBalloonsContent } from "@/content/sanity/balloons";
import { balloonsEditing } from "@/components/widgets/BalloonsBlocks/balloonsEditing";
import { BalloonsHeroBlock } from "@/components/widgets/BalloonsBlocks/BalloonsHeroBlock/BalloonsHeroBlock";
import { BalloonsCategoriesBlock } from "@/components/widgets/BalloonsBlocks/BalloonsCategoriesBlock/BalloonsCategoriesBlock";
import { BalloonsFavouritesBlock } from "@/components/widgets/BalloonsBlocks/BalloonsFavouritesBlock/BalloonsFavouritesBlock";
import { BalloonsPersonalisationBlock } from "@/components/widgets/BalloonsBlocks/BalloonsPersonalisationBlock/BalloonsPersonalisationBlock";
import { BalloonsCtaBlock } from "@/components/widgets/BalloonsBlocks/BalloonsCtaBlock/BalloonsCtaBlock";
import styles from "./BalloonsPage.module.css";
import clsx from "clsx";

export default async function BalloonsPage() {
  const locale = await getLocale();
  const t = await getTranslations("Catalog");
  const { content, images, labels, source, preview } = await resolveBalloonsContent(locale);

  const editing = balloonsEditing(
    locale,
    source === "preview" &&
      !!process.env.SANITY_API_READ_TOKEN &&
      !!process.env.SANITY_PREVIEW_ORIGIN,
  );
  return (
    <main id="main-content" className={clsx(styles.page, "layout-full")} data-locale={locale}>
      <BalloonsHeroBlock
        previewStatus={source === "preview" ? { locale, preview, content } : undefined}
        images={images}
        editing={editing}
        content={content.hero}
        pageTitle={content.pageTitle}
        homeLabel={labels.home!}
        exploreLabel={labels.exploreSets!}
      />
      <BalloonsCategoriesBlock
        images={images}
        editing={editing}

        items={content.categories}
        label={labels.categoriesLabel!}
        browseLabel={t("browseCollection")}
      />
      <BalloonsFavouritesBlock
        images={images}
        editing={editing}

        content={content.favourites}
        askLabel={labels.askSets!}
        setsSubject={labels.askSets!}
        browseLabel={t("browseCollection")}
      />
      <BalloonsPersonalisationBlock
        images={images}
        editing={editing}

        content={content.personalisation}
        enquireLabel={labels.enquire!}
      />
      <BalloonsCtaBlock
        content={content.cta}
        actionLabel={labels.createGift!}
        subject={labels.createGift!}
        images={images}
        editing={editing}
      />
    </main>
  );
}
