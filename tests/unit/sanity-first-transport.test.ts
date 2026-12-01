import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
const state = vi.hoisted(() => ({configured: true, fetch: vi.fn()}));
vi.mock("@/content/sanity/preview-client", () => ({previewClient: () => state.configured ? {fetch: state.fetch} : null}));
import {client} from "@/content/sanity/client";
import {fetchPublished, fetchDraft} from "@/content/sanity/fetch";
import {HOME_QUERY, ABOUT_QUERY, WEDDINGS_QUERY, BALLOONS_QUERY, BOUQUETS_QUERY, CONTACT_QUERY} from "@/content/sanity/queries";

beforeEach(() => {state.configured = true; state.fetch.mockReset();});
afterEach(() => vi.restoreAllMocks());
const queries = [HOME_QUERY, ABOUT_QUERY, WEDDINGS_QUERY, BALLOONS_QUERY, BOUQUETS_QUERY, CONTACT_QUERY];
describe("single Sanity SDK transport", () => {
  it("locks the anonymous base client independently of preview configuration", () => {
    expect(client.config()).toMatchObject({projectId: "zhn2ddaj", dataset: "production", apiVersion: "2025-02-19", perspective: "published", useCdn: false});
    expect(client.config().token).toBeUndefined();
    expect(client.config().stega.enabled).toBe(false);
  });
  it.each(queries)("published policy and unchanged payload: %s", async query => {
    const value = {result: {_id: "synthetic", hero: {title: {ru: "CMS only marker"}}}, ms: 0};
    const fetch = vi.spyOn(client, "fetch").mockResolvedValue(value);
    expect(await fetchPublished(query)).toBe(value);
    expect(fetch).toHaveBeenCalledWith(query, {}, expect.objectContaining({perspective: "published", stega: false, next: {revalidate: 60}, signal: expect.any(AbortSignal)}));
    expect(fetch.mock.calls[0][2]).not.toHaveProperty("token");
    expect(fetch.mock.calls[0][2]).not.toHaveProperty("cache", "no-store");
    expect(state.fetch).not.toHaveBeenCalled();
  });
  it.each(queries)("draft policy is private no-store: %s", async query => {
    const value = {_id: "drafts.synthetic"};
    state.fetch.mockResolvedValue(value);
    const published = vi.spyOn(client, "fetch");
    expect(await fetchDraft(query)).toEqual({value, error: null});
    expect(state.fetch).toHaveBeenCalledWith(query, {}, expect.objectContaining({perspective: "drafts", stega: false, cache: "no-store", signal: expect.any(AbortSignal)}));
    expect(state.fetch.mock.calls[0][2]).not.toHaveProperty("next");
    expect(published).not.toHaveBeenCalled();
  });
  it("missing config never invokes a draft request", async () => {
    state.configured = false;
    expect(await fetchDraft(HOME_QUERY)).toEqual({value: null, error: "configuration"});
    expect(state.fetch).not.toHaveBeenCalled();
  });
  it("private SDK failure details never enter status data", async () => {
    state.fetch.mockRejectedValue(Error("synthetic-secret Authorization request URL"));
    expect(await fetchDraft(HOME_QUERY)).toEqual({value: null, error: "unavailable"});
  });
  it("public SDK failure is not cached as a synthetic successful document", async () => {
    vi.spyOn(client, "fetch").mockRejectedValue(Error("offline"));
    await expect(fetchPublished(HOME_QUERY)).rejects.toThrow("offline");
  });
});
