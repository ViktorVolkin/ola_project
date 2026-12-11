import type {ImageLoaderProps} from "next/image";

// Only the canonical image URLs emitted by content/sanity/image.ts.
// Do not forward arbitrary transformation parameters or change the asset identity.
const sourcePattern = /^https:\/\/cdn\.sanity\.io\/images\/zhn2ddaj\/staging\/([a-f0-9]{40})-([1-9]\d{0,4})x([1-9]\d{0,4})\.(jpg|png|webp)(?:\?([^#\s]+))?$/;

export function directImageSource(src: string) {
  const match = sourcePattern.exec(src);
  if (!match) return null;
  const url = new URL(src);
  const params = url.searchParams;
  for (const key of params.keys()) {
    if ((key !== "w" && key !== "rect") || params.getAll(key).length !== 1) return null;
  }
  const w = params.get("w");
  if (w !== null && !/^[1-9]\d{0,4}$/.test(w)) return null;
  const rect = params.get("rect");
  if (rect !== null) {
    if (!/^\d{1,5},\d{1,5},[1-9]\d{0,4},[1-9]\d{0,4}$/.test(rect)) return null;
    const [x, y, width, height] = rect.split(",").map(Number);
    if (x + width > Number(match[2]) || y + height > Number(match[3])) return null;
  }
  return {base: url.origin + url.pathname, rect};
}

/** Pilot quality is deliberately fixed at 85, independent of Next's default q=75. */
export function sanityResponsiveLoader({src, width}: ImageLoaderProps): string {
  const source = directImageSource(src);
  if (!source || !Number.isInteger(width) || width < 1 || width > 10000) {
    throw new Error("Invalid Sanity responsive image source");
  }
  const crop = source.rect === null ? "" : `rect=${source.rect}&`;
  return `${source.base}?${crop}w=${width}&fit=max&auto=format&q=85`;
}
