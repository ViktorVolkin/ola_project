import {imagePresentation} from "./image";

/** Finite storage boundaries for this pilot only. No display strings are cleaned
 * or reconstructed. `id` is domain identity; `_key` is source identity. */
export const pilotGroups = {
  cards: {page: "bouquetsPage", type: "editorialCardsItem", keys: ["cardSoft", "cardNatural", "cardPeachy", "cardWild", "cardSunset", "cardLavender", "cardGarden", "cardBeauty"], ids: ["bouquet-soft-romance", "bouquet-natural-airy", "bouquet-peachy-mood", "bouquet-wild-beauty", "bouquet-sunset", "bouquet-lavender-haze", "bouquet-garden-style", "bouquet-natural-beauty"]},
  seasons: {page: "bouquetsPage", type: "editorialSeasonsItem", keys: ["spring", "summer", "autumn", "winter"], ids: ["spring", "summer", "autumn", "winter"]},
  categories: {page: "balloonsPage", type: "editorialCategoryCard", keys: ["sets", "balloons", "gifts", "personalised"], ids: ["sets", "balloons", "gifts", "personalised"]},
  favourites: {page: "balloonsPage", type: "editorialFavouriteCard", keys: ["blush", "birthday", "colourful", "neutral"], ids: ["blush", "birthday", "colourful", "neutral"]},
  personalisation: {page: "balloonsPage", type: "editorialGiftOption", keys: ["chocolates", "teddy", "card", "personalisation"], ids: ["chocolates", "teddy", "card", "personalisation"]},
} as const;
export type PilotGroup = keyof typeof pilotGroups;
export const bouquetCardSources = {
  "bouquet-soft-romance": ["cardSoft", "card1"], "bouquet-natural-airy": ["cardNatural", "card2"],
  "bouquet-peachy-mood": ["cardPeachy", "card3"], "bouquet-wild-beauty": ["cardWild", "card4"],
  "bouquet-sunset": ["cardSunset", "card5"], "bouquet-lavender-haze": ["cardLavender", "card6"],
  "bouquet-garden-style": ["cardGarden", "card7"], "bouquet-natural-beauty": ["cardBeauty", "card8"],
} as const;
export type PilotSourcePaths = Readonly<Record<string, string>>;
export type PilotView = {value: Record<string, unknown>; sourcePaths: PilotSourcePaths};
const record = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (v: object, key: string) => Object.hasOwn(v, key);
const text = (v: unknown) => typeof v === "string" && !!v.trim() && v.length <= 10000 && !/[<>]/.test(v);
export function localized(v: unknown) {
  return record(v) && Object.keys(v).every(k => ["en", "ru", "sr", "_type"].includes(k)) &&
    (!own(v, "_type") || typeof v._type === "string") && ["en", "ru", "sr"].every(k => text(v[k]));
}
export function imagePayload(v: unknown): boolean {
  if (!record(v) || Object.keys(v).some(k => !["_type", "_key", "asset", "crop", "hotspot"].includes(k)) ||
    (own(v, "_type") && v._type !== "image") || (own(v, "_key") && typeof v._key !== "string")) return false;
  for (const [field, type, keys] of [
    ["asset", "reference", ["_ref", "_weak"]],
    ["crop", "sanity.imageCrop", ["top", "bottom", "left", "right"]],
    ["hotspot", "sanity.imageHotspot", ["x", "y", "width", "height"]],
  ] as const) {
    if (!own(v, field)) continue;
    const child = v[field];
    if (!record(child) || Object.keys(child).some(k => !["_type", ...keys].includes(k)) ||
      (own(child, "_type") && child._type !== type) || (field === "asset" && own(child, "_weak") && typeof child._weak !== "boolean")) return false;
  }
  return !!imagePresentation(v);
}
function payload(v: unknown, fields: readonly string[]) {
  return record(v) && Object.keys(v).every(k => [...fields, "_type"].includes(k)) &&
    (!own(v, "_type") || typeof v._type === "string") &&
    fields.every(k => k === "photo" ? imagePayload(v[k]) : localized(v[k]));
}
/** SDK data-attribute path suffixes are deliberately not parsed as GROQ. Only
 * exact known semantic boundary prefixes can change; images gain no locale. */
