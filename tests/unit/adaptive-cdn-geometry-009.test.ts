import {afterEach, describe, expect, it, vi} from "vitest";
import {adaptiveCrop} from "../../src/components/shared/SanityResponsiveImage/adaptiveCrop";
import {adaptiveSources} from "../../src/components/shared/SanityResponsiveImage/adaptiveSources";

const src =
  "https://cdn.sanity.io/images/zhn2ddaj/staging/" +
  "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1672x941.png" +
  "?rect=0,0,1672,632";

const rect = (url: string) =>
  new URL(url).searchParams.get("rect")
    ?.split(",").map(Number);

afterEach(() => vi.unstubAllEnvs());

describe("adaptive CDN geometry 009", () => {
  it("removes invisible horizontal overflow", () => {
    const result = adaptiveCrop(src, {
      minRatio: 1,
      maxRatio: 1.2,
    });

    expect(rect(result)).toEqual([453, 0, 766, 632]);
  });

  it("preserves right-side focus", () => {
    const result = adaptiveCrop(src, {
      minRatio: 1,
      maxRatio: 1.2,
    }, "100% 50%");

    expect(rect(result)).toEqual([906, 0, 766, 632]);
  });

  it("preserves left-side focus", () => {
    const result = adaptiveCrop(src, {
      minRatio: 1,
      maxRatio: 1.2,
    }, "0% 50%");

    expect(rect(result)).toEqual([0, 0, 766, 632]);
  });

  it("preserves the source when ratio range spans it", () => {
    expect(adaptiveCrop(src, {
      minRatio: 1,
      maxRatio: 3,
    })).toBe(src);
  });

  it("removes invisible vertical overflow", () => {
    const result = adaptiveCrop(src, {
      minRatio: 4,
      maxRatio: 5,
    });

    expect(rect(result)).toEqual([0, 105, 1672, 423]);
  });

  it("rejects invalid geometry", () => {
    expect(adaptiveCrop(src, {
      minRatio: 0,
      maxRatio: 1,
    })).toBe(src);
  });

  it("bounds responsive candidates by the new crop", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");

    const sources = adaptiveSources(src, [{
      media: "(min-width: 320px)",
      minRatio: 1,
      maxRatio: 1.2,
      width: "350px",
      height: "300px",
    }]);

    expect(sources).toHaveLength(1);

    const widths = [
      ...sources[0].srcSet.matchAll(/\s(\d+)w/g),
    ].map(match => Number(match[1]));

    expect(Math.max(...widths)).toBe(766);
    expect(sources[0].sizes).toContain("max(");
  });

  it("does not transform unsupported sources", () => {
    expect(adaptiveCrop("/photo.jpg", {
      minRatio: 1,
      maxRatio: 1.2,
    })).toBe("/photo.jpg");
  });
});
