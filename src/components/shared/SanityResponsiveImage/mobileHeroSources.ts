import {adaptiveSources, type AdaptiveGeometryRule} from "./adaptiveSources";

const clamp = (min: number, value: number, max: number) =>
  Math.max(min, Math.min(value, max));

const width = (vw: number) =>
  vw - 2 * clamp(20, vw / 14 - 160 / 7, 80);

const height = (vw: number) =>
  clamp(300, vw * 0.42, 430);

const intervals = [
  [320, 360],
  [360, 400],
  [400, 480],
  [480, 560],
  [560, 600],
  [600, 640],
  [640, 768],
  [768, 900],
  [900, 1024],
  [1024, 1100],
  [1100, 1200],
] as const;

const geometry: AdaptiveGeometryRule[] = intervals.map(
  ([min, max]) => ({
    media: `(min-width: ${min}px) and (width < ${max}px)`,
    width: "calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))",
    height: "clamp(300px, 42vw, 430px)",
    minRatio: width(min) / height(max),
    maxRatio: width(max) / height(min),
  }),
);

export function mobileHeroSources(
  src: string,
  position = "50% 50%",
) {
  const focus = /^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(position);

  if (
    !focus ||
    Number(focus[1]) > 100 ||
    Number(focus[2]) > 100
  ) return [];

  return adaptiveSources(src, geometry, position);
}
