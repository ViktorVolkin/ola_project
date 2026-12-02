import { describe, expect, it } from "vitest";
import { isSafeCartImage } from "@/components/widgets/Cart/cartImage";

describe("persisted cart image URLs", () => {
  it("accepts local assets and this project's canonical image CDN", () => {
    expect(isSafeCartImage("/assets/images/flower.jpg")).toBe(true);
    expect(isSafeCartImage(`https://cdn.sanity.io/images/zhn2ddaj/production/${"a".repeat(40)}-100x200.jpg?w=1920`)).toBe(true);
  });
  it("rejects untrusted and ambiguous paths", () => {
    for (const url of ["/assets/../secret.jpg", "https://evil.test/a.jpg", "https://cdn.sanity.io@evil.test/images/zhn2ddaj/production/a.jpg", "https://cdn.sanity.io/images/other/production/a.jpg", "https://cdn.sanity.io/images/zhn2ddaj/production/../secret.jpg", "https://cdn.sanity.io/images/zhn2ddaj/production/a.jpg"]) expect(isSafeCartImage(url)).toBe(false);
  });
});
