import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { WeddingsEditable, type WeddingsEditing } from "../WeddingsCommon/weddingsEditing";
import type { CmsImage } from "@/content/sanity/image";

import {requireCmsImage} from "@/content/sanity/image";
import { Container } from "@/components/shared/Container/Container";
import { actionClassName } from "@/components/shared/ActionLink";
import { Icon } from "@/components/shared/Icon";
import type { WeddingsApproachBlockProps } from "./WeddingsApproachBlock.types";
import { APPROACH_TITLE_ID } from "../WeddingsCommon/WeddingsCommon.constants";
import styles from "./WeddingsApproachBlock.module.css";


const approachGeometry = [
  {media: "(min-width: 1072px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(20px, calc(1.111111vw + 16px), 32px)) * 1.6 / 2.6)", height: "calc(260px + clamp(0px, calc(30.3921568627vw - 109.4117647059px), 124px) + clamp(-24px, calc(-3.5714285714vw + 27.4285714286px), 0px))"},
  {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(260px + clamp(0px, calc(30.3921568627vw - 109.4117647059px), 124px) + clamp(-24px, calc(-3.5714285714vw + 27.4285714286px), 0px))"},
];

export function WeddingsApproachBlock({ content, processLabel, image, editing }: WeddingsApproachBlockProps & {image?: CmsImage; editing: WeddingsEditing}) {
  return (
    <section
      className={styles.section}
      aria-labelledby={APPROACH_TITLE_ID}
      data-weddings-section="approach"
    >
      <Container className={styles.row}>
        <div className={styles.copy}>
          <p data-sanity={editing("approach.eyebrow")} className={styles.eyebrow}>{content.eyebrow}</p>
          <h2 data-sanity={editing("approach.title")} className={styles.heading} id={APPROACH_TITLE_ID}>
            {content.title}
          </h2>
          <p data-sanity={editing("approach.body")} className={styles.body}>{content.body}</p>
          <a href="#our-process" className={actionClassName("secondary")}>
            <WeddingsEditable attribute={editing("labels.ourProcess")}>{processLabel}</WeddingsEditable>
            <Icon name="arrow-right" />
          </a>
        </div>
        <div className={styles.photo}>
          <Image
            data-sanity={editing("approach.photo", true)}
            style={image ? {objectPosition: image.position} : undefined}
            src={requireCmsImage(image).src}
            alt={content.imageAlt}
            fill
            sizes={coverImageSizes(requireCmsImage(image).src, approachGeometry)}
            className={styles.cover}
          />
        </div>
      </Container>
    </section>
  );
}
