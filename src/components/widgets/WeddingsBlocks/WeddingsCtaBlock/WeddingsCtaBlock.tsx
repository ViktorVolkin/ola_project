import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { WeddingsEditable, type WeddingsEditing } from "../WeddingsCommon/weddingsEditing";
import type { CmsImage } from "@/content/sanity/image";

import {requireCmsImage} from "@/content/sanity/image";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import type { WeddingsCtaBlockProps } from "./WeddingsCtaBlock.types";
import { CTA_TITLE_ID } from "../WeddingsCommon/WeddingsCommon.constants";
import styles from "./WeddingsCtaBlock.module.css";

export function WeddingsCtaBlock({ content, contactLabel, eventSubject, image, editing }: WeddingsCtaBlockProps & {image?: CmsImage; editing: WeddingsEditing}) {
  return (
    <section className={styles.section} aria-labelledby={CTA_TITLE_ID} data-weddings-section="cta">
      <div className={styles.panel}>
        <p data-sanity={editing("cta.eyebrow")} className={styles.eyebrow}>{content.eyebrow}</p>
        <h2 data-sanity={editing("cta.title")} className={styles.heading} id={CTA_TITLE_ID}>
          {content.title}
        </h2>
        <p data-sanity={editing("cta.body")} className={styles.body}>{content.body}</p>
        <EnquiryLink variant="light" subject={eventSubject}>
          <WeddingsEditable attribute={editing("labels.contactWhatsapp")}>{contactLabel}</WeddingsEditable>
        </EnquiryLink>
        <p data-sanity={editing("cta.handwritten")} className={styles.handwritten} aria-hidden="true">
          {content.handwritten}
        </p>
      </div>
      <div className={styles.photo}>
        <Image
          data-sanity={editing("categories.weddings.photo", true)}
          style={image ? {objectPosition: image.position} : undefined}
          src={requireCmsImage(image).src}
          alt={content.imageAlt}
          fill
          sizes={coverImageSizes(requireCmsImage(image).src, [
            {media: "(min-width: 640px)", width: "calc(min(1920px, 100vw) / 2 + clamp(0px, calc(8.928571vw - 68.571429px), 60px))", height: "calc(560px + clamp(0px, calc(11.9047619048vw - 91.4285714286px), 80px))"},
            {width: "100vw", height: "calc(100vw * 460 / 360)"},
          ])}
          className={styles.cover}
        />
      </div>
    </section>
  );
}
