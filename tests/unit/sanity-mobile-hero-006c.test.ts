import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  mobileHeroSources,
} from "../../src/components/shared/SanityResponsiveImage/mobileHeroSources";

const base =
  "https://cdn.sanity.io/images/zhn2ddaj/staging/" +
  "b7aa2eb2fb058456a0efd5b03079da68f47aa95c-1672x941.png";

type Rect = [number, number, number, number];

const landscape: Rect = [0, 0, 1672, 632];
const portrait: Rect = [0, 0, 300, 900];
const offset: Rect = [100, 50, 1400, 600];

const sourceUrl = (rect: Rect) =>
  `${base}?rect=${rect.join(",")}`;

function candidates(srcSet: string) {
  return srcSet.split(", ").map(entry => {
    const [raw, descriptor] = entry.split(" ");
    const url = new URL(raw);

    return {
      url,
      width: Number(descriptor.slice(0, -1)),
      rect: (
        url.searchParams.get("rect") ??
        "0,0,1672,941"
      ).split(",").map(Number) as Rect,
    };
  });
}

function container(vw: number) {
  const gutter = Math.max(
    20,
    Math.min(vw / 14 - 160 / 7, 80),
  );

  return {
    width: vw - 2 * gutter,
    height: Math.max(300, Math.min(vw * 0.42, 430)),
  };
}

function visibleRect(
  rect: Rect,
  ratio: number,
  px: number,
  py: number,
): Rect {
  const [x, y, w, h] = rect;

  const visibleWidth = Math.min(w, h * ratio);
  const visibleHeight = Math.min(h, w / ratio);

  return [
    x + (w - visibleWidth) * px,
    y + (h - visibleHeight) * py,
    visibleWidth,
    visibleHeight,
  ];
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");
  vi.stubEnv("NEXT_PUBLIC_OLA_BOUNDED_SRCSET", "1");
});

afterEach(() => vi.unstubAllEnvs());

describe("mobile overlay hero geometry", () => {
  it("covers the entire mobile and tablet interval without gaps", () => {
    const sources = mobileHeroSources(sourceUrl(landscape));

    let boundary = 320;

    for (const source of sources) {
      const match = /^\(min-width: (\d+)px\) and \(width < (\d+)px\)$/
        .exec(source.media);

      expect(match).not.toBeNull();

      const min = Number(match![1]);
      const max = Number(match![2]);

      expect(min).toBe(boundary);
      expect(max).toBeGreaterThan(min);

      boundary = max;
    }

    expect(boundary).toBe(1200);
  });

  it.each([
    {rect: landscape, position: "30% 60%", px: 0.3, py: 0.6},
    {rect: portrait, position: "20% 80%", px: 0.2, py: 0.8},
    {rect: offset, position: "100% 0%", px: 1, py: 0},
    {rect: offset, position: "0% 100%", px: 0, py: 1},
  ])(
    "preserves editor crop and visible composition: $position",
    ({rect, position, px, py}) => {
      const sources = mobileHeroSources(
        sourceUrl(rect),
        position,
      );

      expect(sources.length).toBeGreaterThan(0);

      for (const source of sources) {
        const [min, max] = [
          ...source.media.matchAll(/(\d+)px/g),
        ].map(match => Number(match[1]));

        const entries = candidates(source.srcSet);
        const crop = entries[0].rect;
        const [x, y, w, h] = crop;

        expect(x).toBeGreaterThanOrEqual(rect[0]);
        expect(y).toBeGreaterThanOrEqual(rect[1]);

        expect(x + w).toBeLessThanOrEqual(
          rect[0] + rect[2],
        );

        expect(y + h).toBeLessThanOrEqual(
          rect[1] + rect[3],
        );

        expect(w).toBeGreaterThan(0);
        expect(h).toBeGreaterThan(0);

        for (const candidate of entries) {
          expect(candidate.rect).toEqual(crop);
          expect(candidate.width).toBeLessThanOrEqual(w);

          expect(
            Number(candidate.url.searchParams.get("w")),
          ).toBe(candidate.width);
        }

        // Compare the original and cropped visible
        // rectangles throughout the media interval.
        for (let vw = min; vw < max; vw += 1) {
          const box = container(vw);
          const ratio = box.width / box.height;

          const before = visibleRect(rect, ratio, px, py);
          const after = visibleRect(crop, ratio, px, py);

          for (let i = 0; i < 4; i++) {
            expect(
              Math.abs(before[i] - after[i]),
            ).toBeLessThanOrEqual(1);
          }
        }

        expect(source.sizes).toContain("max(");
        expect(source.sizes).toContain("42vw");
      }
    },
  );

  it("keeps width descriptors ordered, unique and bounded", () => {
    const sources = mobileHeroSources(sourceUrl(landscape));

    for (const source of sources) {
      const entries = candidates(source.srcSet);
      const widths = entries.map(entry => entry.width);

      expect(widths.length).toBeGreaterThan(0);
      expect(widths).toEqual(
        [...new Set(widths)].sort((a, b) => a - b),
      );

      expect(Math.max(...widths)).toBeLessThanOrEqual(
        Math.min(3840, entries[0].rect[2]),
      );
    }
  });

  it("rejects unsupported positions and local sources", () => {
    expect(
      mobileHeroSources(sourceUrl(landscape), "left top"),
    ).toEqual([]);

    expect(
      mobileHeroSources(sourceUrl(landscape), "101% 50%"),
    ).toEqual([]);

    expect(
      mobileHeroSources(sourceUrl(landscape), "50% 101%"),
    ).toEqual([]);

    expect(
      mobileHeroSources("/assets/local.jpg"),
    ).toEqual([]);
  });
});
