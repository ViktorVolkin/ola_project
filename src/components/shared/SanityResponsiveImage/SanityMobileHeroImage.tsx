import {coverImageSizes} from "./coverImageSizes";
import type {ImageProps} from "next/image";
import {SanityResponsiveImage} from "./SanityResponsiveImage";
import {mobileHeroSources} from "./mobileHeroSources";

/** Limited opt-in pilot for the shared overlay Hero, not a general image component. */
export function SanityMobileHeroImage(props: ImageProps) {
  const enabled = process.env.NEXT_PUBLIC_OLA_HERO_CROP === "1" &&
    process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    !props.loader && !props.unoptimized && typeof props.src === "string";
  const sources = enabled && typeof props.src === "string"
    ? mobileHeroSources(
          props.src,
          typeof props.style?.objectPosition === "string"
            ? props.style.objectPosition
            : undefined
        ) : [];
  const sizes = typeof props.src === "string" ? coverImageSizes(props.src, [
    {media: "(min-width: 1200px)", width: "100vw", height: "600px"},
    {width: "calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))", height: "clamp(300px, 42vw, 430px)"},
  ]) : props.sizes;
  if (!sources.length) return <SanityResponsiveImage {...props} sizes={sizes} alt={props.alt} />;
  return (
    <picture>
      {sources.map(source => <source key={source.media} {...source} />)}
      {/* Do not preload the desktop fallback on mobile. Native picture selects first. */}
      <SanityResponsiveImage {...props} sizes={sizes} alt={props.alt} priority={false} preload={false} loading="eager" fetchPriority="high" />
    </picture>
  );
}
