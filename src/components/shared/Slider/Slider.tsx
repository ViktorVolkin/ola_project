"use client";

import {
  Children,
  useSyncExternalStore,
  type ReactNode,
  type ComponentProps,
} from "react";
import clsx from "clsx";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Keyboard, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import styles from "./Slider.module.css";

type SliderProps = Omit<
  ComponentProps<typeof Swiper>,
  "children" | "modules"
> & {
  children: ReactNode;
};

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(callback: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function reducedMotion() {
  return window.matchMedia(motionQuery).matches;
}

function serverMotion() {
  return true;
}

export function Slider({
  children,
  className,
  speed = 260,
  ...props
}: SliderProps) {
  const reduced = useSyncExternalStore(
    subscribeMotion,
    reducedMotion,
    serverMotion
  );

  return (
    <Swiper
      modules={[A11y, Keyboard, Pagination]}
      loop={false}
      threshold={8}
      watchOverflow
      keyboard={{ enabled: true, onlyInViewport: true }}
      {...props}
      speed={reduced ? 0 : speed}
      className={clsx(styles.slider, className)}
    >
      {Children.map(children, (child) => (
        <SwiperSlide>{child}</SwiperSlide>
      ))}
    </Swiper>
  );
}
