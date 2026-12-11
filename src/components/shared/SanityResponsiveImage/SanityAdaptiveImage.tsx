import type {ImageProps} from "next/image";
import {SanityResponsiveImage} from "./SanityResponsiveImage";
import {
  adaptiveSources,
  type AdaptiveGeometryRule,
} from "./adaptiveSources";

type AdaptiveImageProps = ImageProps & {
  geometry: readonly AdaptiveGeometryRule[];
  focus?: string;
};

export function SanityAdaptiveImage({
  geometry,
  focus = "50% 50%",
  ...props
}: AdaptiveImageProps) {
  const enabled =
    process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    process.env.NEXT_PUBLIC_OLA_BOUNDED_SRCSET === "1" &&
    !props.loader &&
    !props.unoptimized &&
    typeof props.src === "string";

  const sources =
    enabled && typeof props.src === "string"
      ? adaptiveSources(props.src, geometry, focus)
      : [];

  if (!sources.length) {
    return <SanityResponsiveImage {...props} alt={props.alt} />;
  }

  const eager = props.priority || props.preload;

  return (
    <picture>
      {sources.map(source => (
        <source key={source.media} {...source} />
      ))}
      <SanityResponsiveImage
        {...props}
        alt={props.alt}
        priority={false}
        preload={false}
        loading={eager ? "eager" : props.loading}
        fetchPriority={eager ? "high" : props.fetchPriority}
      />
    </picture>
  );
}
