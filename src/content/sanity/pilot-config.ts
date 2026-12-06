import type {ClientConfig} from "@sanity/client";

/** Dedicated, INACTIVE pilot configuration. No environment/default production
 * fallback, credential loading, SDK initialization or preview secret helper.
 * Activation against real staging is a separate owner-approved checkpoint. */
export const pilotResource = {projectId: "zhn2ddaj", dataset: "staging"} as const;
export function pilotReadConfig(input: unknown): ClientConfig {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
    Object.keys(input).sort().join(",") !== "dataset,projectId" ||
    Reflect.get(input, "projectId") !== pilotResource.projectId ||
    Reflect.get(input, "dataset") !== pilotResource.dataset) throw Error("Denied pilot target");
  return {...pilotResource, apiVersion: "2025-02-19", useCdn: false, perspective: "published", stega: false, maxRetries: 0};
}
/** Use only in an explicitly isolated Next pilot source export. Production's
 * default next.config and image policy intentionally remain unchanged. */
export const pilotImageRemotePattern = {protocol: "https", hostname: "cdn.sanity.io", pathname: "/images/zhn2ddaj/staging/**"} as const;
