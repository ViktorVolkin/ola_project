import clsx from "clsx";
import { getTranslations } from "next-intl/server";
import { Slider } from "@/components/shared/Slider";
import { Container } from "@/components/shared/Container/Container";
import Image from "next/image";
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
                sizes="(min-width: 1440px) 302px, (min-width: 1200px) calc((100vw - 232px) / 4), (min-width: 600px) calc((100vw - 112px) / 3), calc((100vw - 51.2px) / 1.2)"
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
