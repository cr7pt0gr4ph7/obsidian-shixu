// Clicks on a task title that a double-click may follow: the click waits before it opens the task's details, since the
// details dialog or drawer would otherwise open over the row and take the second click

/** How long a click on a title waits for the second one of a double-click */
export const DOUBLE_CLICK_MS = 300;

/** Ends the wait of the one click that can be waiting; `run`: act on it now */
let endWait: ((run: boolean) => void) | null = null;

/**
 * Run `open` for a single click on the title `titleEl`: after `DOUBLE_CLICK_MS`, or right before the pointer is pressed
 * elsewhere, but not when it is pressed on the same title again or the title is gone by then.
 */
// @tg: implements:: [[decisions#Title clicks wait for a double-click]]
export function openUnlessDoubleClick(titleEl: HTMLElement, open: () => void) {
  endWait?.(true);
  const win = titleEl.ownerDocument.defaultView ?? window;
  const end = (run: boolean) => {
    endWait = null;
    win.clearTimeout(timer);
    win.removeEventListener("pointerdown", onPointerDown, true);
    if (run && titleEl.isConnected) open();
  };
  const onPointerDown = (ev: PointerEvent) => end(ev.button !== 0 || !titleEl.contains(ev.target as Node | null));
  const timer = win.setTimeout(() => end(true), DOUBLE_CLICK_MS);
  win.addEventListener("pointerdown", onPointerDown, true);
  endWait = end;
}
