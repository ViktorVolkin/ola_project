import type { HomeContent } from "../types";

export type HomeCustomExtrasBlockProps = {
  sourcePaths?: import("@/content/sanity/pilot-arrays").PilotSourcePaths;
  images?: Partial<import("@/content/sanity/home").CmsImages>;
  content: HomeContent["custom"];
  extrasContent: HomeContent["extras"];
  createLabel: string;
};
