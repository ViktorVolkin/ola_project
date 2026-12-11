import {describe, expect, it} from "vitest";
import {previewNavigationPath, previewPath, validEnableUrl} from "@/content/sanity/preview-policy";
const origin = "https://preview.example";
describe("bounded catalogue and product Presentation destinations", () => {
  it.each(["/en/catalog?&", "/en/catalog?page=2&", "/en/catalog?&page=2", "/en/catalog?page=2&&sort=newest"])("rejects malformed empty query entries in %s", path => {
    expect(previewPath(path)).toBe(false);
    expect(previewNavigationPath(path, origin)).toBeNull();
  });
  it.each(["/en/catalog", "/ru/catalog/rose-1", "/sr/catalog?category=bouquets&sort=price-desc&page=2", "/en/catalog?minPrice=0&maxPrice=12.50", "/ru/catalog?category=bouquets&collection=monobouquets", "/ru/catalog?category=bouquets&collection=bouquet-natural-airy", "/ru/catalog?category=bouquets&collection=bouquet-soft-romance"])("allows %s", path => {
    expect(previewPath(path)).toBe(true);
    expect(previewNavigationPath(path, origin)).toBe(path);
    expect(previewNavigationPath(origin + path, origin)).toBe(path);
    const enable = new URL("/api/draft-mode/enable", origin);
    enable.searchParams.set("sanity-preview-secret", "synthetic-not-a-real-secret");
    enable.searchParams.set("sanity-preview-pathname", path);
    expect(validEnableUrl(enable)).toBe(true);
  });
  it.each(["/de/catalog", "/en/catalog/UPPER", "/en/catalog/" + "a".repeat(97), "/en/catalog/../about", "/en/catalog/%72ose", "/en/catalog/%2572ose", "/en/catalog//rose", "/en/catalog/rose?draft=true", "/en/catalog?draft=true", "/en/catalog?sort=unknown", "/en/catalog?page=0", "/en/catalog?page=2&page=3", "/en/catalog?category=unknown", "/en/catalog?collection=unknown", "/en/catalog?category=gifts&collection=monobouquets", "/en/catalog?category=gifts&collection=all-arrangements", "/en/catalog?minPrice=-1", "/en/catalog?maxPrice=1.001", "/en/catalog#x", "/en/about?page=2", "//evil.example/en/catalog", "https://evil.example/en/catalog", "https://user@preview.example/en/catalog", "/en\\catalog"])("rejects %s", path => {
    expect(previewNavigationPath(path, origin)).toBeNull();
  });
});
