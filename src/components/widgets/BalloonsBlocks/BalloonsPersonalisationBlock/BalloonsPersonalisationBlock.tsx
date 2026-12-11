import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {requireCmsImage} from "@/content/sanity/image";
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
            sizes={coverImageSizes(requireCmsImage(images.scene).src, [
              {media: "(min-width: 1280px)", width: "calc(540px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 85 / 185)", height: "calc(clamp(230px, calc(17.156863vw + 168.235294px), 300px) + clamp(0px, calc(17.857143vw - 137.142857px), 120px))"},
              {media: "(min-width: 1265px)", width: "calc(540px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 85 / 185)", height: "calc(calc(clamp(230px, calc(17.156863vw + 168.235294px), 300px) + clamp(0px, calc(17.857143vw - 137.142857px), 120px)) * 2.65666667)"},
              {media: "(min-width: 640px)", width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(calc(clamp(230px, calc(17.156863vw + 168.235294px), 300px) + clamp(0px, calc(17.857143vw - 137.142857px), 120px)) * 2.65666667)"},
              {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(clamp(230px, calc(17.156863vw + 168.235294px), 300px) + clamp(0px, calc(17.857143vw - 137.142857px), 120px))"},
            ])}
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
                      sizes={coverImageSizes(requireCmsImage(images[item.id]).src, [
                        {media: "(min-width: 1280px)", width: item.id === "teddy" ? "calc(min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 2)" : "min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4))", height: item.id === "teddy" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 2)" : "calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px))"},
                        {media: "(min-width: 1265px)", width: item.id === "teddy" ? "calc(min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 1.7260274)" : "min(146px, calc((calc(560px + (min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(0px, calc(1.190476vw - 9.142857px), 8px)) - 1100px) * 100 / 185) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4))", height: item.id === "teddy" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 2.54464286)" : item.id === "personalisation" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 1.44642857)" : "calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px))"},
                        {media: "(min-width: 640px)", width: item.id === "teddy" ? "calc(min(146px, calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4)) * 1.7260274)" : "min(146px, calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 3 * calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 4))", height: item.id === "teddy" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 2.54464286)" : item.id === "personalisation" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 1.44642857)" : "calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px))"},
                        {width: item.id === "teddy" ? "calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 2) * 1.52631579)" : "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - calc(clamp(16px, calc(1.960784vw + 8.941176px), 24px) + clamp(-16px, calc(-2.380952vw + 18.285714px), 0px))) / 2)", height: item.id === "teddy" ? "calc(calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px)) * 2.5)" : "calc(clamp(112px, calc(-0.980392vw + 119.529412px), 116px) + clamp(0px, calc(5.059524vw - 38.857143px), 34px))"},
                      ])}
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
