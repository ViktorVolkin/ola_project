import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import clsx from "clsx";
import { Container } from "@/components/shared/Container/Container";
import {SanityResponsiveImage} from "@/components/shared/SanityResponsiveImage/SanityResponsiveImage";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/shared/Icon";
import type { HomeServicesBlockProps } from "./HomeServicesBlock.types";
import { homeServices } from "@/content/editorial-layout";
import { requireCmsImage } from "@/content/sanity/image";
import styles from "./HomeServices.module.css";
import common from "../HomeCommon/HomeCommon.module.css";
import { cmsImageProps } from "../HomeCommon/cmsImageProps";
import { homeEditing } from "../HomeCommon/homeEditing";

export async function HomeServicesBlock({ content, label, images, sourcePaths }: HomeServicesBlockProps) {
  const field = await homeEditing(sourcePaths);
  const serviceImageGeometry = (wide: boolean) => [
    {media: "(min-width: 1200px)", width: "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 2 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 3)", height: "calc(calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - 2 * clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 3) / 1.6)"},
    {media: "(min-width: 600px)", width: wide ? "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))" : "calc((min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) - clamp(16px, calc(1.960784vw + 8.941176px), 24px)) / 2)", height: "230px"},
    {width: "min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px)))", height: "calc(min(1280px, calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))) * 3 / 4)"},
  ];
  return (
    <Container as="section" className={styles.services} aria-label={label}>
      {homeServices.map((service) => {
        const item = content[service.id];
        return (
          <Link
            key={service.id}
            data-sanity={field(`services.${service.id}.photo`, true)}
            href={service.href}
            className={clsx(styles.service, styles[service.id] ?? "")}
          >
            <div className={styles.servicePhoto}>
              <SanityResponsiveImage
                data-sanity={field(`services.${service.id}.photo`, true)}
                src={requireCmsImage(images?.[service.id]).src}
                {...cmsImageProps(images?.[service.id])}
                alt={item.alt}
                fill
                sizes={coverImageSizes(requireCmsImage(images?.[service.id]).src, serviceImageGeometry(service.id === "weddings"))}
                className={common.cover}
              />
            </div>
            <div className={styles.serviceFade} aria-hidden="true" />
            <div className={styles.serviceCaption}>
              <div>
                <h2 data-sanity={field(`services.${service.id}.title`)}>{item.title}</h2>
                <p data-sanity={field(`services.${service.id}.description`)}>{item.description}</p>
              </div>
              <span className={styles.serviceArrow}>
                <Icon name="arrow-up-right" />
              </span>
            </div>
          </Link>
        );
      })}
    </Container>
  );
}
