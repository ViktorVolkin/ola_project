import { getLocale } from "next-intl/server";
import { resolveAboutContent } from "@/content/sanity/about";
import { aboutEditing } from "@/components/widgets/AboutBlocks/aboutEditing";
import { AboutPreviewStatus } from "@/components/widgets/AboutBlocks/AboutPreviewStatus";
import { AboutHeroBlock } from "@/components/widgets/AboutBlocks/AboutHeroBlock/AboutHeroBlock";
import { AboutStoryBlock } from "@/components/widgets/AboutBlocks/AboutStoryBlock/AboutStoryBlock";
import { AboutPrinciplesBlock } from "@/components/widgets/AboutBlocks/AboutPrinciplesBlock/AboutPrinciplesBlock";
import { AboutStyleBlock } from "@/components/widgets/AboutBlocks/AboutStyleBlock/AboutStyleBlock";
import { AboutWhyBlock } from "@/components/widgets/AboutBlocks/AboutWhyBlock/AboutWhyBlock";
import { AboutCtaBlock } from "@/components/widgets/AboutBlocks/AboutCtaBlock/AboutCtaBlock";
import clsx from "clsx";
import styles from "./AboutPage.module.css";

export default async function AboutPage() {
  const locale = await getLocale();
  const { content, images, labels, source, preview, sourcePaths } = await resolveAboutContent(locale);
  const editing = aboutEditing(
    locale,
    source === "preview" &&
      !!process.env.SANITY_API_READ_TOKEN &&
      !!process.env.SANITY_PREVIEW_ORIGIN,
    sourcePaths,
  );

  return (
    <main id="main-content" className={clsx(styles.page, "layout-full")} data-locale={locale}>
      {source === "preview" && <AboutPreviewStatus locale={locale} preview={preview} />}
      <AboutHeroBlock
        content={content.hero}
        image={images.hero}
        editing={editing}
        storyLabel={labels.ourStory!}
      />
      <AboutStoryBlock content={content.story} image={images.story} editing={editing} />
      <AboutPrinciplesBlock
        items={content.principles}
        editing={editing}
        label={labels.principlesLabel!}
      />
      <AboutStyleBlock
        content={content.style}
        images={images}
        editing={editing}
        exploreLabel={labels.exploreBouquets!}
      />
      <AboutWhyBlock content={content.why} image={images.why} editing={editing} />
      <AboutCtaBlock
        content={content.cta}
        image={images.cta}
        editing={editing}
        messageLabel={labels.messageUs!}
      />
    </main>
  );
}
