import type {PageQuery} from "@/content/sanity/queries";

/** SDK boundary double for legacy parser/resolver fixtures, NOT a real CMS read.
 * Existing response fixtures remain inert test data. The shared transport itself
 * is exercised separately in sanity-first-transport.test.ts with an SDK spy.
 */
export const client = {
  async fetch(query: PageQuery, _params: Record<string, never>, options: RequestInit) {
    const response = await fetch(`https://zhn2ddaj.api.sanity.io/v2025-02-19/data/query/production?perspective=published&query=${encodeURIComponent(query)}`, options);
    if (!response.ok) throw Error("Synthetic SDK HTTP failure");
    const data: unknown = await response.json();
    return data && typeof data === "object" && "result" in data ? data.result : undefined;
  },
};
