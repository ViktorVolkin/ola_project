import {directImageSource} from "./loader";

export type CoverSizeRule = {
  media?: string;
  width: string;
  height: string;
};

/**
 * Describe the effective width of a cover image,
 * including pixels needed to satisfy container height.
 *
 * DPR remains the browser's responsibility.
 */
export function coverImageSizes(
  src: string,
  rules: readonly CoverSizeRule[],
): string {
  const source =
    process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1"
      ? directImageSource(src)
      : null;

  const dimensions =
    /-(\d+)x(\d+)\.(?:jpg|png|webp)$/.exec(
      source?.base ?? "",
    );

  let ratio: number | null = null;

  if (source && dimensions) {
    const rect = source.rect?.split(",").map(Number);

    const width = rect
      ? rect[2]
      : Number(dimensions[1]);

    const height = rect
      ? rect[3]
      : Number(dimensions[2]);

    if (width > 0 && height > 0) {
      ratio = width / height;
    }
  }

  return rules.map(rule => {
    const width = ratio === null
      ? rule.width
      : `max(${rule.width}, calc(${rule.height} * ${ratio}))`;

    return rule.media
      ? `${rule.media} ${width}`
      : width;
  }).join(", ");
}
