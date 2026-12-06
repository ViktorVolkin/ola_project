import clsx from "clsx";
import { Container } from "@/components/shared/Container/Container";
import Image from "next/image";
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
  const serviceImageSizes =
    "(min-width: 1440px) 411px, (min-width: 1200px) calc((100vw - 208px) / 3), (min-width: 600px) calc((100vw - 88px) / 2), calc(100vw - 40px)";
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
              <Image
                data-sanity={field(`services.${service.id}.photo`, true)}
                src={requireCmsImage(images?.[service.id]).src}
                {...cmsImageProps(images?.[service.id])}
                alt={item.alt}
                fill
                sizes={
                  service.id === "weddings"
                    ? "(min-width: 1200px) 33vw, (min-width: 600px) calc(100vw - 64px), calc(100vw - 40px)"
                    : serviceImageSizes
                }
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
