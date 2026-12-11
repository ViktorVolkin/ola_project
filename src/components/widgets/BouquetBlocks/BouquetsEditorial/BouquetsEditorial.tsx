import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import {SanityResponsiveImage as Image} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import type { ReactNode } from "react";
import styles from "./BouquetsEditorial.module.css";


const editorialWidth =
  "min(1280px, calc(100vw - 2 * (clamp(20px, calc(2.941176vw + 9.411765px), 32px) + clamp(0px, calc(7.142857vw - 54.857143px), 48px))))";

const customDesktopWidth =
  `calc((${editorialWidth} - 32px) * 816 / 1248)`;

const seasonDesktopWidth =
  `calc((${editorialWidth} - 32px) * 816 / 4992)`;

const seasonTabletWidth =
  `calc((${editorialWidth} - 48px) / 4)`;

const seasonMobileWidth =
  `calc((${editorialWidth} - 16px) / 2)`;

const customImageGeometry = [
  {
    media: "(min-width: 1100px)",
    width: customDesktopWidth,
    height: `calc(${customDesktopWidth} * 400 / 816)`,
  },
  {
    media: "(min-width: 640px)",
    width: editorialWidth,
    height: `calc(${editorialWidth} * 380 / 704)`,
  },
  {
    width: editorialWidth,
    height: `calc(${editorialWidth} * 300 / 320)`,
  },
];

const seasonImageGeometry = [
  {
    media: "(min-width: 1100px)",
    width: seasonDesktopWidth,
    height: `calc(${seasonDesktopWidth} * 200 / 204)`,
  },
  {
    media: "(min-width: 640px)",
    width: seasonTabletWidth,
    height: `calc(${seasonTabletWidth} * 184 / 164)`,
  },
  {
    width: seasonMobileWidth,
    height: `calc(${seasonMobileWidth} * 180 / 152)`,
  },
];

type EditorialImage = { src: string; alt: string; width: number; height: number; position?: string };
type EditorialCopy = { eyebrow: string; title: string; body: string; eyebrowEdit?: string; titleEdit?: string; bodyEdit?: string; imageEdit?: string };

export function BouquetsEditorial({ custom, seasonal }: {
  custom: EditorialCopy & { action: ReactNode; image: EditorialImage; actionEdit?: string };
  seasonal: EditorialCopy & { items: readonly {label: string; labelEdit?: string; image: EditorialImage; imageEdit?: string}[] };
}) {
  return (
    <>
      <section className={clsx(styles.section, styles.customSection)} aria-labelledby="bouquets-custom-title" data-bouquets-section="custom">
        <div className={styles.customBand}>
          <div className={styles.copy}>
            <p className={styles.eyebrow} data-sanity={custom.eyebrowEdit}>{custom.eyebrow}</p>
            <h2 className={styles.heading} id="bouquets-custom-title" data-sanity={custom.titleEdit}>{custom.title}</h2>
            <p className={styles.body} data-sanity={custom.bodyEdit}>{custom.body}</p>
            <div className={styles.action} data-sanity={custom.actionEdit}>{custom.action}</div>
          </div>
          <div className={styles.customPhoto}>
            <Image src={custom.image.src} width={custom.image.width} height={custom.image.height} alt={custom.image.alt} data-sanity={custom.imageEdit} style={custom.image.position ? {objectPosition: custom.image.position} : undefined} className={styles.customImage} sizes={coverImageSizes(custom.image.src, customImageGeometry)} />
          </div>
        </div>
      </section>
      <section className={styles.section} aria-labelledby="bouquets-seasonal-title" data-bouquets-section="seasonal">
        <div className={styles.seasonalBand}>
          <div className={styles.copy}>
            <p className={styles.eyebrow} data-sanity={seasonal.eyebrowEdit}>{seasonal.eyebrow}</p>
            <h2 className={styles.heading} id="bouquets-seasonal-title" data-sanity={seasonal.titleEdit}>{seasonal.title}</h2>
            <p className={styles.body} data-sanity={seasonal.bodyEdit}>{seasonal.body}</p>
          </div>
          <ul className={styles.seasons}>
            {seasonal.items.map((item, index) => (
              <li className={styles.season} key={index}>
                <div className={styles.crop}>
                  <div className={styles.mask}>
                    <Image src={item.image.src} width={item.image.width} height={item.image.height} alt="" data-sanity={item.imageEdit} style={item.image.position ? {objectPosition: item.image.position} : undefined} className={styles.seasonPhoto} sizes={coverImageSizes(item.image.src, seasonImageGeometry)} />
                  </div>
                </div>
                <span className={styles.caption} data-sanity={item.labelEdit}>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
