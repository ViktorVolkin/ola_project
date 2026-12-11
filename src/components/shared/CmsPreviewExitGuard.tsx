"use client";

import {useSyncExternalStore, type ReactNode} from "react";

const subscribe = () => () => {};
const getSnapshot = () => window.self === window.top;
const getServerSnapshot = () => false;

export function CmsPreviewExitGuard({
  children,
}: {
  children: ReactNode;
}) {
  const standalone = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return <span hidden={!standalone}>{children}</span>;
}
