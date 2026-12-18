// Shortcut hints in tooltips: interface elements that have a keyboard shortcut name it in their tooltip, as "Label (Shortcut)"
import { Platform } from "obsidian";

/**
 * Key names of a shortcut as shown to the user. "Mod" is Ctrl, or Cmd on macOS; keys are joined with "+",
 * e.g. `shortcutKeys("Mod+Shift+Enter")` is "Ctrl+Shift+Enter" ("Cmd+Shift+Enter" on macOS).
 */
export function shortcutKeys(keys: string): string {
  return keys
    .split("+")
    .map((k) => (k === "Mod" ? (Platform.isMacOS ? "Cmd" : "Ctrl") : k))
    .join("+");
}

/** Tooltip of an element with a shortcut: `withShortcut("Create task", "Mod+Enter")` is "Create task (Ctrl+Enter)" */
// @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
export function withShortcut(label: string, keys: string | null | undefined): string {
  return keys ? `${label} (${shortcutKeys(keys)})` : label;
}
