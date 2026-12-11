import {describe, expect, it} from "vitest";
import {cropProductImage} from "../../src/components/shared/SanityResponsiveImage/productCrop";

const base = "https://cdn.sanity.io/images/zhn2ddaj/staging/b7aa2eb2fb058456a0efd5b03079da68f47aa95c-2000x2000.jpg";
const rect = (src: string) => new URL(src).searchParams.get("rect");

describe("fixed 5:6 product cover crop", () => {
  it("keeps the full height and horizontal focus of a wide crop", () => {
    expect(rect(cropProductImage(`${base}?rect=100,200,1500,600&w=1920`, "25% 75%"))).toBe("349,200,505,600");
  });
  it("keeps full width and vertical focus of a tall crop", () => {
    expect(rect(cropProductImage(`${base}?rect=100,200,500,1500`, "20% 100%"))).toBe("100,1094,500,606");
  });
  it("leaves matching aspect ratios unchanged", () => {
    const src = `${base}?rect=100,200,500,600&w=1920`;
    expect(cropProductImage(src)).toBe(src);
  });
  it("fails closed on unsupported sources and positions", () => {
    expect(cropProductImage("/local.jpg")).toBe("/local.jpg");
    expect(cropProductImage(base, "left top")).toBe(base);
    expect(cropProductImage(base, "110% 0%")).toBe(base);
  });
});
