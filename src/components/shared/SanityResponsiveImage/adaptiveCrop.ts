import {directImageSource} from "./loader";

export type RatioRange = {
  minRatio: number;
  maxRatio: number;
};

/**
 * Remove only cover overflow invisible throughout
 * the entire permitted container ratio range.
 */
export function adaptiveCrop(
  src: string,
  range: RatioRange,
  position = "50% 50%",
): string {
  const source = directImageSource(src);

  const dims =
    /-(\d+)x(\d+)\.(?:jpg|png|webp)$/.exec(
      source?.base ?? "",
    );

  const focus =
    /^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(
      position,
    );

  if (
    !source ||
    !dims ||
    !focus ||
    Number(focus[1]) > 100 ||
    Number(focus[2]) > 100 ||
    !Number.isFinite(range.minRatio) ||
    !Number.isFinite(range.maxRatio) ||
    range.minRatio <= 0 ||
    range.maxRatio < range.minRatio
  ) return src;

  const [x, y, w, h] =
    source.rect?.split(",").map(Number) ??
    [0, 0, Number(dims[1]), Number(dims[2])];

  // Guard band for fractional layout and rounding.
  const width = Math.min(
    w,
    Math.ceil(h * range.maxRatio * 1.01),
  );

  const height = Math.min(
    h,
    Math.ceil(w / range.minRatio * 1.01),
  );

  if (width === w && height === h) return src;

  const left =
    x + Math.round((w - width) * Number(focus[1]) / 100);

  const top =
    y + Math.round((h - height) * Number(focus[2]) / 100);

  return `${source.base}?rect=${left},${top},${width},${height}`;
}
