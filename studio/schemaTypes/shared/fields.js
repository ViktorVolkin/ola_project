import { defineField } from "sanity";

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
  // Preserve existing page schema behavior.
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
    options: {
      hotspot: true,
      accept: "image/jpeg,image/png,image/webp",
    },
  });
/** @param {boolean} [handwritten] @param {boolean} [alt] */
export const editorial = (handwritten = false, alt = true) => [
  localized("eyebrow", "Small heading"),
  localized("title", "Heading", true),
  localized("description", "Description", true),
  ...(handwritten ? [localized("handwritten", "Handwritten caption", true)] : []),
  ...(alt ? [localized("alt", "Photo description (accessibility)")] : []),
];
/** @param {string} name @param {string} title @param {boolean} [description] */
export const card = (name, title, description = true) =>
  section(name, title, [
    localized("title", "Title"),
    ...(description ? [localized("description", "Description", true)] : []),
    localized("alt", "Photo description (accessibility)"),
    photo("photo", "Photo"),
  ]);
