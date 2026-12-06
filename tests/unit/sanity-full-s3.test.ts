import {describe, expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({draftMode: async () => ({isEnabled: true})}));
vi.mock("next-intl/server", () => ({getLocale: async () => "ru"}));
import {createDataAttribute} from "next-sanity";
import {s3Groups, s3StorageView} from "@/content/sanity/s3-arrays";
import {pilotSourcePath} from "@/content/sanity/pilot-arrays";
import {parseHome, parsePreviewHome} from "@/content/sanity/home";
import {parseWeddings, parsePreviewWeddings} from "@/content/sanity/weddings";
import {parseAbout, parsePreviewAbout} from "@/content/sanity/about";
import {parseContact, parsePreviewContact} from "@/content/sanity/contact";
import {contactShape} from "@/content/sanity/shapes";
import {homeEditing} from "@/components/widgets/HomeBlocks/HomeCommon/homeEditing";
import {aboutEditing} from "@/components/widgets/AboutBlocks/aboutEditing";
import {weddingsEditing} from "@/components/widgets/WeddingsBlocks/WeddingsCommon/weddingsEditing";
import {contactEditing} from "@/components/widgets/ContactBlocks/contactEditing";
import {studioUrl} from "@/content/sanity/preview-policy";
import {syntheticPilotDocument, legacyPilotDocument} from "./sanity-attribute-pilot.fixture";

type Obj = Record<string, unknown>;
type Locale = "en" | "ru" | "sr";
const pages = ["homePage", "weddingsPage", "aboutPage", "contactPage"] as const;
const decoders = {
  homePage: {published: parseHome, draft: (v: unknown, l: Locale) => parsePreviewHome(v, l, null)},
  weddingsPage: {published: parseWeddings, draft: (v: unknown, l: Locale) => parsePreviewWeddings(v, l, null)},
  aboutPage: {published: parseAbout, draft: (v: unknown, l: Locale) => parsePreviewAbout(v, l, null)},
  contactPage: {published: (v: unknown, l: Locale) => parseContact(v, l, contactShape()), draft: (v: unknown, l: Locale) => parsePreviewContact(v, l, contactShape(), null)},
};
function get(doc: Obj, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => (value as Obj)[key], doc);
}
function put(doc: Obj, path: string, value: unknown) {
  const parts = path.split("."), key = parts.pop()!;
  const parent = parts.reduce<Obj>((node, part) => node[part] as Obj, doc);
  parent[key] = value;
}

describe.each(pages)("S3 storage contract: %s", page => {
  it.each(["en", "ru", "sr"] as const)("preserves published and draft frontend copy/media in %s", locale => {
    const native = syntheticPilotDocument(page), before = structuredClone(native);
    const old = legacyPilotDocument(native), decoder = decoders[page];
    const result = decoder.published(native, locale), previous = decoder.published(old, locale);
    expect(result).not.toBeNull(); expect(previous).not.toBeNull();
    expect({...result, sourcePaths: {}}).toEqual(previous);
    const draft = {...native, _id: `drafts.${page}`};
    const oldDraft = {...old, _id: `drafts.${page}`};
    expect({...decoder.draft(draft, locale), sourcePaths: {}}).toEqual(decoder.draft(oldDraft, locale));
    expect(native).toEqual(before);
    expect(decoder.published(draft, locale)).toBeNull();
  });
  it("maps every source field to its own keyed native item, rejecting bad groups", () => {
    for (const spec of s3Groups.filter(group => group.page === page)) {
      const native = syntheticPilotDocument(page);
      const view = s3StorageView(native, page)!;
      expect(view).not.toBeNull();
      for (const [index, entry] of spec.entries.entries()) {
        for (const [field, path] of Object.entries(entry.fields)) {
          expect(get(view.value, path)).toBe((get(native, spec.target) as Obj[])[index][field]);
          expect(pilotSourcePath(view.sourcePaths, path)).toBe(`${spec.target}[_key=="${entry.key}"].${field}`);
        }
      }
      for (const fault of ["mixed", "key", "id", "type", "order", "short", "unknown", "missing-value", "null-value"]) {
        const doc = syntheticPilotDocument(page), items = get(doc, spec.target) as Obj[];
        if (fault === "mixed") put(doc, Object.values(spec.entries[0].fields)[0], null);
        if (fault === "key") items[0]._key = "wrong";
        if (fault === "id") items[0].id = "wrong";
        if (fault === "type") items[0]._type = "wrong";
        if (fault === "order") items.reverse();
        if (fault === "short") items.pop();
        if (fault === "unknown") items[0].unknown = null;
        if (fault === "missing-value") delete items[0][Object.keys(spec.entries[0].fields)[0]];
        if (fault === "null-value") items[0][Object.keys(spec.entries[0].fields)[0]] = null;
        expect(s3StorageView(doc, page), `${spec.name}:${fault}`).toBeNull();
        expect(decoders[page].published(doc, "ru")).toBeNull();
      }
    }
  });
});

it("routes real editing helper annotations to keyed slots, including nested media and About semantic paths", async () => {
  vi.stubEnv("SANITY_API_READ_TOKEN", "synthetic");
  vi.stubEnv("SANITY_PREVIEW_ORIGIN", "http://localhost:3001");
  try {
    const view = (page: typeof pages[number]) => s3StorageView(syntheticPilotDocument(page), page)!.sourcePaths;
    const home = await homeEditing(view("homePage"));
    const weddings = weddingsEditing("ru", true, view("weddingsPage"));
    const about = aboutEditing("ru", true, view("aboutPage"));
    const contact = contactEditing("ru", true, view("contactPage"));
    const expected = (page: string, path: string) => createDataAttribute({id: page, type: page, projectId: "zhn2ddaj", dataset: "production", baseUrl: studioUrl(), path}).toString();
    expect(home("services.flowers.title")).toBe(expected("homePage", 'services.items[_key=="flowers"].value.title.ru'));
    expect(home("extras.card.photo", true)).toBe(expected("homePage", 'extras.items[_key=="card"].value.photo'));
    expect(weddings("process.step2.description")).toBe(expected("weddingsPage", 'process.items[_key=="step2"].value.description.ru'));
    expect(weddings("categories.weddings.photo", true)).toBe(expected("weddingsPage", 'categories.items[_key=="weddings"].value.photo'));
    expect(about("story.paragraphs.0")).toBe(expected("aboutPage", 'story.paragraphs[_key=="paragraph1"].text.ru'));
    expect(about("style.photo2", true)).toBe(expected("aboutPage", 'style.items[_key=="photo2"].photo'));
    expect(about("why.reasons.2.description")).toBe(expected("aboutPage", 'why.items[_key=="reason3"].value.description.ru'));
    expect(contact("q7")).toBe(expected("contactPage", 'faqItems[_key=="q7"].question.ru'));
    expect(contact("custom.photo", true)).toBe(expected("contactPage", 'topics[_key=="custom"].media.photo'));
    expect(contact("custom.photo.asset", true)).toBe(expected("contactPage", 'topics[_key=="custom"].media.photo.asset'));
  } finally {vi.unstubAllEnvs();}
});
