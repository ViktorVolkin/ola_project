import "server-only";
import {createClient} from "next-sanity";

/** Public reads never inherit an editor credential or mutable request config. */
export const client = createClient({
  projectId: "zhn2ddaj",
  dataset: "production",
  apiVersion: "2025-02-19",
  useCdn: false,
  perspective: "published",
  stega: false,
  // Next owns revalidation. Avoid SDK retries extending the existing timeout budget.
  maxRetries: 0,
});
