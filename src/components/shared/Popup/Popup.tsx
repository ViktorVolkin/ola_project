"use client";

import * as Dialog from "@radix-ui/react-dialog";
import clsx from "clsx";
import {useRef} from "react";
import {Icon} from "../Icon";
import type {PopupProps} from "./Popup.types";
import styles from "./Popup.module.css";

export function Popup({title, children, closeLabel, description, trigger, className, overlayClassName, fullscreen = false, size = "default", open, defaultOpen, onOpenChange}: PopupProps) {
  const wide = !fullscreen && size === "wide";
  const compactHeading = fullscreen || wide;
  const hasDescription = description !== undefined && description !== null;
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={clsx(styles.overlay, overlayClassName)} />
        <Dialog.Content
          className={clsx(styles.content, fullscreen && styles.fullscreen, wide && styles.wide, className)}
          {...(!hasDescription && {"aria-describedby": undefined})}
          data-lenis-prevent
          onOpenAutoFocus={() => {
            const active = document.activeElement;
            returnFocus.current = !trigger && active instanceof HTMLElement && active !== document.body ? active : null;
          }}
          onCloseAutoFocus={(event) => {
            const target = returnFocus.current;
            returnFocus.current = null;
            if (!trigger && target?.isConnected) {
              event.preventDefault();
              target.focus();
            }
          }}
        >
          <div className={clsx(styles.heading, compactHeading && styles.fullscreenHeading)}>
            <Dialog.Title className={clsx(styles.title, compactHeading && styles.hiddenTitle)}>{title}</Dialog.Title>
            <Dialog.Close className={styles.close} type="button" aria-label={closeLabel}>
              <Icon name="close" width="24" height="24" />
            </Dialog.Close>
          </div>
          {hasDescription && <Dialog.Description className={styles.description}>{description}</Dialog.Description>}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
