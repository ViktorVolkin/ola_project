import { describe, expect, it } from "vitest";
import { cartImageSrc, isSafeCartImage } from "@/components/widgets/Cart/cartImage";

describe("persisted cart image URLs", () => {
  it("accepts local assets and this project's canonical image CDN", () => {
    expect(isSafeCartImage("/assets/images/flower.jpg")).toBe(true);
    const current = `https://cdn.sanity.io/images/zhn2ddaj/staging/${"a".repeat(40)}-100x200.jpg?w=1920`;
    expect(isSafeCartImage(current)).toBe(true);
    expect(cartImageSrc(current)).toBe(current);
    expect(cartImageSrc("/assets/images/flower.jpg")).toBe("/assets/images/flower.jpg");
  });
  it("maps a persisted legacy URL to the same asset and transform in staging", () => {
    const suffix = `${"a".repeat(40)}-100x200.jpg?rect=0,0,100,200&w=64`;
    const legacy = `https://cdn.sanity.io/images/zhn2ddaj/production/${suffix}`;
    expect(isSafeCartImage(legacy)).toBe(true);
    expect(cartImageSrc(legacy)).toBe(`https://cdn.sanity.io/images/zhn2ddaj/staging/${suffix}`);
  });
  it("rejects untrusted and ambiguous paths", () => {
    for (const url of ["/assets/../secret.jpg", "https://evil.test/a.jpg", "https://cdn.sanity.io@evil.test/images/zhn2ddaj/production/a.jpg", "https://cdn.sanity.io/images/other/production/a.jpg", "https://cdn.sanity.io/images/zhn2ddaj/production/../secret.jpg", "https://cdn.sanity.io/images/zhn2ddaj/production/a.jpg", `https://cdn.sanity.io/images/other/staging/${"a".repeat(40)}-100x200.jpg`, `https://cdn.sanity.io/images/zhn2ddaj/other/${"a".repeat(40)}-100x200.jpg`, `https://cdn.sanity.io/images/zhn2ddaj/staging/${"a".repeat(40)}-100x200.svg`, "https://cdn.sanity.io/images/zhn2ddaj/staging/../secret.jpg"]) {
      expect(isSafeCartImage(url)).toBe(false);
      expect(cartImageSrc(url)).toBeNull();
    }
  });
});
