import "server-only";
import { client } from "./client";

/** Fixed resource identity: no environment/query override can select another project. */
export function previewClient() {
  const token = process.env.SANITY_API_READ_TOKEN;
  const origin = process.env.SANITY_PREVIEW_ORIGIN;
  if (!token || !origin) return null;
  try {
    const url = new URL(origin);
    if (
      url.origin !== origin ||
      (url.protocol !== "https:" &&
        !(
          process.env.NODE_ENV !== "production" &&
          url.hostname === "localhost" &&
          url.protocol === "http:"
        ))
    )
      return null;
  } catch {
    return null;
  }
  return client.withConfig({
    token,
    useCdn: false,
    perspective: "drafts",
    stega: false,
  });
}