export function pilotSourcePath(paths: PilotSourcePaths, path: string): string {
  const base = Object.keys(paths).find(key => path === key || path.startsWith(`${key}.`));
  return base ? paths[base] + path.slice(base.length) : path;
}
function readGroup(root: Record<string, unknown>, group: PilotGroup, paths: Record<string, string>): boolean {
  const spec = pilotGroups[group];
  const flat = group === "cards" || group === "seasons";
  const fields = flat ? ["title", "photo"] : group === "categories" ? ["title", "description", "imageAlt", "photo"] : ["title", "imageAlt", "photo"];
  const container = flat ? root : root[group];
  if (!record(container)) return false;
  const target = flat ? group : "items";
  const oldPairs = spec.keys.map((key, index) => flat ? [key, group === "cards" ? `card${index + 1}` : `seasonal${key[0].toUpperCase()}${key.slice(1)}`] : [key]);
  const oldKeys = oldPairs.flat();
  const native = own(container, target);
  if (native && oldKeys.some(key => own(container, key))) return false;
  if (!flat) {
    const keep = group === "favourites" ? ["eyebrow", "title"] : group === "personalisation" ? ["eyebrow", "title", "body", "imageAlt", "photo"] : [];
    if (Object.keys(container).some(k => !["_type", ...(native ? ["items"] : oldKeys), ...keep].includes(k))) return false;
  }
  if (!native) {
    // Transitional published reads: one complete OLD group OR one NEW group,
    // never merging or substituting defaults. Remove only after data rollout.
    return oldPairs.every(pair => flat ? localized(container[pair[0]]) && imagePayload(container[pair[1]]) : payload(container[pair[0]], fields));
  }
  const items = container[target];
  if (!Array.isArray(items) || items.length !== spec.keys.length) return false;
  const sourceKeys = new Set<string>(), domainIds = new Set<string>();
  for (let index = 0; index < items.length; index++) {
    const item: unknown = items[index];
    if (!record(item) || item._type !== spec.type || item._key !== spec.keys[index] || item.id !== spec.ids[index] ||
      typeof item._key !== "string" || typeof item.id !== "string" || sourceKeys.has(item._key) || domainIds.has(item.id) ||
      Object.keys(item).some(k => !["_type", "_key", "id", ...(flat ? fields : ["value"])].includes(k)) ||
      !payload(flat ? {title: item.title, photo: item.photo} : item.value, fields)) return false;
    sourceKeys.add(item._key); domainIds.add(item.id);
  }
  // Copy the bounded view, not the content. Retain the exact source objects and
  // identity lookup separately; GROQ projects the original arrays unchanged.
  for (const [index, pair] of oldPairs.entries()) {
    const item = items[index] as Record<string, unknown>;
    const base = `${flat ? group : `${group}.items`}[_key==${JSON.stringify(item._key)}]`;
    if (flat) {
      container[pair[0]] = item.title; container[pair[1]] = item.photo;
      paths[pair[0]] = `${base}.title`; paths[pair[1]] = `${base}.photo`;
    } else {
      container[pair[0]] = item.value;
      paths[`${group}.${pair[0]}`] = `${base}.value`;
    }
  }
  return true;
}
/** One adapter per semantic page boundary. Input arrays are never mutated. */
export function bouquetsStorageView(input: unknown): PilotView | null {
  if (!record(input)) return null;
  const value = {...input}, sourcePaths = {};
  return readGroup(value, "cards", sourcePaths) && readGroup(value, "seasons", sourcePaths) ? {value, sourcePaths} : null;
}
export function balloonsStorageView(input: unknown): PilotView | null {
  if (!record(input)) return null;
  const value = {...input}, sourcePaths = {};
  for (const group of ["categories", "favourites", "personalisation"] as const) {
    if (!record(input[group])) return null;
    value[group] = {...input[group]};
    if (!readGroup(value, group, sourcePaths)) return null;
  }
  return {value, sourcePaths};
}
