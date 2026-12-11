import type {AdaptiveGeometryRule} from
  "@/components/shared/SanityResponsiveImage/adaptiveSources";

const clamp = (min: number, value: number, max: number) =>
  Math.max(min, Math.min(value, max));

const gutter = (vw: number) =>
  clamp(20, vw / 14 - 160 / 7, 80);

const contentWidth = (vw: number) =>
  vw - 2 * gutter(vw);

export const homeContentWidth =
  "calc(100vw - 2 * clamp(20px, calc(7.142857vw - 22.857143px), 80px))";

export const heroHeight =
  "clamp(300px, 42vw, 430px)";

export const meetHeight =
  "calc(clamp(320px, calc(9.8039215686vw + 284.7058823529px), 360px) + clamp(0px, calc(13.0952380952vw - 100.5714285714px), 88px))";

export const eventsHeight =
  "clamp(220px, calc(14.7058823529vw + 167.0588235294px), 280px)";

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

/**
 * Width and height functions below are monotonic.
 * Cross-endpoint bounds conservatively cover every
 * container ratio in the corresponding interval.
 */
function geometry(
  heightCss: string,
  height: (vw: number) => number,
): AdaptiveGeometryRule[] {
  return intervals.map(([min, max]) => ({
    media: `(min-width: ${min}px) and (width < ${max}px)`,
    width: homeContentWidth,
    height: heightCss,
    minRatio: contentWidth(min) / height(max),
    maxRatio: contentWidth(max) / height(min),
  }));
}

export const homeHeroGeometry = geometry(
  heroHeight,
  vw => clamp(300, vw * 0.42, 430),
);

export const homeMeetGeometry = geometry(
  meetHeight,
  vw =>
    clamp(320, vw * 0.098039215686 + 284.7058823529, 360) +
    clamp(0, vw * 0.130952380952 - 100.5714285714, 88),
);

export const homeEventsGeometry = geometry(
  eventsHeight,
  vw => clamp(220, vw * 0.147058823529 + 167.0588235294, 280),
);
