import {vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseBouquets, parsePreviewBouquets, bouquetTextKeys, type BouquetCopy} from "@/content/sanity/bouquets";
import {completeDocument} from "./cms-document.fixture";
import {strictParserContract} from "./strict-parser.contract";
const local = Object.fromEntries(bouquetTextKeys.map(key => [key, `LOCAL MUST NEVER RENDER ${key}`])) as BouquetCopy;
const parse = (value: unknown, locale: "en" | "ru" | "sr") => parseBouquets(value, locale, local);
strictParserContract("bouquets", parse, (value, locale) => parsePreviewBouquets(value, locale, local, parse(completeDocument("bouquets"), locale)));