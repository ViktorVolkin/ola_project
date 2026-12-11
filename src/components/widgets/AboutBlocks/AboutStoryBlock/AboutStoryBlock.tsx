import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {aboutBotanical} from "@/content/editorial-layout";
import {requireCmsImage} from "@/content/sanity/image";
import type { AboutContent } from "../types";
import type { CmsImage } from "@/content/sanity/image";
import type { AboutEditing } from "../aboutEditing";
import styles from "./AboutStoryBlock.module.css";

type AboutStoryBlockProps = {
  content: AboutContent["story"];
  image?: CmsImage;
  editing: AboutEditing;
};

export function AboutStoryBlock({ content, image, editing }: AboutStoryBlockProps) {
  return (
    <section id="our-story" className={styles.story} aria-labelledby="about-story-title">
      <div className={styles.storyPhoto}>
        <Image
          data-sanity={editing("story.photo", true)}
          style={image ? { objectPosition: image.position } : undefined}
          src={requireCmsImage(image).src}
          alt={content.imageAlt}
          fill
          sizes={coverImageSizes(requireCmsImage(image).src, [
            {media: "(min-width: 722px)", width: "calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(24px - clamp(0px, calc(3.571429vw - 27.428571px), 24px)) - clamp(0px, calc(7.142857vw - 54.857143px), 48px) - clamp(0px, calc(5.952381vw - 45.714286px), 40px)) / 2)", height: "calc(320px + clamp(0px, calc(16.6666666667vw - 128px), 112px))"},
            {width: "calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))", height: "calc(320px + clamp(0px, calc(16.6666666667vw - 128px), 112px))"},
          ])}
          className={styles.cover}
        />
      </div>
      <div className={styles.storyCopy}>
        <div className={styles.storyText}>
          <p data-sanity={editing("story.eyebrow")} className={styles.eyebrow}>
            {content.eyebrow}
          </p>
          <h2
            data-sanity={editing("story.title")}
            id="about-story-title"
            className={styles.heading}
          >
            {content.title}
          </h2>
          <div className={clsx(styles.body, styles.paragraphs)}>
            {content.paragraphs.map((paragraph, index) => (
              <p data-sanity={editing(`story.paragraphs.${index}`)} key={index}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
        <div className={styles.signatureRow}>
          <p
            data-sanity={editing("story.signature")}
            className={clsx(styles.handwritten, styles.signature)}
          >
            {content.signature}
          </p>
          <Image
            src={aboutBotanical}
            alt={content.botanicalAlt}
            width={108}
            height={264}
            sizes="calc(108px + clamp(0px, calc(13.6904761905vw - 105.1428571429px), 92px))"
            className={styles.botanical}
          />
        </div>
      </div>
    </section>
  );
}
