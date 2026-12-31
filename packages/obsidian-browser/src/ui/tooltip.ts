// Tooltips: the `aria-label` of an element, shown while the mouse is over it or the keyboard put the focus on it.
// `setTooltip()` and the plugin set the label, and `data-tooltip-*` attributes for the place, delay, distance and classes
import { element } from "./element";

const DELAY = 300;
/** Right after a tooltip, that of the next element comes without a delay */
const NEXT_WITHIN = 300;
const GAP = 6;
const MARGIN = 4;

type Placement = "top" | "bottom" | "left" | "right";
const OPPOSITE: Record<Placement, Placement> = { top: "bottom", bottom: "top", left: "right", right: "left" };

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The place of a tooltip beside `target`: on the side asked for, on the opposite one if only that has room, and inside the window */
export function placeTooltip(
  target: Box,
  size: { width: number; height: number },
  window: { width: number; height: number },
  placement: Placement,
  gap: number
): { left: number; top: number; placement: Placement } {
  const at = (side: Placement) => ({
    left: side === "left" ? target.left - gap - size.width : side === "right" ? target.left + target.width + gap : target.left + (target.width - size.width) / 2,
    top: side === "top" ? target.top - gap - size.height : side === "bottom" ? target.top + target.height + gap : target.top + (target.height - size.height) / 2,
  });
  const fits = (side: Placement) => {
    const { left, top } = at(side);
    if (side === "left" || side === "right") return left >= MARGIN && left + size.width <= window.width - MARGIN;
    return top >= MARGIN && top + size.height <= window.height - MARGIN;
  };
  const side = fits(placement) || !fits(OPPOSITE[placement]) ? placement : OPPOSITE[placement];
  const { left, top } = at(side);
  const inside = (value: number, max: number) => Math.max(MARGIN, Math.min(value, max - MARGIN));
  return { left: inside(left, window.width - size.width), top: inside(top, window.height - size.height), placement: side };
}

/** The element whose tooltip is shown at `node`, if it has one and `--no-tooltip` doesn't turn it off */
function targetAt(node: EventTarget | null): HTMLElement | null {
  const el = node instanceof Element ? node.closest<HTMLElement>("[aria-label]") : null;
  if (!el?.getAttribute("aria-label")) return null;
  return getComputedStyle(el).getPropertyValue("--no-tooltip").trim() === "true" ? null : el;
}

class Tooltips {
  private target: HTMLElement | null = null;
  private el: HTMLElement | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private hiddenAt = -Infinity;

  constructor(private doc: Document) {
    const on = <K extends keyof DocumentEventMap>(type: K, listener: (ev: DocumentEventMap[K]) => void) =>
      doc.addEventListener(type, listener, { capture: true, passive: true });
    on("pointerover", (ev) => {
      // A finger has nowhere to rest: it taps, scrolls or holds for a menu
      if (ev.pointerType === "touch") return this.hide();
      if (ev.buttons) return;
      this.aim(targetAt(ev.target));
    });
    on("pointerout", (ev) => {
      if (!ev.relatedTarget) this.hide();
    });
    on("focusin", (ev) => {
      // Only a focus the keyboard set, which is the one the browser shows
      if (ev.target instanceof Element && ev.target.matches(":focus-visible") && !isTextField(ev.target)) this.aim(targetAt(ev.target));
    });
    for (const type of ["focusout", "pointerdown", "keydown", "wheel", "dragstart"] as const) on(type, () => this.hide());
    on("scroll", (ev) => {
      if (this.target && (ev.target as Node).contains(this.target)) this.hide();
    });
  }

  private aim(target: HTMLElement | null) {
    if (target === this.target) return;
    this.hide();
    if (!target) return;
    this.target = target;
    const delay = Number(target.getAttribute("data-tooltip-delay")) || (performance.now() - this.hiddenAt < NEXT_WITHIN ? 0 : DELAY);
    this.timer = setTimeout(() => this.show(target), delay);
  }

  private show(target: HTMLElement) {
    this.timer = null;
    // Read now: a label may be set only as the pointer enters, and be gone by now
    const text = target.isConnected && target.getAttribute("aria-label");
    if (!text) return;
    const el = (this.el = element("tooltip", this.doc.body));
    el.setAttribute("role", "tooltip");
    el.classList.add(...(target.getAttribute("data-tooltip-classes") ?? "").split(" ").filter(Boolean));
    el.textContent = text;
    const wanted = target.getAttribute("data-tooltip-position") as Placement | null;
    const gap = Number(target.getAttribute("data-tooltip-gap")) || GAP;
    const { clientWidth: width, clientHeight: height } = this.doc.documentElement;
    const size = { width: el.offsetWidth, height: el.offsetHeight };
    const { left, top, placement } = placeTooltip(target.getBoundingClientRect(), size, { width, height }, wanted && wanted in OPPOSITE ? wanted : "bottom", gap);
    el.classList.add(`mod-${placement}`);
    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  private hide() {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.target = null;
    if (!this.el) return;
    this.el.remove();
    this.el = null;
    this.hiddenAt = performance.now();
  }
}

/** The browser shows the focus of a text field after a click, too; its label is not worth a popup over the text */
function isTextField(el: Element): boolean {
  return el.matches("textarea, select, [contenteditable], input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=color])");
}

const shown = new WeakSet<Document>();

/** Shows tooltips in a page, from now on; a second call changes nothing */
export function showTooltips(doc: Document) {
  if (shown.has(doc)) return;
  shown.add(doc);
  new Tooltips(doc);
}
