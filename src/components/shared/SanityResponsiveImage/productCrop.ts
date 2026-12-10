import {directImageSource} from "./loader";

/** Keep the editor crop and percentage focus; remove only invisible cover overflow. */
export function cropProductImage(src: string, position = "50% 50%"): string {
  const source = directImageSource(src);
  const dims = /-(\d+)x(\d+)\.(?:jpg|png|webp)$/.exec(source?.base ?? "");
  const focus = /^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(position);
  if (!source || !dims || !focus || Number(focus[1]) > 100 || Number(focus[2]) > 100) return src;
  const [x, y, w, h] = source.rect?.split(",").map(Number) ?? [0, 0, Number(dims[1]), Number(dims[2])];
  // A tiny guard band accommodates fractional CSS layout and pixel rounding.
  const width = Math.min(w, Math.ceil(h * 5 / 6 * 1.01));
  const height = Math.min(h, Math.ceil(w * 6 / 5 * 1.01));
  if (width === w && height === h) return src;
  const left = x + Math.round((w - width) * Number(focus[1]) / 100);
  const top = y + Math.round((h - height) * Number(focus[2]) / 100);
  return `${source.base}?rect=${left},${top},${width},${height}`;
}

export function productImageSource(src: string, position?: string): string {
  return process.env.NEXT_PUBLIC_OLA_SANITY_DIRECT === "1" &&
    process.env.NEXT_PUBLIC_OLA_PRODUCT_CROP === "1" ? cropProductImage(src, position) : src;
}
