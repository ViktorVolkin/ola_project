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
  if (!sources.length) return <SanityResponsiveImage {...props} alt={props.alt} />;
  return (
    <picture>
      {sources.map(source => <source key={source.media} {...source} />)}
      {/* Do not preload the desktop fallback on mobile. Native picture selects first. */}
      <SanityResponsiveImage {...props} alt={props.alt} priority={false} preload={false} loading="eager" fetchPriority="high" />
    </picture>
  );
}
