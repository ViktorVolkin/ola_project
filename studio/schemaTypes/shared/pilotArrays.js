import {defineField, defineArrayMember} from "sanity";
import {editorialLocalized as localized, editorialPhoto as photo} from "./fields.js";

// Explicit domain IDs from src/content/bouquets.ts and balloonsShape().
// Technical source keys are independent fields, never localized display copy.
const groups = {
  cards: {type: "editorialCardsItem", keys: ["cardSoft", "cardNatural", "cardPeachy", "cardWild", "cardSunset", "cardLavender", "cardGarden", "cardBeauty"], ids: ["bouquet-soft-romance", "bouquet-natural-airy", "bouquet-peachy-mood", "bouquet-wild-beauty", "bouquet-sunset", "bouquet-lavender-haze", "bouquet-garden-style", "bouquet-natural-beauty"]},
  seasons: {type: "editorialSeasonsItem", keys: ["spring", "summer", "autumn", "winter"], ids: ["spring", "summer", "autumn", "winter"]},
  categories: {type: "editorialCategoryCard", keys: ["sets", "balloons", "gifts", "personalised"], ids: ["sets", "balloons", "gifts", "personalised"]},
  favourites: {type: "editorialFavouriteCard", keys: ["blush", "birthday", "colourful", "neutral"], ids: ["blush", "birthday", "colourful", "neutral"]},
  personalisation: {type: "editorialGiftOption", keys: ["chocolates", "teddy", "card", "personalisation"], ids: ["chocolates", "teddy", "card", "personalisation"]},
};
/** @param {keyof typeof groups} group @param {'dialog' | 'popover'} [modal] */
export function pilotArray(group, modal = "dialog") {
  const spec = groups[group], flat = group === "cards" || group === "seasons";
  const fields = [localized("title", "Title"),
    ...(group === "categories" ? [localized("description", "Description", true)] : []),
    ...(!flat ? [localized("imageAlt", "Photo description")] : []), photo("photo", "Photo")];
  return defineField({
    name: flat ? group : "items", title: flat ? group : "Cards", type: "array",
    description: "Fixed semantic slots. Edit text and photo; technical identity and order must not change.",
    options: {sortable: false, modal: {type: modal, width: "auto"}},
    validation: Rule => Rule.required().length(spec.keys.length).custom(value => {
      if (!Array.isArray(value) || value.length !== spec.keys.length) return "Keep every fixed slot.";
      return value.every((entry, index) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
        const item = /** @type {Record<string, unknown>} */ (entry);
        return item._type === spec.type && item._key === spec.keys[index] && item.id === spec.ids[index] &&
          Object.keys(item).every(key => ["_type", "_key", "id", ...(flat ? ["title", "photo"] : ["value"])].includes(key));
      })
        ? true : "Keep the allowed source key, domain ID and fixed slot order.";
    }),
    of: [defineArrayMember({
      name: spec.type, title: "Editorial card", type: "object",
      fields: [defineField({name: "id", title: "Domain identity", type: "string", readOnly: true,
        options: {list: spec.ids}, validation: Rule => Rule.required().custom(value => typeof value === "string" && spec.ids.includes(value) ? true : "Use an allowed domain ID.")}),
        ...(flat ? fields : [defineField({name: "value", title: "Content", type: "object", fields, validation: Rule => Rule.required()})])],
      preview: {select: {title: flat ? "title.en" : "value.title.en", subtitle: "id", media: flat ? "photo" : "value.photo"}},
    })],
  });
}
