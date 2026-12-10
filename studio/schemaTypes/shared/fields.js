import { defineField } from "sanity";
import { resolutionWarning } from "../../lib/image-quality.mjs";

const locales = [
  { name: "en", title: "English" },
  { name: "ru", title: "Russian" },
  { name: "sr", title: "Serbian" },
];
/** @param {unknown} value */
const nonEmptyText = (value) =>
  typeof value === "string" && value.trim().length > 0
    ? true
    : "Enter non-empty text.";

/**
 * @param {string} name
 * @param {string} title
 * @param {boolean} [multiline]
 * @param {boolean} [required]
 */
export const localized = (
  name,
  title,
  multiline = false,
  required = false,
) => {
  // Optional/product behavior is intentionally separate from editorial validation.
  if (!required) {
    return defineField({
      name,
      title,
      type: "object",
      description: "Edit each language separately: EN, RU, SR.",
      fields: locales.map((locale) =>
        defineField({
          ...locale,
          type: multiline ? "text" : "string",
        }),
      ),
    });
  }

  return defineField({
    name,
    title,
    type: "object",
    description: "All three languages are required.",

    validation: (Rule) =>
      Rule.required().custom((value) => {
        if (!value || typeof value !== "object") {
          return "Fill in all languages.";
        }

        const translations =
          /** @type {Record<string, unknown>} */ (value);

        return locales.every(
          ({ name }) => nonEmptyText(translations[name]) === true,
        )
          ? true
          : "Fill in all languages.";
      }),

    fields: locales.map((locale) =>
      multiline
        ? defineField({
            ...locale,
            type: "text",
            rows: 4,
            validation: (Rule) =>
              Rule.required().custom(nonEmptyText),
          })
        : defineField({
            ...locale,
            type: "string",
            validation: (Rule) =>
              Rule.required().custom(nonEmptyText),
          }),
    ),
  });
};

/** @param {string} name @param {string} title @param {ReturnType<typeof defineField>[]} fields */
export const section = (name, title, fields) =>
  defineField({
    name,
    title,
    type: "object",
    fields,
    options: {
      collapsible: true,
      collapsed: false,
    },
  });
/** @param {string} name @param {string} title */
export const photo = (name, title) =>
  defineField({
    name,
    title,
    type: "image",
    validation: (Rule) => Rule.custom(resolutionWarning).warning(),
    options: {
      hotspot: true,
      accept: "image/jpeg,image/png,image/webp",
    },
  });
/** @param {unknown} value */
const editorialText = (value) =>
  typeof value === "string" && value.trim().length > 0 &&
  value.length <= 10000 && !/[<>]/.test(value)
    ? true : "Enter non-empty plain text (up to 10,000 characters, without < or >).";

/** @param {string} name @param {string} title @param {boolean} [multiline] */
export const editorialLocalized = (name, title, multiline = false) => {
  const field = localized(name, title, multiline);
  return defineField({
    ...field,
    description: "Required in EN, RU and SR; no website or other-language fallback.",
    validation: (Rule) => Rule.required(),
    fields: field.fields.map((locale) => ({
      ...locale,
      validation: (Rule) => Rule.required().custom(editorialText),
    })),
  });
};

/** @param {string} name @param {string} title @param {ReturnType<typeof defineField>[]} fields */
export const editorialSection = (name, title, fields) => defineField({
  ...section(name, title, fields),
  validation: (Rule) => Rule.required(),
});

/** @param {unknown} value @returns {Record<string, unknown> | null} */
const imageObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? /** @type {Record<string, unknown>} */ (value) : null;

/** @param {string} name @param {string} title */
export const editorialPhoto = (name, title) => defineField({
  ...photo(name, title),
  validation: (Rule) => [Rule.required().custom(async (value, context) => {
    const input = imageObject(value), asset = imageObject(input?.asset);
    const ref = asset?._ref;
    const match = typeof ref === "string" && /^image-([a-f0-9]{40})-([1-9]\d{0,4})x([1-9]\d{0,4})-(jpg|png|webp)$/.exec(ref);
    if (!input || !asset || !match || "_ref" in input || "_id" in input || "url" in asset)
      return "Add a canonical JPEG, PNG or WebP image asset.";
    const crop = imageObject(input.crop), hotspot = imageObject(input.hotspot);
    /** @param {Record<string, unknown>} entry @param {string[]} keys @returns {entry is Record<string, number>} */
    const bounded = (entry, keys) => keys.every((key) =>
      typeof entry[key] === "number" && Number.isFinite(entry[key]) && entry[key] >= 0 && entry[key] <= 1);
    if ((input.crop !== undefined && !crop) || (crop && (!bounded(crop, ["top", "bottom", "left", "right"]) ||
      crop.left + crop.right >= 1 || crop.top + crop.bottom >= 1)))
      return "Use a valid crop with a visible image area.";
    // Match the installed image URL builder's rounded source-pixel rectangle.
    if (crop && (Math.round(Number(match[2]) - crop.right * Number(match[2]) - Math.round(crop.left * Number(match[2]))) < 1 ||
      Math.round(Number(match[3]) - crop.bottom * Number(match[3]) - Math.round(crop.top * Number(match[3]))) < 1))
      return "The crop must retain at least one source pixel in each dimension.";
    if (input.hotspot !== undefined && (!hotspot || !bounded(hotspot, ["x", "y", "width", "height"]) ||
      hotspot.width === 0 || hotspot.height === 0))
      return "Use a valid hotspot with non-zero width and height.";
    const stored = await context.getClient({apiVersion: "2025-02-19"}).fetch(
      '*[_id == $id][0]{_id, _type, mimeType, extension}', {id: ref},
    );
    return stored?._id === ref && stored._type === "sanity.imageAsset" &&
      stored.extension === match[4] && stored.mimeType === `image/${match[4] === "jpg" ? "jpeg" : match[4]}`
      ? true : "The image asset must exist and match its JPEG, PNG or WebP type.";
  }), Rule.custom(resolutionWarning).warning()],
});

/** @param {boolean} [handwritten] @param {boolean} [alt] */
export const editorial = (handwritten = false, alt = true) => [
  editorialLocalized("eyebrow", "Small heading"),
  editorialLocalized("title", "Heading", true),
  editorialLocalized("description", "Description", true),
  ...(handwritten ? [editorialLocalized("handwritten", "Handwritten caption", true)] : []),
  ...(alt ? [editorialLocalized("alt", "Photo description (accessibility)")] : []),
];
/** @param {string} name @param {string} title @param {boolean} [description] */
export const card = (name, title, description = true) =>
  editorialSection(name, title, [
    editorialLocalized("title", "Title"),
    ...(description ? [editorialLocalized("description", "Description", true)] : []),
    editorialLocalized("alt", "Photo description (accessibility)"),
    editorialPhoto("photo", "Photo"),
  ]);
