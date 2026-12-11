import {directImageSource, sanityResponsiveLoader} from "./loader";

const widths = [32,48,64,96,128,160,192,256,320,384,480,560,640,750,828,960,1080,1200,1440,1600,1920,2048,2560,3200,3840];

/** Width descriptors must describe the actual output, not the requested width. */
export function boundedSrcSet(src: string) {
  const source = directImageSource(src);
  const dimensions = /-(\d+)x(\d+)\.(?:jpg|png|webp)$/.exec(source?.base ?? "");
  if (!source || !dimensions) return null;
  const limit = Math.min(3840, source.rect ? Number(source.rect.split(",")[2]) : Number(dimensions[1]));
  const candidates = [...widths.filter(width => width < limit), limit];
  const url = (width: number) => sanityResponsiveLoader({src, width});
  return {srcSet: candidates.map(width => `${url(width)} ${width}w`).join(", "), src: url(limit)};
}
