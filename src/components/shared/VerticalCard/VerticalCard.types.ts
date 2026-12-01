import type { ReactNode } from "react";

export interface VerticalCardProps {
  image: ReactNode;
  title: ReactNode;
  action: ReactNode;
  className?: string;
  captionClassName?: string;
}
