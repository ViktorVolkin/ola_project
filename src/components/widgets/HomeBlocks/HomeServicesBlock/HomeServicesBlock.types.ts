import type { HomeContent } from "../types";

export type HomeServicesBlockProps = {
  sourcePaths?: import("@/content/sanity/pilot-arrays").PilotSourcePaths;
  images?: Partial<import("@/content/sanity/home").CmsImages>;
  content: HomeContent["services"];
  label: string;
};
