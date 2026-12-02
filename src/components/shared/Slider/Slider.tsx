"use client";

import {
  Children,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type ComponentProps,
} from "react";
import clsx from "clsx";
import { Swiper, SwiperSlide, useSwiper } from "swiper/react";
import { A11y, Keyboard, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import styles from "./Slider.module.css";

type SliderProps = Omit<
  ComponentProps<typeof Swiper>,
  "children" | "modules" | "navigation"
> & {
  children: ReactNode;
  navigation?: boolean;
};

function SliderNavigation({ previous, next }: { slot: string; previous: string; next: string }) {
  const swiper = useSwiper();
  const [state, setState] = useState({ locked: true, beginning: true, end: true });
  useEffect(() => {
    const update = () => setState({ locked: swiper.isLocked, beginning: swiper.isBeginning, end: swiper.isEnd });
    swiper.on("init slideChange update resize lock unlock", update);
    update();
    return () => { swiper.off("init slideChange update resize lock unlock", update); };
  }, [swiper]);
  if (state.locked) return null;
  return (
    <div className={styles.navigation}>
      <button type="button" aria-label={previous} disabled={state.beginning} onClick={() => swiper.slidePrev()}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" /></svg>
      </button>
      <button type="button" aria-label={next} disabled={state.end} onClick={() => swiper.slideNext()}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 4 8 8-8 8" /></svg>
      </button>
    </div>
  );
}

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
  navigation = false,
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
      {navigation && <SliderNavigation slot="container-end" previous={props.a11y && typeof props.a11y === "object" ? props.a11y.prevSlideMessage ?? "Previous slide" : "Previous slide"} next={props.a11y && typeof props.a11y === "object" ? props.a11y.nextSlideMessage ?? "Next slide" : "Next slide"} />}
    </Swiper>
  );
}
