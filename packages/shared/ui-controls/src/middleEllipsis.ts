// Long names cut in the middle, so that both their start and their end stay readable
import type { Attachment } from "svelte/attachments";

/**
 * `text`, or its longest start and end joined by "…" that `fits`. The start is at most one character longer than the end.
 * @param fits Whether a text fits; every text shorter than a fitting one has to fit too
 */
export function middleEllipsis(text: string, fits: (text: string) => boolean): string {
  if (fits(text)) return text;
  const chars = [...text];
  const keep = (n: number) => chars.slice(0, Math.ceil(n / 2)).join("").trimEnd() + "…" + chars.slice(chars.length - Math.floor(n / 2)).join("").trimStart();
  let low = 0;
  let high = chars.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(keep(mid))) low = mid;
    else high = mid - 1;
  }
  return keep(low);
}

/**
 * Attachment: calls `show` with `text` cut in the middle to the input's width, or with null when it fits; again
 * whenever the width changes. An input can only cut its own text at the end, so the caller shows the result over it.
 */
// @tg: implements:: [[openspec:task-detail#List selector]] {confidence: partial}
export function fitInputText(text: string, show: (short: string | null) => void): Attachment<HTMLInputElement> {
  return (el) => {
    if (typeof ResizeObserver === "undefined") return;
    const canvas = el.ownerDocument.createElement("canvas").getContext("2d");
    if (!canvas) return;
    const fit = () => {
      const style = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      canvas.font = style.font;
      const short = width > 0 ? middleEllipsis(text, (s) => canvas.measureText(s).width <= width) : text;
      show(short === text ? null : short);
    };
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  };
}
