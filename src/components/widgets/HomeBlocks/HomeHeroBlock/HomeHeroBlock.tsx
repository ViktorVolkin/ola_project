import {SanityAdaptiveImage} from "@/components/shared/SanityResponsiveImage/SanityAdaptiveImage";
import {coverImageSizes} from "@/components/shared/SanityResponsiveImage/coverImageSizes";
import {homeHeroGeometry, heroHeight, homeContentWidth} from "../adaptiveGeometry";
import Image from "next/image";
import { Hero } from "@/components/shared/Hero/Hero";
import { ActionLink } from "@/components/shared/ActionLink";
import { EnquiryLink } from "@/components/widgets/EnquiryLink/EnquiryLink";

import {requireCmsImage} from "@/content/sanity/image";
import type { HomeHeroBlockProps } from "./HomeHeroBlock.types";
import { cmsImageProps } from "../HomeCommon/cmsImageProps";
import { homeHeadingIds } from "../HomeCommon/headingIds";
import { homeEditing, HomeEditable } from "../HomeCommon/homeEditing";

export async function HomeHeroBlock({
  content,
  shopLabel,
  chooseLabel,
  images,
}: HomeHeroBlockProps) {
  const field = await homeEditing();

  return (
    <Hero
      variant="overlay"
      titleId={homeHeadingIds.hero}
      title={content.title}
      eyebrow={content.eyebrow}
      description={content.description}
      handwritten={content.handwritten}
      annotations={{
        section: field("hero.photo", true),
        eyebrow: field("hero.eyebrow"),
        title: field("hero.title"),
        description: field("hero.description"),
        handwritten: field("hero.handwritten"),
      }}
      image={
        <SanityAdaptiveImage
          data-sanity={field("hero.photo", true)}
          src={requireCmsImage(images?.hero).src}
          geometry={homeHeroGeometry}
          focus={images?.hero?.position}
          {...cmsImageProps(images?.hero)}
          style={{...cmsImageProps(images?.hero).style, objectPosition: images?.hero?.position}}
          alt={content.alt}
          fill
          sizes={coverImageSizes(requireCmsImage(images?.hero).src, [
            {media: "(min-width: 1200px)", width: "100vw", height: "720px"},
            {width: homeContentWidth, height: heroHeight},
          ])}
          priority
        />
      }
      actions={
        <>
          <ActionLink href="/bouquets">
            <HomeEditable path="labels.shopBouquets">{shopLabel}</HomeEditable>
          </ActionLink>

          <EnquiryLink variant="secondary">
            <HomeEditable path="labels.letOlaChoose">{chooseLabel}</HomeEditable>
          </EnquiryLink>
        </>
      }
      heart={<Image src="/assets/icons/heart.svg" alt="" width={64} height={64} />}
    />
  );
}
