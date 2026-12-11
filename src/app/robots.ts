import type {MetadataRoute} from "next";
import {seoOrigin, seoIndexingEnabled} from "@/content/seo";
import {buildRobots} from "@/content/seo-discovery";

export default function robots(): MetadataRoute.Robots {
  const origin = seoOrigin(process.env.SITE_URL);
  return buildRobots(origin, seoIndexingEnabled(origin, process.env));
}
