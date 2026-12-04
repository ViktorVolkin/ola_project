import {expect, it, vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseContact, parsePreviewContact} from "@/content/sanity/contact";
import {contactShape} from "@/content/sanity/shapes";
import {contactEditing} from "@/components/widgets/ContactBlocks/contactEditing";
import {completeDocument} from "./cms-document.fixture";
import {strictParserContract} from "./strict-parser.contract";
const parse = (value: unknown, locale: "en" | "ru" | "sr") => parseContact(value, locale, contactShape());
strictParserContract("contact", parse, (value, locale) => parsePreviewContact(value, locale, contactShape(), parse(completeDocument("contact"), locale)));
it.each(["en", "ru", "sr"] as const)("Contact %s retains exact edit intents without public annotations", locale => {
  expect(contactEditing(locale, false)("heroTitle")).toBeUndefined();
  expect(contactEditing(locale, true)("heroTitle")).toContain(`path=heroTitle.${locale};`);
  expect(contactEditing(locale, true)("hero.photo", true)).toContain("path=hero.photo;");
});