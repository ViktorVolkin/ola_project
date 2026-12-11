import {adaptiveCrop, type RatioRange} from "./adaptiveCrop";
import {boundedSrcSet} from "./boundedSrcSet";
import {coverImageSizes} from "./coverImageSizes";

export type AdaptiveGeometryRule = RatioRange & {
  media: string;
  width: string;
  height: string;
};

export function adaptiveSources(
  src: string,
  rules: readonly AdaptiveGeometryRule[],
  position = "50% 50%",
) {
  return rules.flatMap(rule => {
    const cropped = adaptiveCrop(src, rule, position);
    const bounded = boundedSrcSet(cropped);

    if (!bounded) return [];

    return [{
      media: rule.media,
      sizes: coverImageSizes(cropped, [{
        width: rule.width,
        height: rule.height,
      }]),
      srcSet: bounded.srcSet,
    }];
  });
}
