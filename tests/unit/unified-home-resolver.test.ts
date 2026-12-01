import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({draft: false, configured: true, publicFetch: vi.fn(), draftFetch: vi.fn()}));
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: state.draft})}));
vi.mock("@/content/sanity/client", () => ({client: {fetch: state.publicFetch}}));
vi.mock("@/content/sanity/preview-client", () => ({previewClient: () => state.configured ? {fetch: state.draftFetch} : null}));
import {resolveHomeContent} from "@/content/sanity/home";
import {resolveAboutContent} from "@/content/sanity/about";
import {resolveWeddingsContent} from "@/content/sanity/weddings";
import {resolveBalloonsContent} from "@/content/sanity/balloons";
import {resolveBouquetsContent} from "@/content/sanity/bouquets";
import {resolveContactContent} from "@/content/sanity/contact";
import {CmsContentError} from "@/content/sanity/fetch";
import {completeDocument, type Page} from "./cms-document.fixture";

// All six source boundaries replace the former default/local/per-field contract.
const resolvers = {home: resolveHomeContent, about: resolveAboutContent, weddings: resolveWeddingsContent, balloons: resolveBalloonsContent, bouquets: resolveBouquetsContent, contact: resolveContactContent};
beforeEach(() => {state.draft = false; state.configured = true; state.publicFetch.mockReset(); state.draftFetch.mockReset();});
afterEach(() => {vi.unstubAllEnvs(); vi.restoreAllMocks();});
for (const page of Object.keys(resolvers) as Page[]) describe(`${page}: native source/cache/error boundary`, () => {
  const resolve = resolvers[page];
  for (const env of [undefined, "default", "sanity", "invalid"]) for (const locale of ["en", "ru", "sr"] as const) {
    it(`${locale}: CONTENT_SOURCE=${String(env)} cannot select local copy`, async () => {
      vi.stubEnv("CONTENT_SOURCE", env);
      state.publicFetch.mockResolvedValue(completeDocument(page));
      const result = await resolve(locale);
      expect(result.source).toBe("sanity"); expect(result.preview).toBeNull();
      expect(state.publicFetch).toHaveBeenCalledExactlyOnceWith(expect.any(String), {}, expect.objectContaining({perspective: "published", stega: false, next: {revalidate: 60}, signal: expect.any(AbortSignal)}));
      expect(state.draftFetch).not.toHaveBeenCalled();
      expect(JSON.stringify(result)).toContain(`CMS ${page}`);
    });
    it(`${locale}: protected draft is complete, no-store and never merged with public or local`, async () => {
      vi.stubEnv("CONTENT_SOURCE", env); state.draft = true;
      state.draftFetch.mockResolvedValue({...completeDocument(page), _id: `drafts.${page}Page`});
      const result = await resolve(locale);
      expect(result.source).toBe("preview"); expect(result.preview).toEqual({error: null, fallbackPaths: []});
      expect(state.draftFetch).toHaveBeenCalledExactlyOnceWith(expect.any(String), {}, expect.objectContaining({perspective: "drafts", cache: "no-store", stega: false, signal: expect.any(AbortSignal)}));
      expect(state.publicFetch).not.toHaveBeenCalled();
      expect(state.draftFetch.mock.calls[0][2]).not.toHaveProperty("next");
    });
  }
  for (const draft of [false, true]) {
    it.each([null, {}, {_id: "other", _type: `${page}Page`}, {_id: `${page}Page`, _type: "wrong"}])(`${draft ? 'draft' : 'public'} missing/partial/wrong singleton fails honestly: %j`, async doc => {
      state.draft = draft; (draft ? state.draftFetch : state.publicFetch).mockResolvedValue(doc);
      await expect(resolve("ru")).rejects.toBeInstanceOf(CmsContentError);
    });
    it(`${draft ? 'draft' : 'public'} 503/timeout/provider details never become local success or leaked diagnostics`, async () => {
      state.draft = draft;
      const warn = vi.spyOn(console, "warn"), log = vi.spyOn(console, "error");
      (draft ? state.draftFetch : state.publicFetch).mockRejectedValue(Error("503 private-token https://private.example/request"));
      await expect(resolve("sr")).rejects.toThrow("CMS content is unavailable");
      expect(warn).not.toHaveBeenCalled(); expect(log).not.toHaveBeenCalled();
    });
  }
  it("missing protected configuration fails without anonymous fallback", async () => {
    state.draft = true; state.configured = false;
    await expect(resolve("en")).rejects.toBeInstanceOf(CmsContentError);
    expect(state.publicFetch).not.toHaveBeenCalled(); expect(state.draftFetch).not.toHaveBeenCalled();
  });
});