import {defineField, defineArrayMember} from "sanity";
import manifest from "./s3-manifest.json" with {type: "json"};

/**
 * @typedef {ReturnType<typeof defineField> & {
 *   fields?: SchemaField[],
 *   group?: string | string[],
 *   title?: string
 * }} SchemaField
 */

/** Construct native arrays from the existing field definitions, retaining the
 * field rules, translation types, titles and optional unrelated fields. The
 * finite manifest is shared with runtime and offline migration. */
/**
 * @param {string} page
 * @param {SchemaField[]} legacyFields
 * @returns {SchemaField[]}
 */
export function s3Fields(page, legacyFields) {
  let fields = legacyFields;
  for (const spec of manifest.filter(group => group.page === page)) {
    const parentPath = spec.target.split(".").slice(0, -1);
    const target = spec.target.split(".").at(-1);
    if (!target) throw Error(`Missing S3 schema target: ${page}.${spec.target}`);
    const sources = new Set(spec.entries.flatMap(entry => Object.values(entry.fields)));
    const first = spec.entries[0];
    /**
     * @param {string} path
     * @returns {SchemaField}
     */
    const sourceField = path => {
      /** @type {{fields?: SchemaField[]}} */
      let parent = {fields: legacyFields};
      /** @type {SchemaField | undefined} */
      let field;
      for (const key of path.split(".")) {
        field = parent.fields?.find(child => child.name === key);
        if (!field) throw Error(`Missing S3 schema source: ${page}.${path}`);
        parent = field;
      }
      if (!field) throw Error(`Missing S3 schema source: ${page}.${path}`);
      return field;
    };
    const memberFields = Object.entries(first.fields).map(([name, path]) => {
      const field = {...sourceField(path)};
      delete field.group;
      // Existing field validation and nested object types are retained.
      /** @type {Record<string, string>} */
      const titles = {value: "Content", title: "Title", body: "Body", alt: "Photo description", photo: "Photo", text: "Text", media: "Media", question: "Question", answer: "Answer"};
      return {...field, name, title: titles[name] ?? field.title};
    });
    const ids = spec.entries.map(entry => entry.id);
    const keys = spec.entries.map(entry => entry.key);
    const allowed = ["_type", "_key", "id", ...memberFields.map(field => field.name)];
    const titleField = spec.whole_fields ? `value.${spec.whole_fields[0]}.en` : `${memberFields[0].name}.en`;
    const media = spec.whole_fields?.includes("photo") ? "value.photo" : memberFields.some(field => field.name === "photo") ? "photo" : memberFields.some(field => field.name === "media") ? "media.photo" : undefined;
    const array = defineField({
      name: target, title: target === "items" ? "Items" : target, type: "array",
      description: "Fixed semantic slots. Edit content; keep the technical identity and order.",
      options: {sortable: false, modal: {type: "dialog", width: "auto"}},
      validation: Rule => Rule.required().length(keys.length).custom(value => {
        if (!Array.isArray(value) || value.length !== keys.length) return "Keep every fixed slot.";
        return value.every((item, index) => item && typeof item === "object" && !Array.isArray(item) &&
          "_type" in item && "_key" in item && "id" in item &&
          item._type === spec.item_type && item._key === keys[index] && item.id === ids[index] &&
          Object.keys(item).every(key => allowed.includes(key))) ? true : "Keep the allowed source key, domain ID and fixed slot order.";
      }),
      of: [defineArrayMember({
        name: spec.item_type, title: "Editorial item", type: "object",
        fields: [defineField({name: "id", title: "Domain identity", type: "string", readOnly: true,
          options: {list: ids}, validation: Rule => Rule.required().custom(value => typeof value === "string" && ids.includes(value) ? true : "Use an allowed domain ID.")}), ...memberFields],
        preview: {select: {title: titleField, subtitle: "id", ...(media ? {media} : {})}},
      })],
    });
    // Replace the first old field in place, preserving tab and section order.
    /**
     * @param {SchemaField[]} children
     * @param {string} [prefix]
     * @returns {SchemaField[]}
     */
    function replace(children, prefix = "") {
      /** @type {SchemaField[]} */
      const result = [];
      let inserted = false;
      for (const field of children) {
        const path = prefix ? `${prefix}.${field.name}` : field.name;
        if (sources.has(path)) {
          if (!inserted) {
            result.push({...array, ...(field.group ? {group: field.group} : {})});
            inserted = true;
          }
        } else if ((parentPath.join(".") === path || parentPath.join(".").startsWith(`${path}.`)) && field.fields) {
          result.push({...field, fields: replace(field.fields, path)});
        } else result.push(field);
      }
      return result;
    }
    fields = replace(fields);
  }
  return fields;
}
