import {parseCatalogQuery} from "@/content/catalogQuery";
import {isProductSlug} from "@/content/productPath";

export function studioUrl(): string {
  const configured = process.env.SANITY_STUDIO_URL;
  if (configured) {
    try {
      const url = new URL(configured);
      if (url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost"))
        return url.origin + url.pathname.replace(/\/+$/, "");
    } catch {}
  }
  return "https://www.sanity.io/@obdulf8du/studio/xxpedejjvg9va6r4u8t4llzw";
}
export const studioOrigins = [
  "https://www.sanity.io",
  "https://ola-studio-zhn2ddaj.sanity.studio",
] as const;
/** Only migrated editorial routes; not a general CMS route wildcard. */
const previewRoutes = [
  "",
  "/about",
  "/balloons",
  "/bouquets",
  "/weddings-events",
  "/contact",
] as const;

export function previewPath(value: string | null): value is string {
  // No URL normalization, encoded path/query, fragments or slash aliases.
  if (!value || /[%\\\\#\s]/.test(value)) return false;
  const match = /^\/(en|ru|sr)(\/[^?]*)?(\?[^?]+)?$/.exec(value);
  if (!match) return false;
  const path = match[2] ?? "";
  const search = match[3];
  if (previewRoutes.includes(path as (typeof previewRoutes)[number])) return !search;
  if (path.startsWith("/catalog/")) return !search && isProductSlug(path.slice(9));
  if (path !== "/catalog") return false;
  if (!search) return true;
  if (!/^\?[a-zA-Z]+=[a-z0-9.-]+(?:&[a-zA-Z]+=[a-z0-9.-]+)*$/.test(search)) return false;
  const params = new URLSearchParams(search);
  const raw: Record<string, string> = {};
  const allowed = new Set(["category", "collection", "minPrice", "maxPrice", "sort", "page"]);
  for (const [key, val] of params) {
    if (!allowed.has(key) || params.getAll(key).length !== 1 || !val || !/^[a-z0-9.-]+$/.test(val)) return false;
    raw[key] = val;
  }
  const parsed = parseCatalogQuery(raw);
  // The parser validates both canonical slugs and legacy stored IDs.
  return !parsed.invalid && (!raw.category || parsed.filters.category === raw.category) &&
    (!raw.minPrice || parsed.filters.minPrice !== undefined) &&
    (!raw.maxPrice || parsed.filters.maxPrice !== undefined) &&
    (!raw.sort || parsed.sort === raw.sort) &&
    (!raw.page || parsed.page === raw.page);
}
/** Compatibility for existing enable/disable routes and editorial integrations. */
export const homePath = previewPath;
/** Exact same-origin, allowlisted destination; reject normalization/credential bypasses. */
export function previewNavigationPath(value: string, origin: string): string | null {
  try {
    const url = new URL(value, origin);
    const path = url.pathname + url.search;
    return url.origin === origin && previewPath(path) && !url.hash &&
      (value === path || value === origin + path) ? path : null;
  } catch {
    return null;
  }
}
export function trustedStudio(origin: string | undefined): boolean {
  return (
    !!origin &&
    ((studioOrigins as readonly string[]).includes(origin) ||
      (process.env.NODE_ENV === "development" && origin === "http://localhost:3333"))
  );
}
/** Reject unknown/duplicate query parameters before the SDK can enable cookies. */
export function validEnableUrl(url: URL): boolean {
  const allowed = new Set([
    "sanity-preview-secret",
    "sanity-preview-pathname",
    "sanity-preview-perspective",
  ]);
  for (const key of url.searchParams.keys())
    if (!allowed.has(key) || url.searchParams.getAll(key).length !== 1) return false;
  return (
    !!url.searchParams.get("sanity-preview-secret")?.trim() &&
    homePath(url.searchParams.get("sanity-preview-pathname")) &&
    [null, "drafts"].includes(url.searchParams.get("sanity-preview-perspective"))
  );
}
