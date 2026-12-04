import {vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseWeddings, parsePreviewWeddings} from "@/content/sanity/weddings";
import {completeDocument} from "./cms-document.fixture";
import {strictParserContract} from "./strict-parser.contract";
strictParserContract("weddings", parseWeddings, (value, locale) => parsePreviewWeddings(value, locale, parseWeddings(completeDocument("weddings"), locale)));