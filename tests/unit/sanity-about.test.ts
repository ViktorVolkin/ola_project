import {vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseAbout, parsePreviewAbout} from "@/content/sanity/about";
import {completeDocument} from "./cms-document.fixture";
import {strictParserContract} from "./strict-parser.contract";

// Supersedes local/per-field fallback assertions after the owner's strict-source decision.
strictParserContract("about", parseAbout, (value, locale) => parsePreviewAbout(value, locale, parseAbout(completeDocument("about"), locale)));