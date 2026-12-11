import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";

import {Container} from "@/components/shared/Container/Container";

import {editorialCollectionHref, type CollectionId} from "@/content/catalogCollections";
import {EditorialCard} from "@/components/shared/EditorialCard/EditorialCard";
import styles from "./BouquetsInspiration.module.css";

type ImageData = {src: string; alt: string; width: number; height: number; position?: string};

type BouquetsInspirationProps = {
  heading: string;

  cards: readonly {id: CollectionId; title: string; image: ImageData; titleEdit?: string; imageEdit?: string}[];

  headingEdit?: string;

};

export function BouquetsInspiration({heading, cards, headingEdit}: BouquetsInspirationProps) {
  return (
    <section id="bouquet-inspiration" tabIndex={-1} className={styles.section} aria-labelledby="bouquet-inspiration-heading">
      <Container>

        <div className={styles.inspiration}>
          <h2 id="bouquet-inspiration-heading" className={styles.heading} data-sanity={headingEdit}>{heading}</h2>

          <div className={styles.grid}>
            {cards.map(card => (
              <EditorialCard key={card.id} id={card.id} tabIndex={-1} className={styles.card} photoClassName={styles.photo} captionClassName={styles.caption} href={editorialCollectionHref(card.id)} linkLabel={card.title}
                media={
                  <Image src={card.image.src} width={card.image.width} height={card.image.height} alt={card.image.alt} data-sanity={card.imageEdit} style={card.image.position ? {objectPosition: card.image.position} : undefined} className={styles.cover} sizes={coverImageSizes(card.image.src, [
                    {media: "(min-width: 1200px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * clamp(16px, 3.125vw, 24px)) / 4 - 2px)", height: "calc(clamp(200px, calc(49.0196vw + 23.5294px), 400px) - clamp(0px, calc(5.9524vw - 45.7143px), 40px))"},
                    {width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, 3.125vw, 24px)) / 2 - 2px)", height: "calc(clamp(200px, calc(49.0196vw + 23.5294px), 400px) - clamp(0px, calc(5.9524vw - 45.7143px), 40px))"},
                  ])} />
                }
                title={<h3 className={styles.title} data-sanity={card.titleEdit}>{card.title}</h3>}
              />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
