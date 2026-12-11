import {afterEach, describe, expect, it, vi} from "vitest";
import {getResponsiveImageProps} from "@/components/shared/SanityResponsiveImage/getResponsiveImageProps";
const base = `https://cdn.sanity.io/images/zhn2ddaj/staging/${"a".repeat(40)}-1536x1024.png`;
const props = {src: `${base}?rect=0,0,1200,800&w=1920`, alt: "", width: 600, height: 400, sizes: "600px"};
afterEach(() => vi.unstubAllEnvs());
describe("006A gallery delivery", () => {
  it("uses the direct CDN with the exact crop when enabled", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");
    const result = getResponsiveImageProps(props).props;
    expect(result.src).toContain(`${base}?rect=0,0,1200,800&w=`);
    expect(result.srcSet).toContain("fit=max&auto=format&q=85");
    expect(result.sizes).toBe("600px");
  });
  it("preserves local Next image optimization", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");
    expect(getResponsiveImageProps({...props, src: "/assets/photo.jpg"}).props.src).toContain("/_next/image?");
  });
  it("honors an explicit custom loader", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");
    expect(getResponsiveImageProps({...props, loader: ({width}) => `/custom?w=${width}`}).props.src).toContain("/custom?w=");
  });
  it("preserves an unoptimized source", () => {
    vi.stubEnv("NEXT_PUBLIC_OLA_SANITY_DIRECT", "1");
    expect(getResponsiveImageProps({...props, unoptimized: true}).props.src).toBe(props.src);
  });
});
