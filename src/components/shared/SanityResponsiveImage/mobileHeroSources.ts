import {directImageSource, sanityResponsiveLoader} from "./loader";

// Shared overlay Hero: at 320–600px its content box is (vw - 40px) × 300px.
// Only remove horizontal overflow that is invisible throughout a media interval.
// Keeping the same percentage object-position makes nested cover crops associative.
const intervals = [[320, 359], [360, 399], [400, 479], [480, 559], [560, 600]] as const;
const buckets = [256, 320, 384, 480, 560, 640, 750, 828, 960, 1080, 1200, 1440, 1600, 1920];

export function mobileHeroSources(src: string, position = "50% 50%") {
  const source = directImageSource(src);
  const dims = /-(\d+)x(\d+)\.(?:jpg|png|webp)$/.exec(source?.base ?? "");
  const focus = /^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(position);
  if (!source || !dims || !focus || Number(focus[1]) > 100 || Number(focus[2]) > 100) return [];
  const [x, y, w, h] = source.rect?.split(",").map(Number) ?? [0, 0, Number(dims[1]), Number(dims[2])];
  const p = Number(focus[1]) / 100;
  return intervals.flatMap(([min, max]) => {
    // Round upward: the remaining image must still cover the widest box.
    const width = Math.ceil(h * (max - 40) / 300);
    if (width >= w || width < 1) return [];
    const left = x + Math.round((w - width) * p);
    const cropped = `${source.base}?rect=${left},${y},${width},${h}`;
    // fit=max must never advertise a width larger than the available crop.
    const widths = [...new Set([...buckets.filter(n => n < width), Math.min(width, 1920)])];
    return [{media: `(min-width: ${min}px) and (max-width: ${max}px)`,
      sizes: `${Math.ceil(300 * width / h)}px`,
      srcSet: widths.map(n => `${sanityResponsiveLoader({src: cropped, width: n})} ${n}w`).join(", ")}];
  });
}
