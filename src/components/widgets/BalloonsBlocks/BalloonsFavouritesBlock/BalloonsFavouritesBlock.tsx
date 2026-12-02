import { VerticalCard } from "@/components/shared/VerticalCard";
import type { BalloonsContent } from "@/content/types/balloons";
import { Container } from "@/components/shared/Container/Container";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";
import { Link } from "@/i18n/navigation";
import { BalloonsPhoto } from "../BalloonsPhoto/BalloonsPhoto";
import type {BalloonsImages} from "@/content/sanity/balloons";
import {BalloonsEditable, type BalloonsEditing} from "../balloonsEditing";
import styles from "./BalloonsFavouritesBlock.module.css";

export function BalloonsFavouritesBlock({
  content,
  askLabel,

  setsSubject,
  images, editing,
  browseLabel,
}: {
  content: BalloonsContent["favourites"];
  askLabel: string;

  setsSubject: string;
  images: BalloonsImages; editing: BalloonsEditing;
  browseLabel: string;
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
              className={styles.card}
              captionClassName={styles.caption}
              image={
                <Link href={{pathname: "/catalog", query: {category: "balloons", collection: `balloons-favourite-${item.id}`}}} aria-label={`${browseLabel}: ${item.title}`}><BalloonsPhoto
                                kind={item.id}
                                image={images[item.id]} annotation={editing(`favourites.${item.id}.photo`, true)}
                                alt={item.imageAlt}
                                sizes="(min-width: 1280px) 302px, 50vw"
                                className={styles.photo}
                              /></Link>
              }
              title={
                <h3 className={styles.title}><Link href={{pathname: "/catalog", query: {category: "balloons", collection: `balloons-favourite-${item.id}`}}}><BalloonsEditable attribute={editing(`favourites.${item.id}.title`)}>{item.title}</BalloonsEditable></Link></h3>
              }
              action={
                <Link className={styles.enquire} href={{pathname: "/catalog", query: {category: "balloons", collection: `balloons-favourite-${item.id}`}}}>
                                  {browseLabel}
                                  <span className={styles.visuallyHidden}> — {item.title}</span>
                                </Link>
              }
            />
          ))}
        </ul>
      </Container>
    </section>
  );
}
