import type {ReactElement, ReactNode} from "react";

export type PopupProps = {
  title: ReactNode;
  children?: ReactNode;
  closeLabel: string;
  description?: ReactNode;
  /** A single ref-capable interactive element; Radix composes its handlers.
   * Without a trigger, the focused element at opening is restored on close if still connected. */
  trigger?: ReactElement;
  className?: string;
  overlayClassName?: string;
  fullscreen?: boolean;
  size?: "default" | "wide";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};
