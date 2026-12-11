"use client";

import Image, {type ImageProps} from "next/image";
import {canUseBoundedSrcSet, getResponsiveImageProps} from "./getResponsiveImageProps";
import {directImageSource, sanityResponsiveLoader} from "./loader";

/** Opt-in pilot; unsupported or local sources keep the existing Next.js behavior. */
export function SanityResponsiveImage(props: ImageProps) {
  if (canUseBoundedSrcSet(props)) {
    const {props: nativeProps} = getResponsiveImageProps(props);
    // eslint-disable-next-line @next/next/no-img-element -- native width descriptors are bounded by the CDN crop
    return <img {...nativeProps} alt={props.alt} />;
  }
  const direct = process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    typeof props.src === "string" && directImageSource(props.src) !== null;
  return direct ? <Image {...props} alt={props.alt} loader={sanityResponsiveLoader} /> : <Image {...props} alt={props.alt} />;
}
