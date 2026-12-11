import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import { Container } from "@/components/shared/Container/Container";
import {SanityResponsiveImage} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import {requireCmsImage} from "@/content/sanity/image";
import type { HomeCustomExtrasBlockProps } from "./HomeCustomExtrasBlock.types";
import styles from "./HomeCustomExtras.module.css";
import common from "../HomeCommon/HomeCommon.module.css";
import {cmsImageProps} from "../HomeCommon/cmsImageProps";
import { homeHeadingIds } from "../HomeCommon/headingIds";
import {homeEditing, HomeEditable} from "../HomeCommon/homeEditing";

export async function HomeCustomExtrasBlock({
  content,
  extrasContent,
  createLabel,
  images,
  sourcePaths,
}: HomeCustomExtrasBlockProps) {
  const field = await homeEditing(sourcePaths);
  const extras = [
    {
      id: "balloons",
      image: requireCmsImage(images?.extraBalloons).src,
      cms: images?.extraBalloons,
      label: extrasContent.balloons,
      alt: extrasContent.balloonAlt,
    },
    { id: "card", image: requireCmsImage(images?.card).src, cms: images?.card, label: extrasContent.card, alt: extrasContent.cardAlt },
    {
      id: "chocolates",
      image: requireCmsImage(images?.chocolates).src,
      cms: images?.chocolates,
      label: extrasContent.chocolates,
      alt: extrasContent.chocolateAlt,
    },
  ];
  return (
    <Container
      as="section"
      className={styles.customAndExtras}
      aria-labelledby={homeHeadingIds.customExtras}
    >
      <div className={styles.custom}>
        <div className={clsx(common.editorial, styles.customCopy)}>
          <p data-sanity={field("custom.eyebrow")} className={common.eyebrow}>{content.eyebrow}</p>
          <h2 data-sanity={field("custom.title")} id={homeHeadingIds.customExtras} className={common.heading}>
            {content.title}
          </h2>
          <p data-sanity={field("custom.description")} className={clsx(common.body, styles.customBody)}>{content.description}</p>
          <EnquiryLink variant="light"><HomeEditable path="labels.letOlaCreate">{createLabel}</HomeEditable></EnquiryLink>
        </div>
        <div className={styles.customPhoto}>
          <SanityResponsiveImage
            data-sanity={field("custom.photo", true)}
            src={requireCmsImage(images?.custom).src}
            {...cmsImageProps(images?.custom)}
            alt={content.alt}
            fill
            sizes={coverImageSizes(requireCmsImage(images?.custom).src, [
            {media: "(min-width: 1104px)", width: "calc(max(600px, calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 32px) * 736 / 1248)) / 2 - clamp(0px, calc(4.166667vw - 32px), 28px))", height: "520px"},
            {media: "(min-width: 600px)", width: "calc(min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) / 2 - clamp(0px, calc(4.166667vw - 32px), 28px))", height: "520px"},
            {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(clamp(300px, calc(9.8039215686vw + 264.7058823529px), 340px) + clamp(0px, calc(8.9285714286vw - 68.5714285714px), 60px))"},
          ])}
            className={common.cover}
          />
        </div>
      </div>
      <div className={styles.extras}>
        <h3 data-sanity={field("extras.title")}>{extrasContent.title}</h3>
        <p data-sanity={field("extras.description")} className={common.body}>{extrasContent.description}</p>
        <div className={styles.extrasGrid}>
          {extras.map((extra) => (
            <figure key={extra.id} className={styles.extra}>
              <div
                className={clsx(styles.extraPhoto, extra.id === "balloons" ? styles.extraBalloonPhoto : "")}
              >
                <SanityResponsiveImage
                  data-sanity={field(`extras.${extra.id}.photo`, true)}
                  src={extra.image}
                  {...cmsImageProps(extra.cms)}
                  alt={extra.alt}
                  fill
                  sizes={coverImageSizes(extra.image, [
            {width: "min(clamp(146px, calc(-1.470588vw + 157.294118px), 152px), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2))", height: "calc(min(clamp(146px, calc(-1.470588vw + 157.294118px), 152px), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)) * 116 / 152)"},
          ])}
                  className={common.cover}
                />
              </div>
              <figcaption data-sanity={field(`extras.${extra.id}.title`)}>{extra.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Container>
  );
}
