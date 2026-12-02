import "server-only";

import {
  CATALOG_ITEMS_QUERY,
  CATALOG_COUNT_QUERY,
  PRODUCT_QUERY,
} from "./queries";
import { draftMode } from "next/headers";
import { client } from "./client";
import { previewClient } from "./preview-client";
import type { PageQuery, PageQueryResult, PublishedQuery, PublishedQueryResult } from "./queries";

export type CmsPreview = {
  error: "configuration" | "unavailable" | null;
  fallbackPaths?: string[];
};
export class CmsContentError extends Error {
  constructor() {
    super("CMS content is unavailable");
    this.name = "CmsContentError";
  }
}

/** No JSON, alternate locale, partial success, or application last-good cache. */
export async function loadPage<Q extends PageQuery, T extends object>(
  query: Q,
  decode: (value: PageQueryResult<Q>, draft: boolean) => T | null,
) {
  const draft = (await draftMode()).isEnabled;
  try {
    const response = draft ? await fetchDraft(query) : null;
    if (response?.error) throw new CmsContentError();
    const value = response ? response.value : await fetchPublished(query);
    const data = decode(value, draft);
    if (!data) throw new CmsContentError();
    return {
      ...data,
      source: draft ? ("preview" as const) : ("sanity" as const),
      preview: draft ? { error: null, fallbackPaths: [] } : null,
    };
  } catch {
    // Provider exception details must never reach recovery UI or logs.
    throw new CmsContentError();
  }
}

/** One transport/cache policy, with decoding owned by each page adapter. */
export async function fetchPublished<Q extends PublishedQuery>(
  query: Q,
  params: Record<string, string | number | boolean | null> = {},
): Promise<PublishedQueryResult<Q>> {
  return client.fetch<PublishedQueryResult<Q>>(query, params, {
    perspective: "published",
    stega: false,
    ...(query === CATALOG_ITEMS_QUERY ||
    query === CATALOG_COUNT_QUERY ||
    query === PRODUCT_QUERY
      ? { cache: "no-store" as const }
      : { next: { revalidate: 60 } }),
    signal: AbortSignal.timeout(3000),
  });
}

export async function fetchDraft<Q extends PublishedQuery>(
  query: Q,
  params: Record<string, string | number | boolean | null> = {},
): Promise<
  | { value: PublishedQueryResult<Q>; error: null }
  | { value: null; error: "configuration" | "unavailable" }
> {
  const reader = previewClient();
  if (!reader) return { value: null, error: "configuration" };
  try {
    const value = await reader.fetch<PublishedQueryResult<Q>>(
      query,
      params,
      {
        perspective: "drafts",
        cache: "no-store",
        stega: false,
        signal: AbortSignal.timeout(5000),
      },
    );
    return { value, error: null };
  } catch {
    // Never expose SDK request URLs, tokens or provider exception messages.
    return { value: null, error: "unavailable" };
  }
}
