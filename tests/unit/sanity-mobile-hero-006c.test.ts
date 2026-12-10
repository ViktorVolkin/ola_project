import {describe, expect, it} from "vitest";
import {mobileHeroSources} from "../../src/components/shared/SanityResponsiveImage/mobileHeroSources";

const base = "https://cdn.sanity.io/images/zhn2ddaj/staging/b7aa2eb2fb058456a0efd5b03079da68f47aa95c-1672x941.png";
const src = `${base}?rect=0,0,1672,632&w=1920`;
function candidates(srcSet: string) {
  return srcSet.split(", ").map(entry => {
    const [raw, descriptor] = entry.split(" ");
    const url = new URL(raw);
    return {url, width: Number(descriptor.slice(0, -1)), rect: url.searchParams.get("rect")!.split(",").map(Number)};
  });
}

describe("mobile overlay hero crop", () => {
  it("retains height and horizontal focus inside editor crop", () => {
    const sources = mobileHeroSources(src, "30% 60%");
    expect(sources).toHaveLength(5);
    for (const source of sources) {
      for (const c of candidates(source.srcSet)) {
        const [x,y,w,h] = c.rect;
        expect(y).toBe(0);
        expect(h).toBe(632);
        expect(x).toBe(Math.round((1672-w)*0.3));
        expect(x+w).toBeLessThanOrEqual(1672);
        expect(c.width).toBeLessThanOrEqual(w);
        expect(Number(c.url.searchParams.get("w"))).toBe(c.width);
      }
    }
  });
  it("preserves offset crops", () => {
    const source = mobileHeroSources(`${base}?rect=100,50,1400,600&w=1920`, "100% 0%")[0];
    const [x,y,w,h] = candidates(source.srcSet)[0].rect;
    expect(x+w).toBe(1500);
    expect(y).toBe(50);
    expect(h).toBe(600);
  });
  it("does not crop portrait images or unsupported inputs", () => {
    expect(mobileHeroSources(`${base}?rect=0,0,300,900`)).toEqual([]);
    expect(mobileHeroSources(src,"left top")).toEqual([]);
    expect(mobileHeroSources("/assets/local.jpg")).toEqual([]);
  });
  it("provides more appropriate widths without exceeding original pixels", () => {
    const source = mobileHeroSources(src)[0];
    const widths = candidates(source.srcSet).map(c => c.width);
    expect(widths).toContain(640);
    expect(widths[widths.length-1]).toBe(673);
    expect(source.sizes).toBe("320px");
  });
});
