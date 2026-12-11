import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import { Container } from "@/components/shared/Container/Container";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import {requireCmsImage} from "@/content/sanity/image";
import type { AboutContent } from "../types";
import type { CmsImage } from "@/content/sanity/image";
import { AboutEditable, type AboutEditing } from "../aboutEditing";
import styles from "./AboutCtaBlock.module.css";

type AboutCtaBlockProps = {
  content: AboutContent["cta"];
  messageLabel: string;
  image?: CmsImage;
  editing: AboutEditing;
};

export function AboutCtaBlock({ content, messageLabel, image, editing }: AboutCtaBlockProps) {
  return (
    <section className={styles.cta} aria-labelledby="about-cta-title">
      <div className={styles.ctaPhoto}>
        <Image
          data-sanity={editing("cta.photo", true)}
          style={image ? { objectPosition: image.position } : undefined}
          src={requireCmsImage(image).src}
          alt={content.imageAlt}
          fill
          sizes={coverImageSizes(requireCmsImage(image).src, [
            {media: "(max-width: 639px)", width: "100vw", height: "100vw"},
            {width: "100vw", height: "420px"},
          ])}
          className={styles.cover}
        />
        <div className={styles.ctaFade} aria-hidden="true" />
        <p
          data-sanity={editing("cta.imageOverlay")}
          className={clsx(styles.handwritten, styles.ctaHandwritten)}
        >
          {content.imageOverlay}
        </p>
        <Image
          src="/assets/icons/heart.svg"
          alt=""
          aria-hidden="true"
          width={64}
          height={64}
        />
      </div>
      <Container className={styles.content}>
        <div className={styles.ctaCopy}>
          <p data-sanity={editing("cta.eyebrow")} className={styles.eyebrow}>
            {content.eyebrow}
          </p>
          <h2 data-sanity={editing("cta.title")} id="about-cta-title" className={styles.heading}>
            {content.title}
          </h2>
          <p data-sanity={editing("cta.body")} className={styles.body}>
            {content.body}
          </p>
          <EnquiryLink variant="light">
            <AboutEditable attribute={editing("labels.messageUs")}>{messageLabel}</AboutEditable>
          </EnquiryLink>
        </div>
      </Container>
    </section>
  );
}
