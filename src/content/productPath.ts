/** Same bounded ASCII slug contract as the existing product decoder/schema. */
export function isProductSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9][a-z0-9-]{0,95}$/.test(value);
}
export function productPath(slug: string): string {
  if (!isProductSlug(slug)) throw new Error("Invalid product slug");
  return `/catalog/${slug}`;
}
