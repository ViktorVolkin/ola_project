import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { ActionLink } from "@/components/shared/ActionLink";
import {requireCmsImage} from "@/content/sanity/image";
import type { AboutContent } from "../types";
import type { AboutImages } from "@/content/sanity/about";
import { AboutEditable, type AboutEditing } from "../aboutEditing";
import styles from "./AboutStyleBlock.module.css";

type AboutStyleBlockProps = {
  content: AboutContent["style"];
  exploreLabel: string;
  images: AboutImages;
  editing: AboutEditing;
};

export function AboutStyleBlock({ content, exploreLabel, images, editing }: AboutStyleBlockProps) {
  return (
    <section className={styles.styleSection} aria-labelledby="about-style-title">
      <div className={styles.styleCopy}>
        <p data-sanity={editing("style.eyebrow")} className={styles.eyebrow}>
          {content.eyebrow}
        </p>
        <h2 data-sanity={editing("style.title")} id="about-style-title" className={styles.heading}>
          {content.title}
        </h2>
        <p data-sanity={editing("style.body")} className={styles.body}>
          {content.body}
        </p>
        <ActionLink href="/bouquets">
          <AboutEditable attribute={editing("labels.exploreBouquets")}>
            {exploreLabel}
          </AboutEditable>
        </ActionLink>
      </div>
      <div className={styles.stylePhotos}>
        {[0, 1, 2].map(index => (
          <div className={styles.stylePhoto} key={index}>
            <Image
              data-sanity={editing(`style.photo${index + 1}`, true)}
              style={
                images[`style${index}` as "style0" | "style1" | "style2"]
                  ? {
                      objectPosition:
                        images[`style${index}` as "style0" | "style1" | "style2"]?.position,
                    }
                  : undefined
              }
              src={requireCmsImage(images[`style${index}` as "style0" | "style1" | "style2"]).src}
              alt={content.imageAlts[index]}
              fill
              sizes={index === 2
                ? coverImageSizes(requireCmsImage(images[`style${index}` as "style0" | "style1" | "style2"]).src, [
                    {media: "(min-width: 1120px)", width: "calc((min(763px, calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(24px - clamp(0px, calc(3.571429vw - 27.428571px), 24px))) * 780 / 1440)) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)", height: "calc((min(763px, calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(24px - clamp(0px, calc(3.571429vw - 27.428571px), 24px))) * 780 / 1440)) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)"},
                    {media: "(min-width: 640px)", width: "calc((min(763px, calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)", height: "calc((min(763px, calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)"},
                    {width: "calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))", height: "calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))"},
                  ])
                : coverImageSizes(requireCmsImage(images[`style${index}` as "style0" | "style1" | "style2"]).src, [
                    {media: "(min-width: 1120px)", width: "calc((min(763px, calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(24px - clamp(0px, calc(3.571429vw - 27.428571px), 24px))) * 780 / 1440)) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)", height: "calc((min(763px, calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(24px - clamp(0px, calc(3.571429vw - 27.428571px), 24px))) * 780 / 1440)) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)"},
                    {media: "(min-width: 640px)", width: "calc((min(763px, calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)", height: "calc((min(763px, calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw))))) - 2 * calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 3)"},
                    {width: "calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 2)", height: "calc((calc(min(1920px, 100vw) - 2 * max(0px, min(clamp(20px, calc(7.142857vw - 22.857143px), 80px), calc(68.571429px - 4.761905vw)))) - calc(clamp(12px, calc(0.980392vw + 8.470588px), 16px) - clamp(0px, calc(1.190476vw - 9.142857px), 8px))) / 2)"},
                  ])}
              className={styles.cover}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
