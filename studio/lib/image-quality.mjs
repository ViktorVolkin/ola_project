// Editorial recommendations, not publication constraints. No network or stored fields.
// DPR policy: aim for 2x at common sizes, not every hypothetical 3x/4x display.
/**
 * @typedef {{label: string, width: number, height?: number}} ImageTarget
 * @typedef {{top: number, bottom: number, left: number, right: number}} ImageCrop
 * @typedef {{asset?: {_ref?: string}, crop?: ImageCrop}} ImageValue
 */

/**
 * @param {string | undefined} type
 * @param {readonly unknown[]} path
 * @returns {ImageTarget | null}
 */
export function imageTarget(type, path = []) {
  const keys = path.filter(p => typeof p === 'string');
  const first = keys[0], last = keys.at(-1);
  if (last === 'ogImage') return { label: 'Social sharing', width: 1200, height: 630 };
  if (type === 'product' && first === 'images') return { label: 'Product gallery / cover / popup', width: 1440, height: 1728 };
  if (type === 'homePage' && first === 'services' && last === 'weddingsMobile') return null;
  if (type === 'bouquetsPage' && (first === 'seasonal' || /^selector\d+$/.test(first ?? ''))) return null;
  if (first === 'hero') return { label: 'Hero / banner', width: 1920 };
  if (type === 'balloonsPage' && first === 'categories') return { label: 'Category thumbnail', width: 272 };
  if (type === 'balloonsPage' && first === 'personalisation' && keys.includes('items')) return { label: 'Gift thumbnail', width: 500 };
  if (type === 'homePage' && first === 'extras') return { label: 'Extras thumbnail', width: 304 };
  if (['moods', 'services', 'cards', 'seasons', 'inspiration', 'categories', 'favourites', 'style'].includes(first ?? "")) return { label: `${first} card`, width: 1000 };
  return { label: `${first ?? 'Editorial'} photo`, width: 1600 };
}

/**
 * @param {ImageValue | null | undefined} value
 * @param {ImageTarget | null} target
 */
export function imageQuality(value, target) {
  if (!target || !value?.asset?._ref) return null;
  const match = /^image-[a-f0-9]{40}-([1-9]\d{0,4})x([1-9]\d{0,4})-(?:jpg|png|webp)$/.exec(value.asset._ref);
  if (!match) return null; // Existing schema owns structural errors.
  const width = Number(match[1]), height = Number(match[2]);
  const crop = value.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  /** @type {(keyof ImageCrop)[]} */
  const cropKeys = ['top','bottom','left','right'];
  if (!cropKeys.every(k => Number.isFinite(crop[k]) && crop[k] >= 0 && crop[k] <= 1)) return null;
  const w = Math.round(width - crop.right * width - Math.round(crop.left * width));
  const h = Math.round(height - crop.bottom * height - Math.round(crop.top * height));
  if (w < 1 || h < 1) return null;
  const ratio = Math.min(w / target.width, target.height ? h / target.height : Infinity);
  const message = ratio < 1 ? `${target.label}: low resolution. Original ${width} × ${height}px; after crop ${w} × ${h}px. Recommended ${target.width}${target.height ? ` × ${target.height}` : 'px wide'}${target.height ? 'px' : ''}. Replace with a larger original or use Upscayl. Publication is allowed.` : null;
  return { width, height, croppedWidth: w, croppedHeight: h, target, ratio, message };
}

/**
 * @param {ImageValue | undefined} value
 * @param {{document?: {_type?: string}, path?: readonly unknown[]}} context
 */
export function resolutionWarning(value, context) {
  return imageQuality(value, imageTarget(context?.document?._type, context?.path))?.message ?? true;
}
