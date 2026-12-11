import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import {Container} from "@/components/shared/Container/Container";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {requireCmsImage} from "@/content/sanity/image";
import type {AboutContent} from "../types";
import type { CmsImage } from "@/content/sanity/image";
import type {AboutEditing} from "../aboutEditing";
import styles from "./AboutWhyBlock.module.css";

type AboutWhyBlockProps = {
    content: AboutContent["why"];
    image?: CmsImage;
    editing: AboutEditing;
};

export function AboutWhyBlock({content, image, editing}: AboutWhyBlockProps) {
  return (
    <section className={styles.why} aria-labelledby="about-why-title">
      <Container className={styles.layout}>
      <div className={styles.whyPhoto}>
        <Image
          data-sanity={editing("why.photo", true)}
          style={image ? {objectPosition: image.position} : undefined}
          src={requireCmsImage(image).src}
          alt={content.imageAlt}
          fill
          sizes={coverImageSizes(requireCmsImage(image).src, [
            {media: "(min-width: 1120px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - (24px - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) * 604 / 1264)", height: "calc(clamp(320px, calc(9.8039215686vw + 284.7058823529px), 360px) - clamp(0px, calc(5.9523809524vw - 45.7142857143px), 40px))"},
            {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(clamp(320px, calc(9.8039215686vw + 284.7058823529px), 360px) - clamp(0px, calc(5.9523809524vw - 45.7142857143px), 40px))"},
          ])}
          className={styles.cover}
        />
        <div className={styles.whyFade} aria-hidden="true" />
        <p data-sanity={editing("why.imageOverlay")} className={clsx(styles.handwritten, styles.whyHandwritten)}>
          {content.imageOverlay}
        </p>
        <Image
          src="/assets/icons/heart.svg"
          alt=""
          aria-hidden="true"
          width={20}
          height={20}
          className={styles.whyHeart}
        />
      </div>
      <div className={styles.whyCopy}>
        <p data-sanity={editing("why.eyebrow")} className={styles.eyebrow}>{content.eyebrow}</p>
        <h2 data-sanity={editing("why.title")} id="about-why-title" className={styles.heading}>
          {content.title}
        </h2>
        <p data-sanity={editing("why.body")} className={styles.body}>{content.body}</p>
        <ul className={styles.reasons}>
          {content.reasons.map((item, index) => (
            <li key={index}>
              <span className={styles.reasonIcon}>
                <Image
                  src={`/assets/icons/${item.icon}`}
                  alt=""
                  aria-hidden="true"
                  width={32}
                  height={32}
                />
              </span>
              <span>
                <strong data-sanity={editing(`why.reasons.${index}.title`)}>{item.title}</strong>
                <small data-sanity={editing(`why.reasons.${index}.description`)}>{item.description}</small>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Container>
    </section>
  );
}
