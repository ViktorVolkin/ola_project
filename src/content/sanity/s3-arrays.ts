import manifest from "../../../studio/schemaTypes/shared/s3-manifest.json";
import {imagePayload, localized, type PilotView} from "./pilot-arrays";

type Obj = Record<string, unknown>;
type Entry = {key: string; id: string; fields: Record<string, string>};
export type S3Group = {name: string; page: string; target: string; item_type: string; entries: Entry[]; whole_fields: string[] | null; keep: string[]; level: number};
export const s3Groups: readonly S3Group[] = manifest as S3Group[];
const record = (v: unknown): v is Obj => v !== null && typeof v === "object" && !Array.isArray(v);
const own = (v: Obj, key: string) => Object.hasOwn(v, key);
function get(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((v, key) => record(v) && own(v, key) ? v[key] : undefined, value);
}
function present(value: Obj, path: string): boolean {
  const parts = path.split("."), key = parts.pop()!;
  const parent = parts.length ? get(value, parts.join(".")) : value;
  return record(parent) && own(parent, key);
}
// Only shallow-copy the objects on the path. Never modify raw CMS objects.
function put(value: Obj, path: string, payload: unknown) {
  const parts = path.split("."), key = parts.pop()!;
  let node = value;
  for (const part of parts) {
    const child = node[part];
    const next = record(child) ? {...child} : {};
    node[part] = next;
    node = next;
  }
  node[key] = payload;
}
function objectPayload(value: unknown, fields: readonly string[], validate: (key: string, value: unknown) => boolean): boolean {
  return record(value) && Object.keys(value).every(key => key === "_type" || fields.includes(key)) &&
    (!own(value, "_type") || typeof value._type === "string") && fields.every(key => validate(key, value[key]));
}
function leaf(key: string, value: unknown): boolean {
  if (key === "photo") return imagePayload(value);
  if (key === "media") return objectPayload(value, ["photo"], leaf);
  return localized(value);
}
/** Complete old OR complete native per group. Old data retains the existing
 * requested-locale decoder policy. Native arrays validate every required locale. */
export function s3StorageView(input: unknown, page: string): PilotView | null {
  if (!record(input) || input._type !== page) return null;
  const value = {...input}, sourcePaths: Record<string, string> = {};
  for (const spec of s3Groups.filter(group => group.page === page)) {
    const entries = spec.entries;
    const oldPaths = entries.flatMap(entry => Object.values(entry.fields));
    const native = present(input, spec.target);
    if (!native) {
      if (!oldPaths.every(path => present(input, path))) return null;
      continue;
    }
    if (oldPaths.some(path => present(input, path))) return null;
    if (spec.whole_fields) {
      const parent = get(input, spec.target.split(".").slice(0, -1).join("."));
      if (!record(parent) || Object.keys(parent).some(key => !["_type", "items", ...spec.keep].includes(key))) return null;
    }
    const items = get(input, spec.target);
    if (!Array.isArray(items) || items.length !== entries.length) return null;
    for (const [index, entry] of entries.entries()) {
      const item: unknown = items[index];
      const fields = Object.keys(entry.fields);
      if (!record(item) || item._type !== spec.item_type || item._key !== entry.key || item.id !== entry.id ||
        Object.keys(item).some(key => !["_type", "_key", "id", ...fields].includes(key))) return null;
      for (const [field, old] of Object.entries(entry.fields)) {
        const payload = item[field];
        if (!(field === "value" && spec.whole_fields ? objectPayload(payload, spec.whole_fields, leaf) : leaf(field, payload))) return null;
        put(value, old, payload);
        sourcePaths[old] = `${spec.target}[_key==${JSON.stringify(entry.key)}].${field}`;
      }
    }
  }
  return {value, sourcePaths};
}
