// What a phone takes of the page: the on-screen keyboard, whose height goes into the variable `--keyboard-height`

/** Less than this is a bar of the browser that comes or goes, not a keyboard */
const LEAST_KEYBOARD = 100;

/** The height of the on-screen keyboard over the page, or 0. While the user zooms in, the visible part is smaller, too */
export function keyboardHeight(pageHeight: number, visible: { height: number; scale: number }): number {
  const hidden = Math.round(pageHeight - visible.height * visible.scale);
  return visible.scale < 1.05 && hidden >= LEAST_KEYBOARD ? hidden : 0;
}

/**
 * Browsers lay the keyboard over the page without telling it. From here on `--keyboard-height` has its height, and the
 * body the class `is-keyboard-open`, so the page and its dialogs end above it and the focused field stays in sight
 */
export function followKeyboard(win: Window) {
  const visible = win.visualViewport;
  if (!visible) return;
  const { body } = win.document;
  let height = 0;
  const update = () => {
    const now = keyboardHeight(win.innerHeight, visible);
    // The browser moved the page up to show the field, which the smaller page does by itself
    if (now && win.scrollY) win.scrollTo(0, 0);
    if (now === height) return;
    height = now;
    body.style.setProperty("--keyboard-height", `${height}px`);
    body.classList.toggle("is-keyboard-open", height > 0);
    if (height) win.document.activeElement?.scrollIntoView({ block: "nearest" });
  };
  visible.addEventListener("resize", update);
  visible.addEventListener("scroll", update);
}
