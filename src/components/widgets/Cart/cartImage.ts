export function isSafeCartImage(value: string): boolean {
  if (/^\/assets\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(value) && !value.includes("..")) return true;
  // Only image asset filenames generated for this project's production dataset.
  return /^https:\/\/cdn\.sanity\.io\/images\/zhn2ddaj\/production\/[a-f0-9]{40}-[1-9]\d{0,4}x[1-9]\d{0,4}\.(?:jpg|png|webp)(?:\?[a-zA-Z0-9&=,.%-]+)?$/.test(value);
}
