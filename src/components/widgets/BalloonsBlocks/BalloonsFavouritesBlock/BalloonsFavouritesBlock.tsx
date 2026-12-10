import {editorialCollectionHref} from "@/content/catalogCollections";
import { VerticalCard } from "@/components/shared/VerticalCard";
import type { BalloonsContent } from "@/content/types/balloons";
import { Container } from "@/components/shared/Container/Container";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";

import { BalloonsPhoto } from "../BalloonsPhoto/BalloonsPhoto";
import type {BalloonsImages} from "@/content/sanity/balloons";
import {BalloonsEditable, type BalloonsEditing} from "../balloonsEditing";
import styles from "./BalloonsFavouritesBlock.module.css";

export function BalloonsFavouritesBlock({
  content,
  askLabel,

  setsSubject,
  images, editing,

}: {
  content: BalloonsContent["favourites"];
  askLabel: string;

  setsSubject: string;
  images: BalloonsImages; editing: BalloonsEditing;

}) {
  return (
    <section
      id="our-favourites"
      className={styles.section}
      aria-labelledby="balloons-favourites-title"
      data-balloons-section="favourites"
    >
      <Container className={styles.inner}>
        <div className={styles.headingRow}>
          <div className={styles.titleStack}>
            <p className={styles.eyebrow}><BalloonsEditable attribute={editing("favourites.eyebrow")}>{content.eyebrow}</BalloonsEditable></p>
            <h2 id="balloons-favourites-title" className={styles.heading}>
              <BalloonsEditable attribute={editing("favourites.title")}>{content.title}</BalloonsEditable>
            </h2>
          </div>
          <EnquiryLink
            variant="text"
            className={styles.ask}
            subject={setsSubject}
          >
            <BalloonsEditable attribute={editing("labels.askSets")}>{askLabel}</BalloonsEditable>
          </EnquiryLink>
        </div>
        <ul className={styles.grid}>
          {content.items.map((item) => (
            <VerticalCard
              key={item.id}
              href={editorialCollectionHref(`balloons-favourite-${item.id}`)}
              linkLabel={item.title}
              className={styles.card}
              captionClassName={styles.caption}
              image={
                <BalloonsPhoto
                                kind={item.id}
                                image={images[item.id]} annotation={editing(`favourites.${item.id}.photo`, true)}
                                alt={item.imageAlt}
                                sizes={({ birthday: "(min-width: 1280px) calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 4), (min-width: 640px) calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2) * 1.47352941), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)", blush: "(min-width: 1280px) calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 4), (min-width: 640px) calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2) * 1.47941176), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)", colourful: "(min-width: 1280px) calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 4), (min-width: 640px) calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2) * 1.27058824), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)", neutral: "(min-width: 1280px) calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 4), (min-width: 640px) calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2) * 1.18823529), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)" } as Record<string, string>)[item.id] ?? "(min-width: 1280px) 302px, 50vw"}
                                className={styles.photo}
                              />
              }
              title={
                <h3 className={styles.title}><BalloonsEditable attribute={editing(`favourites.${item.id}.title`)}>{item.title}</BalloonsEditable></h3>
              }

            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
