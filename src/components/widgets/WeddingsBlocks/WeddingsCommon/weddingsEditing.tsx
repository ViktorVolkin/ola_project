import {pilotSourcePath, type PilotSourcePaths} from "@/content/sanity/pilot-arrays";
import "server-only";
import type {Locale} from "next-intl";
import {createPageEditing} from "@/content/sanity/editing";

export type WeddingsEditing = (
  path: string,
  image?: boolean
) => string | undefined;

export function weddingsEditing(
  locale: Locale,
  enabled: boolean,
  sourcePaths: PilotSourcePaths = {}
): WeddingsEditing {
  const editing = createPageEditing({
    documentId: "weddingsPage",
    documentType: "weddingsPage",
    locale,
    enabled,
    sourcePath: path => pilotSourcePath(sourcePaths, path),
  });

  return (path, image = false) =>
    image ? editing.image(path) : editing.text(path);
}

export function WeddingsEditable({
  attribute,
  children,
}: {
  attribute?: string;
  children: React.ReactNode;
}) {
  return attribute
    ? <span data-sanity={attribute}>{children}</span>
    : <>{children}</>;
}
