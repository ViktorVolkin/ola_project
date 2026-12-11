import "server-only";
import type { Locale } from "next-intl";
import { createPageEditing } from "@/content/sanity/editing";
import { pilotSourcePath, type PilotSourcePaths } from "@/content/sanity/pilot-arrays";

export type BalloonsEditing = (path: string, image?: boolean) => string | undefined;
export function balloonsEditing(
  locale: Locale,
  enabled: boolean,
  sourcePaths: PilotSourcePaths = {},
): BalloonsEditing {
  const editing = createPageEditing({
    documentId: "balloonsPage",
    documentType: "balloonsPage",
    locale,
    enabled,
    sourcePath: (path) => pilotSourcePath(sourcePaths, path),
  });
  return (path, image = false) => (image ? editing.image(path) : editing.text(path));
}
export function BalloonsEditable({
  attribute,
  children,
}: {
  attribute?: string;
  children: React.ReactNode;
}) {
  return attribute ? <span data-sanity={attribute}>{children}</span> : <>{children}</>;
}
