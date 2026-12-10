import { VerticalCard } from "@/components/shared/VerticalCard";
import type { BalloonsContent } from "@/content/types/balloons";
import { Container } from "@/components/shared/Container/Container";
import { BalloonsPhoto } from "../BalloonsPhoto/BalloonsPhoto";
import type { BalloonsImages } from "@/content/sanity/balloons";
import { BalloonsEditable, type BalloonsEditing } from "../balloonsEditing";
import styles from "./BalloonsPersonalisationBlock.module.css";

export function BalloonsPersonalisationBlock({
  content,
  images,
  editing,
}: {
  content: BalloonsContent["personalisation"];
  images: BalloonsImages;
  editing: BalloonsEditing;
}) {
  return (
    <section
      className={styles.section}
      aria-labelledby="balloons-personalisation-title"
      data-balloons-section="personalisation"
    >
      <Container className={styles.inner}>
        <div className={styles.row}>
          <BalloonsPhoto
            kind="scene"
            image={images.scene}
            annotation={editing("personalisation.photo", true)}
            alt={content.imageAlt}
            sizes="(min-width: 1265px) calc(540px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 85 / 185), min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))"
            className={styles.scene}
          />
          <div className={styles.content}>
            <div className={styles.copy}>
              <p className={styles.eyebrow}>
                <BalloonsEditable attribute={editing("personalisation.eyebrow")}>
                  {content.eyebrow}
                </BalloonsEditable>
              </p>
              <h2 className={styles.heading} id="balloons-personalisation-title">
                <BalloonsEditable attribute={editing("personalisation.title")}>
                  {content.title}
                </BalloonsEditable>
              </h2>
              <p className={styles.body}>
                <BalloonsEditable attribute={editing("personalisation.body")}>
                  {content.body}
                </BalloonsEditable>
              </p>
            </div>
            <ul className={styles.extras}>
              {content.extras.map((item) => (
                <VerticalCard
                  key={item.id}
                  className={styles.extra}
                  image={
                    <BalloonsPhoto
                      kind={item.id}
                      image={images[item.id]}
                      annotation={editing(`personalisation.${item.id}.photo`, true)}
                      alt={item.imageAlt}
                      sizes={item.id === "teddy" ? "(min-width: 1280px) calc(min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 2), (min-width: 1265px) calc(min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 1.7260274), (min-width: 640px) calc(min(146px, calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 1.7260274), calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 2) * 1.52631579)" : "(min-width: 1265px) min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)), (min-width: 640px) min(146px, calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)), calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 2)"}
                      className={styles.extraPhoto}
                    />
                  }
                  title={
                    <p className={styles.extraLabel}>
                      <BalloonsEditable attribute={editing(`personalisation.${item.id}.title`)}>
                        {item.title}
                      </BalloonsEditable>
                    </p>
                  }
                />
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
