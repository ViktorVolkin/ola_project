import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { WeddingsEditable, type WeddingsEditing } from "../WeddingsCommon/weddingsEditing";
import type { WeddingsImages } from "@/content/sanity/weddings";

import {requireCmsImage} from "@/content/sanity/image";
import { Container } from "@/components/shared/Container/Container";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import type { WeddingsInspirationBlockProps } from "./WeddingsInspirationBlock.types";
import { INSPIRATION_TITLE_ID } from "../WeddingsCommon/WeddingsCommon.constants";
import styles from "./WeddingsInspirationBlock.module.css";

export function WeddingsInspirationBlock({
  content,
  discussLabel,
  eventSubject,
  images,
  editing,
}: WeddingsInspirationBlockProps & {images: WeddingsImages; editing: WeddingsEditing}) {
  return (
    <section
      className={styles.section}
      aria-labelledby={INSPIRATION_TITLE_ID}
      data-weddings-section="inspiration"
    >
      <Container className={styles.inner}>
        <p data-sanity={editing("inspiration.eyebrow")} className={styles.eyebrow}>{content.eyebrow}</p>
        <h2 data-sanity={editing("inspiration.title")} className={styles.heading} id={INSPIRATION_TITLE_ID}>
          {content.title}
        </h2>
        <div className={styles.grid}>
          {content.items.map((item) => (
            <figure key={item.id}>
              <div className={styles.photo}>
                <Image
                  data-sanity={editing(`inspiration.${item.id}.photo`, true)}
                  style={images[item.id] ? {objectPosition: images[item.id]?.position} : undefined}
                  src={requireCmsImage(images[item.id]).src}
                  alt={item.imageAlt}
                  fill
                  sizes={coverImageSizes(requireCmsImage(images[item.id]).src, [
            {media: "(min-width: 1280px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 72px) / 4)", height: "clamp(210px, calc(231.4285714286px - 1.4880952381vw), 220px)"},
            {media: "(min-width: 640px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 24px) / 2)", height: "clamp(210px, calc(231.4285714286px - 1.4880952381vw), 220px)"},
            {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "clamp(210px, calc(231.4285714286px - 1.4880952381vw), 220px)"},
          ])}
                  className={styles.cover}
                />
              </div>
              <figcaption data-sanity={editing(`inspiration.${item.id}.caption`)} className={styles.caption}>{item.caption}</figcaption>
            </figure>
          ))}
        </div>
        <EnquiryLink variant="secondary" subject={eventSubject}>
          <WeddingsEditable attribute={editing("labels.discussEvent")}>{discussLabel}</WeddingsEditable>
        </EnquiryLink>
      </Container>
    </section>
  );
}
