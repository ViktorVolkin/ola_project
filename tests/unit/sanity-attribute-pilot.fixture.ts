import {studioConfig} from "./studio-config.fixture";
import {s3Groups} from "@/content/sanity/s3-arrays";

type Obj = Record<string, unknown>;
type Field = {name: string; type: string; fields?: Field[]; of?: Field[]};
const syntheticImage = () => ({_type: "image", asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-jpg`}, crop: {_type: "sanity.imageCrop", top: 0.1, bottom: 0.125, left: 0, right: 0.05}, hotspot: {_type: "sanity.imageHotspot", x: 0.4, y: 0.5, width: 0.2, height: 0.3}});
/** Generated SYNTHETIC content from current schema, never an owner export. */
export function syntheticPilotDocument(page: "bouquetsPage" | "balloonsPage" | "homePage" | "weddingsPage" | "aboutPage" | "contactPage"): Obj {
  const schema = studioConfig.schema.types.find(type => type.name === page) as Field;
  function fields(definitions: Field[], path = ""): Obj {
    return Object.fromEntries(definitions.filter(field => field.type !== "seoSettings").map(field => {
      const p = path ? `${path}.${field.name}` : field.name;
      if (field.type === "array") {
        const member = field.of![0];
        const spec = s3Groups.find(spec => spec.page === page && spec.target === p && spec.item_type === member.name)!;
        if (!spec) throw Error(`Missing S3 fixture spec ${page}.${p}`);
        return [field.name, spec.entries.map(entry => ({_key: entry.key, _type: spec.item_type, ...fields(member.fields!, `${p}.${entry.key}`), id: entry.id}))];
      }
      if (field.type === "image") return [field.name, syntheticImage()];
      if (field.fields) return [field.name, fields(field.fields, p)];
      return [field.name, field.name === "ru" ? `Синтетический пример ${p}` : field.name === "sr" ? `Sintetički primer ${p}` : `Synthetic example ${p}`];
    }));
  }
  return {_id: page, _type: page, _rev: "synthetic-revision", ...fields(schema.fields!)};
}
export function legacyPilotDocument(native: Obj): Obj {
  const doc = structuredClone(native);
  function parent(path: string): [Obj, string] {
    const parts = path.split("."), key = parts.pop()!;
    return [parts.reduce<Obj>((node, part) => node[part] as Obj, doc), key];
  }
  for (const spec of s3Groups.filter(spec => spec.page === doc._type)) {
    const [container, name] = parent(spec.target);
    const items = container[name] as Obj[];
    if (!Array.isArray(items)) throw Error(`Missing native fixture array ${spec.name}`);
    for (const [index, entry] of spec.entries.entries()) {
      for (const [field, path] of Object.entries(entry.fields)) {
        const [old, key] = parent(path);
        old[key] = items[index][field];
      }
    }
    delete container[name];
  }
  return doc;
}
