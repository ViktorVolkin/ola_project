import {vi} from "vitest";
vi.mock("server-only", () => ({}));
import {parseBalloons, parsePreviewBalloons} from "@/content/sanity/balloons";
import {completeDocument} from "./cms-document.fixture";
import {strictParserContract} from "./strict-parser.contract";
strictParserContract("balloons", parseBalloons, (value, locale) => parsePreviewBalloons(value, locale, parseBalloons(completeDocument("balloons"), locale)));