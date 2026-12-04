import type { ReactNode } from "react";
import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";

export interface VerticalCardProps {
  image: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  href?: ComponentProps<typeof Link>["href"];
  linkLabel?: string;
  className?: string;
  captionClassName?: string;
}
