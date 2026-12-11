import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import { getTranslations } from "next-intl/server";
import { Slider } from "@/components/shared/Slider";
import { Container } from "@/components/shared/Container/Container";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { ActionLink } from "@/components/shared/ActionLink";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/shared/Icon";
import { EditorialCard } from "@/components/shared/EditorialCard/EditorialCard";
import type { HomeMoodBlockProps } from "./HomeMoodBlock.types";
import { homeMoods } from "@/content/editorial-layout";
import { requireCmsImage } from "@/content/sanity/image";
import styles from "./HomeMood.module.css";
import common from "../HomeCommon/HomeCommon.module.css";
import { cmsImageProps } from "../HomeCommon/cmsImageProps";
import { homeHeadingIds } from "../HomeCommon/headingIds";
import { homeEditing, HomeEditable } from "../HomeCommon/homeEditing";


const moodGeometry = [
  {media: "(min-width: 1200px)", width: "calc((min(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 32px) * 954 / 1256), calc(min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 312px)) - 48px) / 3)", height: "calc(clamp(224px, calc(-3.9215686275vw + 254.1176470588px), 240px) + clamp(0px, calc(3.869047619vw - 29.7142857143px), 26px))"},
  {media: "(min-width: 1118px)", width: "calc((min(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 32px) * 954 / 1256), calc(min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 312px)) - 32px) / 3)", height: "calc(clamp(224px, calc(-3.9215686275vw + 254.1176470588px), 240px) + clamp(0px, calc(3.869047619vw - 29.7142857143px), 26px))"},
  {media: "(min-width: 600px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 40px) / 3)", height: "calc(clamp(224px, calc(-3.9215686275vw + 254.1176470588px), 240px) + clamp(0px, calc(3.869047619vw - 29.7142857143px), 26px))"},
  {width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 11.2px) / 1.2)", height: "calc(clamp(224px, calc(-3.9215686275vw + 254.1176470588px), 240px) + clamp(0px, calc(3.869047619vw - 29.7142857143px), 26px))"},
];

export async function HomeMoodBlock({ content, moods, labels, images, sourcePaths }: HomeMoodBlockProps) {
  const [field, t] = await Promise.all([homeEditing(sourcePaths), getTranslations("HomeSliderUI")]);
  return (
    <Container as="section" className={styles.mood} aria-labelledby={homeHeadingIds.mood}>
      <div className={clsx(common.editorial, styles.moodIntro)}>
        <p data-sanity={field("mood.eyebrow")} className={common.eyebrow}>
          {content.eyebrow}
        </p>
        <h2
          data-sanity={field("mood.title")}
          id={homeHeadingIds.mood}
          className={clsx(common.heading, styles.moodTitle)}
        >
          {content.title}
        </h2>
        <p data-sanity={field("mood.description")} className={clsx(common.body, styles.moodBody)}>
          {content.description}
        </p>
        <ActionLink href="/bouquets">
          <HomeEditable path="labels.shopBouquets">{labels.shopBouquets}</HomeEditable>
        </ActionLink>
        <ActionLink href="/bouquets" variant="text">
          <HomeEditable path="labels.viewAllBouquets">{labels.viewAllBouquets}</HomeEditable>
        </ActionLink>
      </div>
      <Slider
        className={styles.moodRail}
        role="region"
        aria-label={labels.moodRailLabel}
        slidesPerView={1.2}
        spaceBetween={16}
        pagination={{ clickable: true, enabled: true }}
        a11y={{ paginationBulletMessage: t("paginationBullet", { index: "{{index}}" }) }}
        breakpoints={{
          600: {
            slidesPerView: 3,
            spaceBetween: 16,
            pagination: { enabled: false },
          },
          1200: {
            slidesPerView: 3,
            spaceBetween: 24,
            pagination: { enabled: false },
          },
        }}
      >
        {homeMoods.map((mood) => (
          <EditorialCard
            key={mood.id}
            className={styles.moodCard}
            photoClassName={styles.moodPhoto}
            photoAnnotation={field(`moods.${mood.id}.photo`, true)}
            media={
              <Image
                src={requireCmsImage(images?.[mood.id]).src}
                {...cmsImageProps(images?.[mood.id])}
                alt={moods[mood.id].alt}
                fill
                sizes={coverImageSizes(requireCmsImage(images?.[mood.id]).src, moodGeometry)}
                className={common.cover}
              />
            }
            title={<h3 data-sanity={field(`moods.${mood.id}.title`)}>{moods[mood.id].title}</h3>}
            action={
              <Link
                className={styles.textLink}
                href={mood.href}
                aria-label={labels.moodNames[mood.id]}
              >
                <HomeEditable path="labels.viewBouquet">{labels.viewBouquet}</HomeEditable>
                <Icon name="arrow-right" />
              </Link>
            }
          />
        ))}
      </Slider>
    </Container>
  );
}
