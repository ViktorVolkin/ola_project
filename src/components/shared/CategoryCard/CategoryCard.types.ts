import { ImageProps } from "next/image";
import { ReactNode } from "react";

export type CategoryCardProps = {
  image: {
    src: ImageProps["src"];
    alt: string;
    position?: string;
    annotation?: string;
  };
  title: ReactNode;
  description: ReactNode;
  action: ReactNode;
};
