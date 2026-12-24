// Keys of elements that are not real buttons or fields

/** A key handler for an element with the role of a button: Enter and Space do what a click does */
export function onButtonKey(press: (ev: KeyboardEvent) => void) {
  return (ev: KeyboardEvent) => {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    ev.preventDefault();
    press(ev);
  };
}

/**
 * The text a key press types into a field: one printable character (Space excluded), without
 * Ctrl/Cmd, or with AltGr. `null` for Enter, Tab, arrows, Escape, shortcuts and IME composition.
 */
// @tg: implements:: [[decisions#Typing on the subtasks heading]]
export function typedText(ev: KeyboardEvent): string | null {
  if (ev.isComposing || ev.key === " " || [...ev.key].length !== 1) return null;
  const altGr = ev.getModifierState?.("AltGraph") ?? false;
  if ((ev.ctrlKey || ev.metaKey) && !altGr) return null;
  return ev.key;
}
