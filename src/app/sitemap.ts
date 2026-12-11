import type {MetadataRoute} from "next";
import {client} from "@/content/sanity/client";
import {seoOrigin, seoIndexingEnabled} from "@/content/seo";
import {buildSitemap} from "@/content/seo-discovery";

// Live catalogue inventory, without draft cookies or editor credentials.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = seoOrigin(process.env.SITE_URL);
  if (!origin || !seoIndexingEnabled(origin, process.env)) return [];
  const slugs = await client.fetch<unknown>(
    '*[_type == "product" && active == true].slug.current',
    {},
    {perspective: "published", stega: false, cache: "no-store", signal: AbortSignal.timeout(3000)},
  );
  return buildSitemap(origin, slugs);
}
