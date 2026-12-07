// Pure shared SEO rules: imported by Next.js and Studio, with no CMS/UI dependencies.
export const SEO_BRAND = "OLA Floral Studio";

/** @param {unknown} value @returns {string | undefined} */
export function seoText(value) {
  if (typeof value !== "string" || /[<>]/.test(value)) return undefined;
  const text = value.trim().replace(/\s+/g, " ");
  return text || undefined;
}

/** @param {unknown} value @returns {string | undefined} */
export function seoDescription(value) {
  const text = seoText(value);
  if (!text || text.length <= 160) return text;
  const head = text.slice(0, 159);
  const boundary = head.lastIndexOf(" ");
  return boundary > 0 ? `${head.slice(0, boundary).trimEnd()}…` : undefined;
}

/** @param {unknown} value @param {string} [brand] */
export function seoFullTitle(value, brand = SEO_BRAND) {
  const title = seoText(value);
  return title ? (title.toLowerCase().includes(brand.toLowerCase()) ? title : `${title} | ${brand}`) : brand;
}

/** @param {unknown} manualTitle @param {unknown} manualDescription @param {unknown} sourceTitle @param {unknown} sourceDescription */
export function resolveSeoCopy(manualTitle, manualDescription, sourceTitle, sourceDescription) {
  const titleOverride = seoText(manualTitle);
  const descriptionOverride = seoText(manualDescription);
  const automaticTitle = seoText(sourceTitle);
  const automaticDescription = seoDescription(sourceDescription);
  return {
    title: titleOverride ?? automaticTitle,
    description: descriptionOverride ?? automaticDescription,
    automaticTitle,
    automaticDescription,
    manualTitle: titleOverride !== undefined,
    manualDescription: descriptionOverride !== undefined,
  };
}
