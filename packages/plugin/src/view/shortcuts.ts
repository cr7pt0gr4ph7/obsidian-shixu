// Shortcut hints in tooltips: interface elements that have a keyboard shortcut name it in their tooltip, as "Label (Shortcut)"
import { Platform, type App } from "obsidian";

/** The plugin's id (manifest.json): Obsidian keeps a command's hotkeys under `<plugin id>:<command id>` */
export const PLUGIN_ID = "quiet-tasks";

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

/** A hotkey as Obsidian stores it: modifiers ("Mod", "Ctrl", "Meta", "Alt", "Shift") and the key */
export interface Hotkey {
  modifiers: string[];
  key: string;
}

/** Obsidian's hotkey manager (`app.hotkeyManager`); not part of the public API */
interface HotkeyManager {
  getHotkeys?(commandId: string): Hotkey[] | undefined;
  getDefaultHotkeys?(commandId: string): Hotkey[] | undefined;
}

/**
 * The first hotkey bound to the plugin's command `commandId` (without the plugin id), or null. The user's own
 * hotkeys replace the command's default ones once set (an empty list means the user removed them). Obsidian's
 * public API has no way to read hotkeys: if the hotkey manager is missing or fails, there is none.
 */
// @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
// @tg: implements:: [[decisions#User hotkeys named after the fixed key]]
export function commandHotkey(app: App | null | undefined, commandId: string): Hotkey | null {
  try {
    const manager = (app as unknown as { hotkeyManager?: HotkeyManager } | null | undefined)?.hotkeyManager;
    if (!manager || typeof manager.getHotkeys !== "function") return null;
    const id = `${PLUGIN_ID}:${commandId}`;
    const hotkeys = manager.getHotkeys(id) ?? (typeof manager.getDefaultHotkeys === "function" ? manager.getDefaultHotkeys(id) : undefined);
    const first = Array.isArray(hotkeys) ? hotkeys[0] : undefined;
    return first && typeof first.key === "string" && first.key ? { modifiers: Array.isArray(first.modifiers) ? first.modifiers : [], key: first.key } : null;
  } catch {
    return null;
  }
}

/** Names of keys that are written differently from Obsidian's key names */
const KEY_NAMES: Record<string, string> = {
  " ": "Space",
  Spacebar: "Space",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Escape: "Esc",
};

/**
 * A hotkey as shown to the user: the modifiers Ctrl, Alt, Shift (Cmd, Ctrl, Alt, Shift on macOS) and the key, joined with
 * "+". Obsidian's "Mod" is Ctrl (Cmd on macOS), "Meta" is Win (Cmd on macOS); letters are written in upper case.
 */
export function hotkeyText(hotkey: Hotkey): string {
  const mac = !!Platform.isMacOS;
  const mods = new Set(
    hotkey.modifiers.map((m) => {
      if (m === "Mod") return mac ? "Cmd" : "Ctrl";
      if (m === "Meta") return mac ? "Cmd" : "Win";
      if (m === "Option") return "Alt";
      return m;
    })
  );
  const order = mac ? ["Cmd", "Ctrl", "Alt", "Shift"] : ["Ctrl", "Alt", "Shift", "Win"];
  const parts = order.filter((m) => mods.has(m));
  const key = KEY_NAMES[hotkey.key] ?? (hotkey.key.length === 1 ? hotkey.key.toUpperCase() : hotkey.key);
  return [...parts, key].join("+");
}

/**
 * The commands whose hotkeys the header's tooltips name: "+", search, "Undo", "Batch", "Hide completed", the layout
 * switch, the "Report" button of "My day" and the "What now?" button
 */
export const HEADER_COMMANDS = [
  "view-new-task",
  "search-tasks",
  "view-undo",
  "view-toggle-batch-mode",
  "view-toggle-hide-completed",
  "view-switch-layout",
  "copy-daily-report",
  "open-what-now",
] as const;
export type HeaderCommand = (typeof HEADER_COMMANDS)[number];

/** A command of the plugin whose hotkey a tooltip names after the fixed key */
export interface CommandShortcut {
  app: App | null | undefined;
  /** The command's id without the plugin id, e.g. "view-new-task" */
  command: string;
}

/**
 * Tooltip of an element with a shortcut: `withShortcut("Create task", "Mod+Enter")` is "Create task (Ctrl+Enter)".
 * With a command, the first hotkey the user bound to it follows the fixed key: "New task (N, Alt+N)", or stands
 * alone when there is no fixed key: "Batch (Alt+B)".
 */
// @tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]
export function withShortcut(label: string, keys: string | null | undefined, command?: CommandShortcut): string {
  const names: string[] = [];
  if (keys) names.push(shortcutKeys(keys));
  const hotkey = command ? commandHotkey(command.app, command.command) : null;
  if (hotkey) names.push(hotkeyText(hotkey));
  return names.length ? `${label} (${names.join(", ")})` : label;
}
