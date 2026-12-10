import {getImageProps, type ImageProps} from "next/image";
import {directImageSource, sanityResponsiveLoader} from "./loader";
import {boundedSrcSet} from "./boundedSrcSet";

/** Only plain sized images can use native responsive delivery without Next lifecycle behavior. */
export function canUseBoundedSrcSet(props: ImageProps) {
  return process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    process.env.NEXT_PUBLIC_OLA_BOUNDED_SRCSET === "1" &&
    typeof props.src === "string" && !!props.sizes &&
    !props.loader && !props.unoptimized && !props.priority && !props.preload &&
    (!props.placeholder || props.placeholder === "empty") &&
    !props.onLoad && !props.onError && !props.onLoadingComplete &&
    directImageSource(props.src) !== null;
}

/** Server-safe equivalent of the opt-in image component for native galleries. */
export function getResponsiveImageProps(props: ImageProps) {
  const direct = process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    !props.loader && !props.unoptimized && typeof props.src === "string" &&
    directImageSource(props.src) !== null;
  const result = getImageProps(direct ? {...props, loader: sanityResponsiveLoader} : props);
  if (canUseBoundedSrcSet(props) && typeof props.src === "string") {
    const bounded = boundedSrcSet(props.src);
    if (bounded) return {props: {...result.props, ...bounded}};
  }
  return result;
}
