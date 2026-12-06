import {describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {createDataAttribute} from "next-sanity";
import {jsonPath, studioPathToJsonPath, resolveEditInfo, jsonPathToStudioPath, studioPath} from "@sanity/client/csm";
import {createRequire} from "node:module";
import {balloonsStorageView, bouquetsStorageView, pilotSourcePath, pilotGroups} from "@/content/sanity/pilot-arrays";
import {parseBalloons} from "@/content/sanity/balloons";
import {parseBouquets, type BouquetCopy} from "@/content/sanity/bouquets";
import {balloonsEditing} from "@/components/widgets/BalloonsBlocks/balloonsEditing";
import {createPageEditing} from "@/content/sanity/editing";
import {collectionCategories, collectionEditorialTitle, type CollectionId} from "@/content/catalogCollections";
import {BALLOONS_QUERY, BOUQUETS_QUERY} from "@/content/sanity/queries";
import {studioUrl} from "@/content/sanity/preview-policy";
import {syntheticPilotDocument, legacyPilotDocument} from "./sanity-attribute-pilot.fixture";
import {pilotReadConfig, pilotResource, pilotImageRemotePattern} from "@/content/sanity/pilot-config";
const {parse, evaluate} = createRequire(import.meta.url)("groq-js");
type Obj = Record<string, unknown>;
const decode = (page: string, value: unknown, locale: "en" | "ru" | "sr") => page === "bouquetsPage" ? parseBouquets(value, locale, {} as BouquetCopy) : parseBalloons(value, locale);
const adapter = (page: string, value: unknown) => page === "bouquetsPage" ? bouquetsStorageView(value) : balloonsStorageView(value);

describe.each(["bouquetsPage", "balloonsPage"] as const)("synthetic five-group boundary %s", page => {
  it.each(["en", "ru", "sr"] as const)("preserves the full frontend contract in %s, input untouched", locale => {
    const native=syntheticPilotDocument(page), before=structuredClone(native), legacy=legacyPilotDocument(native);
    const current=decode(page,native,locale), previous=decode(page,legacy,locale);
    expect(current).not.toBeNull(); expect(previous).not.toBeNull();
    expect({...current, sourcePaths: {}}).toEqual(previous);
    expect(native).toEqual(before);
  });
  it("retains source identity through native GROQ projections", async () => {
    const doc=syntheticPilotDocument(page), query=page === "bouquetsPage" ? BOUQUETS_QUERY : BALLOONS_QUERY;
    const result=await (await evaluate(parse(query),{dataset:[doc]})).get();
    for (const [group, spec] of Object.entries(pilotGroups)) if (spec.page===page) expect(result[group]).toEqual(doc[group]);
    expect(decode(page,result,"en")).not.toBeNull();
  });
  it.each(["mixed","duplicate-key","duplicate-id","unknown-type","wrong-order","missing-member","unknown-item","missing-locale","unknown-locale","null-title"])("rejects %s without old+new merge", fault => {
    const doc=syntheticPilotDocument(page);
    const group=page === "bouquetsPage" ? "cards" : "categories";
    const container=page === "bouquetsPage" ? doc : doc.categories as Obj;
    const items=(page === "bouquetsPage" ? doc.cards : container.items) as Obj[];
    if (fault === "mixed") container[page === "bouquetsPage" ? "cardSoft" : "sets"]={};
    if (fault === "duplicate-key") items[1]._key=items[0]._key;
    if (fault === "duplicate-id") items[1].id=items[0].id;
    if (fault === "unknown-type") items[0]._type="unknown";
    if (fault === "wrong-order") items.reverse();
    if (fault === "missing-member") items.pop();
    if (fault === "unknown-item") items[0].extra="unknown";
    const payload=group === "cards" ? items[0] : items[0].value as Obj;
    if (fault === "missing-locale") delete (payload.title as Obj).sr;
    if (fault === "unknown-locale") (payload.title as Obj).xx="unknown";
    if (fault === "null-title") payload.title=null;
    expect(adapter(page,doc)).toBeNull(); expect(decode(page,doc,"en")).toBeNull();
  });
});

it.each(["en", "ru", "sr"] as const)("native SDK annotations select correct source key/text/image in %s", locale => {
  for (const page of ["bouquetsPage","balloonsPage"] as const) {
    const view=adapter(page,syntheticPilotDocument(page))!;
    const editing=page === "balloonsPage" ? balloonsEditing(locale,true,view.sourcePaths) : null;
    const bouquetEditing=createPageEditing({documentId:page,documentType:page,locale,enabled:true,sourcePath:path=>pilotSourcePath(view.sourcePaths,path)});
    for (const [old,path] of Object.entries(view.sourcePaths)) {
      const whole=path.endsWith(".value");
      const textOld=whole ? `${old}.title` : old;
      const image=whole || path.endsWith(".photo");
      if (whole || path.endsWith(".title")) {
        const expected=createDataAttribute({id:page,type:page,projectId:"zhn2ddaj",dataset:"production",baseUrl:studioUrl(),path:`${path}${whole ? ".title" : ""}.${locale}`}).toString();
        expect(editing ? editing(textOld) : bouquetEditing.text(textOld)).toBe(expected);
      }
      if (image) {
        const oldImage=whole ? `${old}.photo` : old;
        const expected=createDataAttribute({id:page,type:page,projectId:"zhn2ddaj",dataset:"production",baseUrl:studioUrl(),path:`${path}${whole ? ".photo" : ""}`}).toString();
        expect(editing ? editing(oldImage,true) : bouquetEditing.image(oldImage)).toBe(expected);
        expect(pilotSourcePath(view.sourcePaths,`${oldImage}.asset`)).toBe(`${path}${whole ? ".photo" : ""}.asset`);
      }
    }
  }
});
it("all collection captions preserve exact locale values and business IDs in both formats", () => {
  const bouquets=syntheticPilotDocument("bouquetsPage"), balloons=syntheticPilotDocument("balloonsPage");
  for (const id of Object.keys(collectionCategories) as CollectionId[]) {
    const doc=id.startsWith("bouquet-") ? bouquets : balloons;
    expect(collectionEditorialTitle(id,doc)).toEqual(collectionEditorialTitle(id,legacyPilotDocument(doc)));
    expect(collectionEditorialTitle(id,doc)).toMatchObject({en:expect.any(String),ru:expect.any(String),sr:expect.any(String)});
  }
});
it("preserves original nested _type and exact localized object/source identity", () => {
  const doc=syntheticPilotDocument("balloonsPage"), item=((doc.categories as Obj).items as Obj[])[0];
  (item.value as Obj)._type="original-slot-type";
  const view=balloonsStorageView(doc)!;
  expect((view.value.categories as Obj).sets).toBe(item.value);
  expect(((view.value.categories as Obj).sets as Obj)._type).toBe("original-slot-type");
});

it.each(Object.keys(pilotGroups) as (keyof typeof pilotGroups)[])("native SDK resolves synthetic keyed CSM for %s (not live VE)", group => {
  const spec = pilotGroups[group], flat = group === "cards" || group === "seasons";
  for (const [index,key] of spec.keys.entries()) for (const field of ["title","photo"]) {
    const resultPath = flat ? [group,index,field] : [group,"items",index,"value",field];
    const expected = `${flat ? group : `${group}.items`}[_key=="${key}"].${flat ? "" : "value."}${field}`;
    const csm = {documents:[{_id:spec.page,_type:spec.page,_projectId:"zhn2ddaj",_dataset:"staging"}], paths:[jsonPath(studioPathToJsonPath(expected))],
      mappings:{[jsonPath(resultPath)]:{type:"value" as const,source:{type:"documentValue" as const,document:0,path:0}}}};
    const info = resolveEditInfo({resultSourceMap:csm,resultPath,studioUrl:"http://localhost:3333"})!;
    expect(info.id).toBe(spec.page);expect(info.dataset).toBe("staging");
    expect(studioPath.toString(jsonPathToStudioPath(typeof info.path === "string" ? studioPathToJsonPath(info.path) : info.path))).toBe(expected);
    const literal={...csm,mappings:{[jsonPath(resultPath)]:{type:"value" as const,source:{type:"literal" as const,value:"synthetic"}}}};
    expect(resolveEditInfo({resultSourceMap:literal,resultPath,studioUrl:"http://localhost:3333"})).toBeUndefined();
  }
});

it("dedicated inactive Next pilot config rejects aliases/overrides before SDK initialization", () => {
  const initialize=vi.fn();
  for (const target of [undefined,{}, {...pilotResource,dataset:"production"},{...pilotResource,dataset:"Staging"},{...pilotResource,dataset:" staging"},{...pilotResource,dataset:"staging "},{...pilotResource,dataset:""},{...pilotResource,projectId:"other"},{...pilotResource,url:"https://production.invalid"}]) {
    expect(()=>initialize(pilotReadConfig(target))).toThrow("Denied pilot target");
  }
  expect(initialize).not.toHaveBeenCalled();
  expect(pilotReadConfig(pilotResource)).toEqual({...pilotResource,apiVersion:"2025-02-19",useCdn:false,perspective:"published",stega:false,maxRetries:0});
  expect(pilotImageRemotePattern.pathname).toBe("/images/zhn2ddaj/staging/**");
});

it.each(Object.keys(pilotGroups) as (keyof typeof pilotGroups)[])("all fixed %s member identities/order/nested fields fail closed", group => {
  const spec=pilotGroups[group];
  for (const fault of ["key","id","type","order","unknown-value","unknown-image","unknown-reference","mixed-null"]) {
    const doc=syntheticPilotDocument(spec.page);
    const flat=group === "cards" || group === "seasons";
    const parent=flat ? doc : doc[group] as Obj;
    const items=parent[flat ? group : "items"] as Obj[];
    const value=flat ? items[0] : items[0].value as Obj;
    if (fault === "key") items[1]._key=items[0]._key;
    if (fault === "id") items[1].id=items[0].id;
    if (fault === "type") items[0]._type="unknown";
    if (fault === "order") items.reverse();
    if (fault === "unknown-value") value.extra="unknown";
    if (fault === "unknown-image") (value.photo as Obj)._system={opaque:null};
    if (fault === "unknown-reference") ((value.photo as Obj).asset as Obj)._type="crossDatasetReference";
    if (fault === "mixed-null") parent[spec.keys[0]]=null;
    expect(adapter(spec.page,doc),`${group}: ${fault}`).toBeNull();
  }
});
