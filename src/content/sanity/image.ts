import imageUrlBuilder from "@sanity/image-url";
import type {SanityImageCrop, SanityImageHotspot} from "@sanity/image-url/lib/types/types";

type Obj = Record<string, unknown>;
const object = (value: unknown): Obj | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as Obj : null;
type CanonicalImage = {asset: {_ref: string}; crop?: SanityImageCrop; hotspot?: SanityImageHotspot};
export type CmsImage = {src: string; position: string};
/** Fail closed at presentation boundaries too; never substitute a local photo. */
export function requireCmsImage(image: CmsImage | undefined): CmsImage {
  if (!image) throw new Error("CMS content is unavailable");
  return image;
}

/** Canonical refs only: do not forward ambiguous/untrusted metadata to the SDK. */
function canonicalImage(value: unknown): CanonicalImage | null {
  const input = object(value);
  if (!input) return null;
  const asset = object(input.asset);
  if (!asset || "_ref" in input || "_id" in input || "url" in asset) return null;
  const crop = object(input.crop), hotspot = object(input.hotspot);
  const bounded = (entry: Obj, keys: string[]) => keys.every(key =>
    typeof entry[key] === "number" && Number.isFinite(entry[key]) &&
    (entry[key] as number) >= 0 && (entry[key] as number) <= 1);
  if (input.crop !== undefined && (!crop || !bounded(crop, ["top", "bottom", "left", "right"]) ||
    (crop.left as number) + (crop.right as number) >= 1 ||
    (crop.top as number) + (crop.bottom as number) >= 1)) return null;
  if (input.hotspot !== undefined && (!hotspot || !bounded(hotspot, ["x", "y", "width", "height"]) ||
    hotspot.width === 0 || hotspot.height === 0)) return null;
  const ref = asset._ref;
  if (typeof ref !== "string" || !/^image-([a-f0-9]{40})-([1-9]\d{0,4})x([1-9]\d{0,4})-(jpg|png|webp)$/.test(ref)) return null;
  return {
    asset: {_ref: ref},
    ...(crop ? {crop: {top: crop.top as number, bottom: crop.bottom as number, left: crop.left as number, right: crop.right as number}} : {}),
    ...(hotspot ? {hotspot: {x: hotspot.x as number, y: hotspot.y as number, width: hotspot.width as number, height: hotspot.height as number}} : {}),
  };
}
function buildImageUrl(source: CanonicalImage, width: number): string | null {
  try {
    const url = imageUrlBuilder({projectId: "zhn2ddaj", dataset: "production"}).image(source).width(width).url();
    const rect = new URL(url).searchParams.get("rect")?.split(",").map(Number);
    return rect && (rect[2] < 1 || rect[3] < 1) ? null : url;
  } catch { return null; }
}
export function imageUrl(value: unknown, width = 1920): string | null {
  const source = canonicalImage(value);
  return source ? buildImageUrl(source, width) : null;
}
/** Preserve the editor crop and normalize CSS cover focus to its actual pixel rect. */
export function imagePresentation(value: unknown): CmsImage | null {
  const source = canonicalImage(value);
  if (!source) return null;
  const src = buildImageUrl(source, 1920);
  if (!src) return null;
  const size = /-(\d+)x(\d+)-/.exec(source.asset._ref);
  if (!size) return null;
  const width = Number(size[1]), height = Number(size[2]);
  const rect = new URL(src).searchParams.get("rect")?.split(",").map(Number) ?? [0, 0, width, height];
  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const x = clamp(((Number(source.hotspot?.x ?? 0.5) * width - rect[0]) / rect[2]) * 100);
  const y = clamp(((Number(source.hotspot?.y ?? 0.5) * height - rect[1]) / rect[3]) * 100);
  return {src, position: `${x}% ${y}%`};
}
