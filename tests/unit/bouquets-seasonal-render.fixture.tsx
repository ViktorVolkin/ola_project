import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe, expect, it, vi} from "vitest";
import {bouquetTextKeys, parseBouquets, type BouquetCopy} from "@/content/sanity/bouquets";
import {mergeDocument} from "./cms-document.fixture";

const state = vi.hoisted(() => ({locale: "en", images: {} as Record<string, unknown>}));
vi.mock("server-only", () => ({}));
vi.mock("@/content/sanity/client", () => import("./cms-client.fixture"));
vi.mock("next/image", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/image")>(),
  default: (props: Record<string, unknown>) => createElement("img", props)}));
vi.mock("next-sanity", () => ({defineQuery: (query: string) => query, createDataAttribute: ({path}: {path: string}) => ({toString: () => path})}));
vi.mock("next-intl/server", () => ({getLocale: async () => state.locale, getMessages: async () => ({Bouquets: {}}), getTranslations: async () => () => "Browse"}));
vi.mock("@/content/sanity/bouquets", async importOriginal => ({...await importOriginal<typeof import("@/content/sanity/bouquets")>(), resolveBouquetsContent: async () => ({source: "preview", preview: null, sourcePaths: {}, images: state.images, content: Object.fromEntries(bouquetTextKeys.map(k => [k, `${state.locale}-${k}`]))})}));
vi.mock("@/components/widgets/BouquetBlocks/BouquetsHero/BouquetsHero", () => ({BouquetsHero: () => null}));
vi.mock("@/components/widgets/BouquetBlocks/BouquetsInspiration/BouquetsInspiration", () => ({BouquetsInspiration: () => null}));
vi.mock("@/components/widgets/EnquiryLink/EnquiryLink", () => ({EnquiryLink: () => null}));
vi.mock("@/components/pages/BouquetsPage/BouquetFragmentFocus", () => ({BouquetFragmentFocus: () => null}));
vi.mock("@/components/shared/CmsPreviewStatus", () => ({CmsPreviewStatus: () => null}));
import BouquetsPage from "@/components/pages/BouquetsPage/BouquetsPage";

const keys = ["seasonalSpring", "seasonalSummer", "seasonalAutumn", "seasonalWinter"] as const;
const local = Object.fromEntries(bouquetTextKeys.map(key => [key, key])) as BouquetCopy;
const imageFields = Object.fromEntries(keys.map((key, i) => [key, {asset: {_ref: `image-${String(i + 1).repeat(40)}-1200x900-jpg`}, hotspot: {x: 0.3, y: 0.4, width: 0.2, height: 0.2}}]));
const parsed = parseBouquets(mergeDocument("bouquets", imageFields), "en", local)!;

describe("seasonal page SSR integration", () => {
  it.each(["en", "ru", "sr"])("renders four separately validated %s photos and matching targets", async locale => {
    state.locale = locale; state.images = parsed.images;
    vi.stubEnv("SANITY_API_READ_TOKEN", "test"); vi.stubEnv("SANITY_PREVIEW_ORIGIN", "https://example.com");
    const html = renderToStaticMarkup(await BouquetsPage());
    const season = html.split('data-bouquets-section="seasonal"')[1];
    const imgs = [...season.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
    expect(imgs).toHaveLength(4);
    keys.forEach((key, i) => {expect(imgs[i]).toContain(String(i + 1).repeat(40)); expect(imgs[i]).toContain(`data-sanity="${key}"`); expect(imgs[i]).toMatch(/class="_seasonPhoto_/); expect(imgs[i]).toContain('object-position:'); expect(imgs[i]).not.toContain(' position=');});
    let cursor = 0;
    for (const label of ["spring", "summer", "autumn", "winter"]) {const next = season.indexOf(`${locale}-${label}`, cursor); expect(next).toBeGreaterThanOrEqual(cursor); cursor = next + 1; expect(season).toContain(`data-sanity="${label}.${locale}"`);}
    vi.unstubAllEnvs();
  });
  it("missing independent seasonal photos fail instead of substituting a local montage", async () => {
    for (const key of keys) {
      state.locale = "en"; state.images = {...parsed.images}; delete state.images[key];
      await expect(BouquetsPage()).rejects.toThrow("CMS content is unavailable");
    }
  });
});
