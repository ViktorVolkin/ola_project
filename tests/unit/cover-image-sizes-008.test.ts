import {afterEach, describe, expect, it, vi} from "vitest";
import {coverImageSizes} from "../../src/components/shared/SanityResponsiveImage/coverImageSizes";

const src =
  "https://cdn.sanity.io/images/zhn2ddaj/staging/" +
  "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1500x1000.jpg";

const rules = [
  {width: "300px", height: "360px"},
];

afterEach(() => vi.unstubAllEnvs());

describe("cover image sizes 008", () => {
  it("accounts for source aspect ratio and container height", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");

    expect(coverImageSizes(src, rules))
      .toBe("max(300px, calc(360px * 1.5))");
  });

  it("uses crop dimensions instead of original dimensions", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");

    expect(
      coverImageSizes(
        src + "?rect=0,0,1000,1000",
        rules
      )
    ).toBe("max(300px, calc(360px * 1))");
  });

  it("preserves media conditions", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");

    expect(coverImageSizes(src, [
      {
        media: "(min-width: 1200px)",
        width: "300px",
        height: "360px",
      },
      {
        width: "100vw",
        height: "400px",
      },
    ])).toBe(
      "(min-width: 1200px) max(300px, calc(360px * 1.5)), " +
      "max(100vw, calc(400px * 1.5))"
    );
  });

  it("preserves normal sizes for unsupported sources", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");

    expect(coverImageSizes("/photo.jpg", rules))
      .toBe("300px");
  });

  it("preserves fallback behavior when disabled", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "0");

    expect(coverImageSizes(src, rules))
      .toBe("300px");
  });
});
