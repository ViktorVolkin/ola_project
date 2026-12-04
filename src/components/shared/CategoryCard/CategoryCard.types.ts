import { ImageProps } from "next/image";
import { ReactNode } from "react";
import type {ComponentProps} from "react";
import {Link} from "@/i18n/navigation";

export type CategoryCardProps = {
  href?: ComponentProps<typeof Link>["href"];
  linkLabel?: string;
  fullCard?: boolean;
  image: {
    src: ImageProps["src"];
    alt: string;
    position?: string;
    annotation?: string;
  };
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
};
