import clsx from "clsx";
import { Container } from "@/components/shared/Container/Container";
import {SanityAdaptiveImage} from "@/components/shared/SanityResponsiveImage/SanityAdaptiveImage";
import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {homeMeetGeometry, meetHeight, homeContentWidth} from "../adaptiveGeometry";
import { ActionLink } from "@/components/shared/ActionLink";
import {requireCmsImage} from "@/content/sanity/image";
import type { HomeMeetBlockProps } from "./HomeMeetBlock.types";
import styles from "./HomeMeet.module.css";
import common from "../HomeCommon/HomeCommon.module.css";
import { cmsImageProps } from "../HomeCommon/cmsImageProps";
import { homeHeadingIds } from "../HomeCommon/headingIds";
import { homeEditing, HomeEditable } from "../HomeCommon/homeEditing";

export async function HomeMeetBlock({ content, aboutLabel, images }: HomeMeetBlockProps) {
  const field = await homeEditing();
  return (
    <Container as="section" className={styles.meet} aria-labelledby={homeHeadingIds.meet}>
      <div data-sanity={field("meet.photo", true)} className={styles.meetScene}>
        <div className={clsx(common.editorial, styles.meetCopy)}>
          <p data-sanity={field("meet.eyebrow")} className={common.eyebrow}>
            {content.eyebrow}
          </p>
          <h2 data-sanity={field("meet.title")} id={homeHeadingIds.meet} className={common.heading}>
            {content.title}
          </h2>
          <p data-sanity={field("meet.description")} className={clsx(common.body, styles.meetBody)}>
            {content.description}
          </p>
          <p
            data-sanity={field("meet.handwritten")}
            className={clsx(common.handwritten, styles.meetMobileHandwritten)}
          >
            {content.handwritten}
          </p>
          <ActionLink href="/about" variant="secondary">
            <HomeEditable path="labels.aboutOla">{aboutLabel}</HomeEditable>
          </ActionLink>
        </div>
        <div className={styles.meetPhoto}>
          <SanityAdaptiveImage
            data-sanity={field("meet.photo", true)}
            src={requireCmsImage(images?.meet).src}
          geometry={homeMeetGeometry}
          focus={images?.meet?.position}
            {...cmsImageProps(images?.meet)}
            alt={content.alt}
            fill
            sizes={coverImageSizes(requireCmsImage(images?.meet).src, [
            {media: "(min-width: 1200px)", width: "min(1280px, 100vw)", height: "448px"},
            {width: homeContentWidth, height: meetHeight},
          ])}
            className={common.cover}
          />
          <div className={styles.meetFade} aria-hidden="true" />
          <p
            data-sanity={field("meet.handwritten")}
            className={clsx(common.handwritten, styles.meetPhotoHandwritten)}
          >
            {content.handwritten}
          </p>
        </div>
      </div>
    </Container>
  );
}
