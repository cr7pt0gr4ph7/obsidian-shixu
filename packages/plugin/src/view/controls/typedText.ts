// Telling a key press that types text apart from keys that act (Enter, Tab, arrows, shortcuts)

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
