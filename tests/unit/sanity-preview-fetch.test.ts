import {beforeEach, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({configured: true, fetch: vi.fn()}));
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: true})}));
vi.mock("@/content/sanity/preview-client", () => ({previewClient: () => state.configured ? {fetch: state.fetch} : null}));
import {resolveHomeContent} from "@/content/sanity/home";
import {fetchDraft} from "@/content/sanity/fetch";
import {HOME_QUERY} from "@/content/sanity/queries";
import {completeDocument, set} from "./cms-document.fixture";
beforeEach(() => {state.configured = true; state.fetch.mockReset();});
it.each(["en", "ru", "sr"] as const)("fetches complete %s drafts with no-store and the shared projection", async locale => {
  const doc = completeDocument("home"); set(doc, `hero.title.${locale}`, "Draft marker");
  state.fetch.mockResolvedValue(doc);
  const result = await resolveHomeContent(locale);
  expect(state.fetch).toHaveBeenCalledWith(HOME_QUERY, {}, expect.objectContaining({perspective: "drafts", cache: "no-store", stega: false, signal: expect.any(AbortSignal)}));
  expect(result.content.hero.title).toBe("Draft marker");
});
it("fails closed without a configured reader, without attempting a fetch", async () => {
  state.configured = false;
  expect(await fetchDraft(HOME_QUERY)).toEqual({value: null, error: "configuration"});
  await expect(resolveHomeContent("en")).rejects.toThrow("CMS content is unavailable");
  expect(state.fetch).not.toHaveBeenCalled();
});
it("invalid and incomplete documents cannot become invisible successful edits", async () => {
  for (const doc of [{_id: "foreign", _type: "homePage"}, {_id: "homePage", _type: "homePage"}, null]) {
    state.fetch.mockResolvedValue(doc);
    await expect(resolveHomeContent("sr")).rejects.toThrow("CMS content is unavailable");
  }
});
it("does not return reader credentials or SDK failure details", async () => {
  state.fetch.mockRejectedValue(Error("synthetic-reader-token Authorization request"));
  expect(await fetchDraft(HOME_QUERY)).toEqual({value: null, error: "unavailable"});
  await expect(resolveHomeContent("en")).rejects.toThrow("CMS content is unavailable");
});