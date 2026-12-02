import Image from "next/image";
import {Link} from "@/i18n/navigation";
import {Container} from "@/components/shared/Container/Container";
import {Icon} from "@/components/shared/Icon";
import {EditorialCard} from "@/components/shared/EditorialCard/EditorialCard";
import styles from "./BouquetsInspiration.module.css";

type ImageData = {src: string; alt: string; width: number; height: number; position?: string};

type BouquetsInspirationProps = {
  heading: string;

  cards: readonly {id: string; title: string; image: ImageData; actionLabel: string; titleEdit?: string; imageEdit?: string; actionEdit?: string}[];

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
              <EditorialCard key={card.id} id={card.id} tabIndex={-1} className={styles.card} photoClassName={styles.photo} captionClassName={styles.caption}
                media={
                  <Link href={{pathname: "/catalog", query: {category: "bouquets", collection: card.id}}} aria-label={`${card.actionLabel}: ${card.title}`}><Image src={card.image.src} width={card.image.width} height={card.image.height} alt={card.image.alt} data-sanity={card.imageEdit} style={card.image.position ? {objectPosition: card.image.position} : undefined} className={styles.cover} sizes="(min-width: 1200px) 25vw, 50vw" /></Link>
                }
                title={<h3 className={styles.title} data-sanity={card.titleEdit}><Link href={{pathname: "/catalog", query: {category: "bouquets", collection: card.id}}}>{card.title}</Link></h3>}
                action={
                  <Link className={styles.action} href={{pathname: "/catalog", query: {category: "bouquets", collection: card.id}}}>
                    {card.actionLabel}<Icon name="arrow-right" />
                  </Link>
                }
              />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
