const legacyImagePrefix = "https://cdn.sanity.io/images/zhn2ddaj/production/";
const currentImagePrefix = "https://cdn.sanity.io/images/zhn2ddaj/staging/";

/** Accept only canonical local or project image URLs. Map persisted legacy URLs
 * to the migrated asset in staging without mutating the saved cart. */
export function cartImageSrc(value: string): string | null {
  if (/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(value) && !value.includes("..")) return value;
  if (!/^https:\/\/cdn\.sanity\.io\/images\/zhn2ddaj\/(?:production|staging)\/[a-f0-9]{40}-[1-9]\d{0,4}x[1-9]\d{0,4}\.(?:jpg|png|webp)(?:\?[a-zA-Z0-9&=,.%-]+)?$/.test(value)) return null;
  return value.startsWith(legacyImagePrefix)
    ? currentImagePrefix + value.slice(legacyImagePrefix.length)
    : value;
}

export function isSafeCartImage(value: string): boolean {
  return cartImageSrc(value) !== null;
}
