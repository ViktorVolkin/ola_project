import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {requireCmsImage} from "@/content/sanity/image";
import type { BalloonsContent } from "@/content/types/balloons";
import { Container } from "@/components/shared/Container/Container";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import { BalloonsPhoto } from "../BalloonsPhoto/BalloonsPhoto";
import type {BalloonsImages} from "@/content/sanity/balloons";
import {BalloonsEditable, type BalloonsEditing} from "../balloonsEditing";
import styles from "./BalloonsCtaBlock.module.css";

export function BalloonsCtaBlock({
  content,
  actionLabel,
  images, editing, subject,
}: {
  content: BalloonsContent["cta"];
  actionLabel: string;
  images: BalloonsImages; editing: BalloonsEditing; subject: string;
}) {
  return (
    <section
      className={styles.section}
      aria-labelledby="balloons-cta-title"
      data-balloons-section="cta"
    >
      <Container className={styles.inner}>
        <div className={styles.copy}>
          <h2 className={styles.heading} id="balloons-cta-title">
            <BalloonsEditable attribute={editing("cta.title")}>{content.title}</BalloonsEditable>
          </h2>
          <p className={styles.body}><BalloonsEditable attribute={editing("cta.body")}>{content.body}</BalloonsEditable></p>
          <EnquiryLink subject={subject}><BalloonsEditable attribute={editing("labels.createGift")}>{actionLabel}</BalloonsEditable></EnquiryLink>
        </div>
      </Container>
      <BalloonsPhoto
        kind="cta"
        image={images.cta} annotation={editing("cta.photo", true)}
        alt={content.imageAlt}
        sizes={coverImageSizes(requireCmsImage(images.cta).src, [
          {media: "(min-width: 1280px)", width: "min(1920px, 100vw)", height: "480px"},
          {media: "(min-width: 640px)", width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(calc(clamp(220px, calc(3.676471vw + 206.764706px), 235px) + clamp(0px, calc(36.458333vw - 280px), 245px)) * 1.94893617)"},
          {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(clamp(220px, calc(3.676471vw + 206.764706px), 235px) + clamp(0px, calc(36.458333vw - 280px), 245px))"},
        ])}
        className={styles.photo}
      />
      <div className={styles.fade} aria-hidden="true" />
    </section>
  );
}
