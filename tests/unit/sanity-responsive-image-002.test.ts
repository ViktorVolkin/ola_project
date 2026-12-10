import {describe, expect, it} from "vitest";
import {directImageSource, sanityResponsiveLoader} from "@/components/shared/SanityResponsiveImage/loader";

const base = `https://cdn.sanity.io/images/zhn2ddaj/staging/${"a".repeat(40)}-1536x1024.png`;
const load = (src: string, width = 828) => sanityResponsiveLoader({src, width, quality: 75});

describe("Sanity responsive image pilot", () => {
  it("uses the requested width and preserves the exact crop", () => {
    expect(load(`${base}?rect=0,0,1221,824&w=1920`)).toBe(`${base}?rect=0,0,1221,824&w=828&fit=max&auto=format&q=85`);
  });
  it("keeps width variants distinct and uses fit=max without crop", () => {
    expect(load(`${base}?w=1920`, 640)).toBe(`${base}?w=640&fit=max&auto=format&q=85`);
    expect(load(base, 1920)).toBe(`${base}?w=1920&fit=max&auto=format&q=85`);
  });
  it("accepts a URL-encoded crop", () => {
    expect(load(`${base}?rect=0%2C0%2C1221%2C824&w=1920`)).toBe(load(`${base}?rect=0,0,1221,824&w=1920`));
  });
  it.each([
    "/assets/icons/heart.svg",
    base.replace("staging", "production"),
    base.replace("cdn.sanity.io", "example.com"),
    base.replace("https:", "http:"),
    base.replace("https://", "https://someone@"),
    `${base}?w=1920&w=640`,
    `${base}?w=1920&h=900`,
    `${base}?rect=0,0,1537,1024`,
    `${base}?rect=0,0,0,100`,
    `${base}?w=0`,
    `${base}#fragment`,
  ])("rejects unsupported direct source %s", src => {
    expect(directImageSource(src)).toBeNull();
    expect(() => load(src)).toThrow();
  });
  it.each([0, -1, 1.5, 10001, Infinity])("rejects invalid width %s", width => {
    expect(() => load(base, width)).toThrow();
  });
});
