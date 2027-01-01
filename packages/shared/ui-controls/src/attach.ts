// Svelte attachments for icons, tooltips and touch gestures
import type { Attachment } from "svelte/attachments";
import { bindDrawerSwipeClose, setPendingLongPress, vibrate } from "./touch";

/** Draws the icon `name` into an element */
export type IconRenderer = (el: HTMLElement, name: string) => void;

let renderIcon: IconRenderer | null = null;

/** Sets what draws the icons. The host calls it once, before it mounts a component; without it, no icon is drawn */
// @tg: implements:: [[decisions#Icon renderer set by the host]]
export function setIconRenderer(render: IconRenderer) {
  renderIcon = render;
}

/** Draws an icon into the element, with the host's {@link setIconRenderer} */
export function icon(name: string): Attachment<HTMLElement> {
  return (el) => {
    renderIcon?.(el, name);
    return () => el.replaceChildren();
  };
}

/** The arrow of something that can be collapsed: down while it is open, right while it is collapsed */
export function chevron(open: boolean): Attachment<HTMLElement> {
  return icon(open ? "chevron-down" : "chevron-right");
}

/** Options of a {@link tooltip}, the same as those of Obsidian's `setTooltip()` */
export interface TooltipOptions {
  placement?: "bottom" | "right" | "left" | "top";
  classes?: string[];
  /** Milliseconds until the tooltip shows */
  delay?: number;
  /** Distance to the element in pixels */
  gap?: number;
}

/** Attributes that {@link tooltip} sets, from `aria-label` to the `data-tooltip-*` options */
const TOOLTIP_ATTRS = ["aria-label", "data-tooltip-position", "data-tooltip-classes", "data-tooltip-delay", "data-tooltip-gap"];

/**
 * Gives the element a tooltip, as Obsidian's `setTooltip()` does: the text goes into `aria-label` (Obsidian shows its
 * tooltip for any element that has one, and it is also the accessible name) and the options into `data-tooltip-*`
 * attributes, which Obsidian reads when it shows the tooltip. No text (`undefined` or empty) means no tooltip.
 * Unlike `setTooltip()`, it removes the attributes again when the text or options change or the element goes away
 */
// @tg: implements:: [[decisions#Tooltip placement by position]]
export function tooltip(text: string | null | undefined, options?: TooltipOptions): Attachment<HTMLElement> {
  return (el) => {
    if (!text) return;
    el.setAttribute("aria-label", text);
    const { placement, classes, delay, gap } = options || {};
    if (placement && placement !== "bottom") el.setAttribute("data-tooltip-position", placement);
    if (classes?.length) el.setAttribute("data-tooltip-classes", classes.join(" "));
    if (delay) el.setAttribute("data-tooltip-delay", String(delay));
    if (gap) el.setAttribute("data-tooltip-gap", String(gap));
    return () => {
      for (const attr of TOOLTIP_ATTRS) el.removeAttribute(attr);
    };
  };
}

/**
 * What a screen reader adds to the element's name (`aria-description`), for one whose {@link tooltip} took the place of
 * another name. An attachment, because Svelte's checks don't know the attribute yet (it is new in ARIA 1.3)
 */
export function description(text: string | null | undefined): Attachment<HTMLElement> {
  return (el) => {
    if (!text) return;
    el.setAttribute("aria-description", text);
    return () => el.removeAttribute("aria-description");
  };
}

/**
 * A {@link tooltip} with the full name of a row, only while its label (the element that `options.label` selects) is cut off ("…").
 * Measured when the pointer enters, just before Obsidian looks for a tooltip
 */
// @tg: implements:: [[openspec:sidebar#Names cut off in the sidebar]]
export function cutOffTooltip(text: string, options: TooltipOptions & { label: string }): Attachment<HTMLElement> {
  return (el) => {
    let remove: ReturnType<Attachment<HTMLElement>>;
    const measure = () => {
      if (remove) remove();
      const cut = el.querySelector<HTMLElement>(options.label);
      remove = cut && cut.scrollWidth > cut.clientWidth ? tooltip(text, options)(el) : undefined;
    };
    el.addEventListener("pointerenter", measure);
    return () => {
      if (remove) remove();
      el.removeEventListener("pointerenter", measure);
    };
  };
}

/** Swipe-to-close gesture of a mobile drawer */
// @tg: implements:: [[openspec:mobile#Touch gestures]]
export function swipeClose(dir: "left" | "right", onClose: () => void): Attachment<HTMLElement> {
  return (el) => bindDrawerSwipeClose(el, dir, onClose);
}

/** Touches that a long press waits for already: of nested elements, only the innermost one gets the long press */
const pressed = new WeakSet<TouchEvent>();

/**
 * Long-press on a touch device: after 500 ms without moving the finger more than 10 pixels, vibrates briefly and calls
 * `onPress` with the touch position. The click that would follow the long-press is suppressed. A row swipe, recognized
 * at 10 pixels by the board, cancels it too (`cancelPendingLongPress`)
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
      if (ev.touches.length !== 1 || pressed.has(ev)) return;
      pressed.add(ev);
      setPendingLongPress(cancel);
      fired = false;
      x = ev.touches[0].clientX;
      y = ev.touches[0].clientY;
      timer = window.setTimeout(() => {
        timer = null;
        fired = true;
        setPendingLongPress(null);
        vibrate(15);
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

/**
 * A button with a menu besides what a click does, such as cycling modes: holding the mouse button on it for half a
 * second, a long press on a touch device and a right-click call `open`. The click that ends a hold or long press does
 * nothing else
 */
// @tg: implements:: [[openspec:main-view#Header mode menus]]
export function holdMenu(open: (button: HTMLElement) => void): Attachment<HTMLElement> {
  return (el) => {
    let timer: number | null = null;
    let fired = false;
    const cancel = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = null;
    };
    const fire = () => {
      fired = true;
      open(el);
    };
    const down = (ev: MouseEvent) => {
      if (ev.button !== 0) return;
      cancel();
      fired = false;
      timer = window.setTimeout(() => {
        timer = null;
        fire();
      }, 500);
    };
    // The click after a hold or long press: swallowed before the button's own handler
    const click = (ev: MouseEvent) => {
      if (!fired) return;
      fired = false;
      ev.preventDefault();
      ev.stopImmediatePropagation();
    };
    const context = (ev: MouseEvent) => {
      ev.preventDefault();
      cancel();
      open(el);
    };
    const detachTouch = longPress(() => fire())(el);
    el.addEventListener("mousedown", down);
    el.addEventListener("mouseup", cancel);
    el.addEventListener("mouseleave", cancel);
    el.addEventListener("click", click, true);
    el.addEventListener("contextmenu", context);
    return () => {
      cancel();
      if (typeof detachTouch === "function") detachTouch();
      el.removeEventListener("mousedown", down);
      el.removeEventListener("mouseup", cancel);
      el.removeEventListener("mouseleave", cancel);
      el.removeEventListener("click", click, true);
      el.removeEventListener("contextmenu", context);
    };
  };
}
