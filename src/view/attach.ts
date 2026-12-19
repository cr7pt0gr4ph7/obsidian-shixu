// Svelte attachments shared by the view's components
import { setIcon } from "obsidian";
import type { Attachment } from "svelte/attachments";
import { bindDrawerSwipeClose } from "./mobile";

/** Draws an Obsidian (Lucide) icon into the element */
export function icon(name: string): Attachment<HTMLElement> {
  return (el) => {
    setIcon(el, name);
    return () => el.empty();
  };
}

/** Swipe-to-close gesture of a mobile drawer */
// @tg: implements:: [[openspec:mobile#Touch gestures]]
export function swipeClose(dir: "left" | "right", onClose: () => void): Attachment<HTMLElement> {
  return (el) => bindDrawerSwipeClose(el, dir, onClose);
}

/**
 * Long-press on a touch device: after 500 ms without moving the finger more than 10 pixels, vibrates briefly and calls
 * `onPress` with the touch position. The click that would follow the long-press is suppressed
 */
// @tg: implements:: [[openspec:mobile#Touch gestures]]
export function longPress(onPress: (pos: { x: number; y: number }) => void): Attachment<HTMLElement> {
  return (el) => {
    let timer: number | null = null;
    let x = 0;
    let y = 0;
    let fired = false;
    const cancel = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };
    const start = (ev: TouchEvent) => {
      cancel();
      if (ev.touches.length !== 1) return;
      fired = false;
      x = ev.touches[0].clientX;
      y = ev.touches[0].clientY;
      timer = window.setTimeout(() => {
        timer = null;
        fired = true;
        try {
          if ("vibrate" in navigator && typeof navigator.vibrate === "function") navigator.vibrate(15);
        } catch (e) {
          console.debug(e);
        }
        onPress({ x, y });
      }, 500);
    };
    const move = (ev: TouchEvent) => {
      if (timer === null || !ev.touches.length) return;
      if (Math.hypot(ev.touches[0].clientX - x, ev.touches[0].clientY - y) > 10) cancel();
    };
    const end = (ev: TouchEvent) => {
      cancel();
      if (fired) ev.preventDefault();
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", cancel);
    return () => {
      cancel();
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", cancel);
    };
  };
}
