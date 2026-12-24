// What the popovers opened from a button have in common: their place next to it, and closing on a press outside

/**
 * Places a popover above or below `anchor` inside its offset parent. It is positioned absolutely there, because the
 * backdrop filter of the header and the drawer would make a fixed position relative to them anyway
 */
export function placeAt(el: HTMLElement, anchor: HTMLElement, side: "above" | "below") {
  const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
  if (!parent) return;
  const p = parent.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(a.left - p.left, p.width - el.offsetWidth - 8))}px`;
  if (side === "below") el.style.top = `${a.bottom - p.top + 6}px`;
  else el.style.bottom = `${Math.max(8, p.bottom - a.top + 6)}px`;
}

/** Calls `onOutside` on a pointer press outside all of `inside`; returns how to stop that */
export function onPressOutside(inside: HTMLElement[], onOutside: () => void): () => void {
  const doc = inside[0].ownerDocument;
  const press = (ev: PointerEvent) => {
    if (!inside.some((el) => el.contains(ev.target as Node))) onOutside();
  };
  doc.addEventListener("pointerdown", press, true);
  return () => doc.removeEventListener("pointerdown", press, true);
}
