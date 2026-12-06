import {getLocale, getTranslations} from "next-intl/server";
import {resolveHomeContent} from "@/content/sanity/home";
import {HomeHeroBlock} from "@/components/widgets/HomeBlocks/HomeHeroBlock";
import {HomeServicesBlock} from "@/components/widgets/HomeBlocks/HomeServicesBlock";
import {HomeMoodBlock} from "@/components/widgets/HomeBlocks/HomeMoodBlock";
import {HomeCustomExtrasBlock} from "@/components/widgets/HomeBlocks/HomeCustomExtrasBlock";
import {HomeMeetBlock} from "@/components/widgets/HomeBlocks/HomeMeetBlock";
import {HomeEventsBlock} from "@/components/widgets/HomeBlocks/HomeEventsBlock";
import styles from "./HomePage.module.css";


import {CmsPreviewStatus} from "@/components/shared/CmsPreviewStatus";

export default async function HomePage() {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("Home")]);
  const {content, images, labels, source, preview, sourcePaths} = await resolveHomeContent(locale);

  return (
    <main id="main-content" className={styles.page} data-locale={locale}>
      {source === "preview" && <CmsPreviewStatus locale={locale} route="" preview={preview} testId="data-home-preview" />}
      <HomeHeroBlock images={images} content={content.hero} shopLabel={labels.shopBouquets!} chooseLabel={labels.letOlaChoose!} />
      <HomeServicesBlock sourcePaths={sourcePaths} images={images} content={content.services} label={labels.servicesLabel!} />
      <HomeMoodBlock
        sourcePaths={sourcePaths}
        images={images}
        content={content.mood}
        moods={content.moods}
        labels={{
          shopBouquets: labels.shopBouquets!,
          viewAllBouquets: labels.viewAllBouquets!,
          viewBouquet: labels.viewBouquet!,
          moodRailLabel: labels.moodRailLabel!,
          moodNames: {
            romantic: t("viewMoodBouquet", {mood: content.moods.romantic.title}),
            bright: t("viewMoodBouquet", {mood: content.moods.bright.title}),
            natural: t("viewMoodBouquet", {mood: content.moods.natural.title})
          }
        }}
      />
      <HomeCustomExtrasBlock sourcePaths={sourcePaths} images={images} content={content.custom} extrasContent={content.extras} createLabel={labels.letOlaCreate!} />
      <HomeMeetBlock images={images} content={content.meet} aboutLabel={labels.aboutOla!} />
      <HomeEventsBlock images={images} content={content.events} exploreLabel={labels.exploreEvents!} />

    </main>
  );
}
