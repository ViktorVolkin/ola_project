import clsx from "clsx";
import {SanityAdaptiveImage} from "@/components/shared/SanityResponsiveImage/SanityAdaptiveImage";
import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {homeEventsGeometry, eventsHeight, homeContentWidth} from "../adaptiveGeometry";
import { Container } from "@/components/shared/Container/Container";
import { ActionLink } from "@/components/shared/ActionLink";
import {requireCmsImage} from "@/content/sanity/image";
import type { HomeEventsBlockProps } from "./HomeEventsBlock.types";
import styles from "./HomeEvents.module.css";
import common from "../HomeCommon/HomeCommon.module.css";
import {cmsImageProps} from "../HomeCommon/cmsImageProps";
import { homeHeadingIds } from "../HomeCommon/headingIds";
import {homeEditing, HomeEditable} from "../HomeCommon/homeEditing";

export async function HomeEventsBlock({ content, exploreLabel, images }: HomeEventsBlockProps) {
  const field = await homeEditing();
  return (
    <section data-sanity={field("events.photo", true)} className={styles.events} aria-labelledby={homeHeadingIds.events}>
      <Container>
        <div className={clsx(common.editorial, styles.eventsCopy)}>
          <p data-sanity={field("events.eyebrow")} className={common.eyebrow}>{content.eyebrow}</p>
          <h2 data-sanity={field("events.title")} id={homeHeadingIds.events} className={common.heading}>
            {content.title}
          </h2>
          <p data-sanity={field("events.description")} className={clsx(common.body, styles.eventsBody)}>{content.description}</p>
          <ActionLink href="/weddings-events" variant="secondary">
            <HomeEditable path="labels.exploreEvents">{exploreLabel}</HomeEditable>
          </ActionLink>
        </div>
      </Container>
      <div className={styles.eventsPhoto}>
        <SanityAdaptiveImage
          data-sanity={field("events.photo", true)}
          src={requireCmsImage(images?.events).src}
          geometry={homeEventsGeometry}
          focus={images?.events?.position}
          {...cmsImageProps(images?.events)}
          alt={content.alt}
          fill
          sizes={coverImageSizes(requireCmsImage(images?.events).src, [
            {media: "(min-width: 1200px)", width: "100vw", height: "480px"},
            {width: homeContentWidth, height: eventsHeight},
          ])}
          className={common.cover}
        />
        <div className={styles.eventsFade} aria-hidden="true" />
      </div>
    </section>
  );
}
