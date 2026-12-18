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
