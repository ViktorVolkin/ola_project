import Image from "next/image";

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
                  <Image src={card.image.src} width={card.image.width} height={card.image.height} alt={card.image.alt} data-sanity={card.imageEdit} style={card.image.position ? {objectPosition: card.image.position} : undefined} className={styles.cover} sizes="(min-width: 1200px) 25vw, 50vw" />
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
