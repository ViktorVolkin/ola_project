import {describe, expect, it} from "vitest";
import {boundedSrcSet} from "../../src/components/shared/SanityResponsiveImage/boundedSrcSet";

const base = "https://cdn.sanity.io/images/zhn2ddaj/staging/b7aa2eb2fb058456a0efd5b03079da68f47aa95c-1672x941.png";

describe("bounded Sanity srcset", () => {
  it("caps descriptors at crop width and preserves the crop", () => {
    const result = boundedSrcSet(`${base}?rect=10,20,655,800&w=1920`)!;
    const entries = result.srcSet.split(", ").map(entry => entry.split(" "));
    expect(entries.map(([, width]) => Number(width.slice(0,-1))).at(-1)).toBe(655);
    for (const [url, width] of entries) {
      expect(new URL(url).searchParams.get("w") + "w").toBe(width);
      expect(new URL(url).searchParams.get("rect")).toBe("10,20,655,800");
    }
    expect(result.srcSet).toContain("480w");
    expect(result.srcSet).not.toContain("750w");
  });
  it("uses original width without a crop", () => {
    expect(new URL(boundedSrcSet(base)!.src).searchParams.get("w")).toBe("1672");
  });
  it("rejects unsupported sources", () => {
    expect(boundedSrcSet("/local.jpg")).toBeNull();
    expect(boundedSrcSet(`${base}?rect=0,0,9999,800`)).toBeNull();
  });
  it("caps very large assets and includes intermediate sizes", () => {
    const result = boundedSrcSet(base.replace("1672x941", "7952x5304"))!;
    expect(result.srcSet).toContain("1440w");
    expect(result.srcSet).toContain("1600w");
    expect(new URL(result.src).searchParams.get("w")).toBe("3840");
  });
});
