import {studioConfig} from "./studio-config.fixture";
import {pilotGroups} from "@/content/sanity/pilot-arrays";

type Obj = Record<string, unknown>;
type Field = {name: string; type: string; fields?: Field[]; of?: Field[]};
const syntheticImage = () => ({_type: "image", asset: {_type: "reference", _ref: `image-${"a".repeat(40)}-1200x800-jpg`}, crop: {_type: "sanity.imageCrop", top: 0.1, bottom: 0.125, left: 0, right: 0.05}, hotspot: {_type: "sanity.imageHotspot", x: 0.4, y: 0.5, width: 0.2, height: 0.3}});
/** Generated SYNTHETIC content from current schema, never an owner export. */
export function syntheticPilotDocument(page: "bouquetsPage" | "balloonsPage"): Obj {
  const schema = studioConfig.schema.types.find(type => type.name === page) as Field;
  function fields(definitions: Field[], path = ""): Obj {
    return Object.fromEntries(definitions.map(field => {
      const p = path ? `${path}.${field.name}` : field.name;
      if (field.type === "array") {
        const member = field.of![0];
        const spec = Object.values(pilotGroups).find(spec => spec.type === member.name)!;
        return [field.name, spec.keys.map((key, index) => ({_key: key, _type: spec.type, ...fields(member.fields!, p), id: spec.ids[index]}))];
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
  for (const [group, spec] of Object.entries(pilotGroups)) {
    if (spec.page !== doc._type) continue;
    if (group === "cards" || group === "seasons") {
      const items = doc[group] as Obj[];
      items.forEach((item, index) => {
        const key = String(item._key);
        doc[key] = item.title;
        doc[group === "cards" ? `card${index + 1}` : `seasonal${key[0].toUpperCase()}${key.slice(1)}`] = item.photo;
      });
      delete doc[group];
    } else {
      const parent = doc[group] as Obj;
      (parent.items as Obj[]).forEach(item => {parent[String(item._key)] = item.value;});
      delete parent.items;
    }
  }
  return doc;
}
