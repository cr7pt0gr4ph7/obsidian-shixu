// Shortcut hints in tooltips (src/shortcuts.ts): formatting a hotkey and looking up the one the user bound to a command
import { afterEach, describe, expect, it } from "vitest";
import { Platform } from "obsidian";
import { commandHotkey, hotkeyText, withShortcut, type Hotkey } from "#ui-obsidian/shortcuts";

const platform = Platform as { isMacOS?: boolean };
afterEach(() => {
  platform.isMacOS = false;
});

const hk = (keys: string): Hotkey => {
  const parts = keys.split("+");
  return { modifiers: parts.slice(0, -1), key: parts[parts.length - 1] };
};

describe("hotkeyText", () => {
  it.each([
    ["Alt+B", "Alt+B"],
    ["Alt+b", "Alt+B"],
    ["Shift+Alt+Ctrl+X", "Ctrl+Alt+Shift+X"],
    ["Mod+Shift+F", "Ctrl+Shift+F"],
    ["Mod+Ctrl+K", "Ctrl+K"],
    ["Meta+K", "Win+K"],
    ["F6", "F6"],
    ["Alt+ArrowUp", "Alt+↑"],
    ["Alt+ArrowDown", "Alt+↓"],
    ["Ctrl+ArrowLeft", "Ctrl+←"],
    ["Ctrl+ArrowRight", "Ctrl+→"],
    ["Ctrl+Enter", "Ctrl+Enter"],
    ["Alt+ ", "Alt+Space"],
    ["Shift+Escape", "Shift+Esc"],
  ])("writes %j as %j", (keys, expected) => {
    expect(hotkeyText(hk(keys))).toBe(expected);
  });

  it.each([
    ["Mod+Shift+B", "Cmd+Shift+B"],
    ["Meta+B", "Cmd+B"],
    ["Shift+Alt+Ctrl+Mod+B", "Cmd+Ctrl+Alt+Shift+B"],
    ["Ctrl+B", "Ctrl+B"],
  ])("writes %j as %j on macOS", (keys, expected) => {
    platform.isMacOS = true;
    expect(hotkeyText(hk(keys))).toBe(expected);
  });
});

describe("commandHotkey", () => {
  const app = (manager: unknown) => ({ hotkeyManager: manager }) as never;
  const manager = (custom: Record<string, Hotkey[]>, defaults: Record<string, Hotkey[]> = {}) => ({
    getHotkeys: (id: string) => custom[id],
    getDefaultHotkeys: (id: string) => defaults[id],
  });

  it("is null without an app or a hotkey manager", () => {
    expect(commandHotkey(null, "quiet-tasks:view-new-task")).toBeNull();
    expect(commandHotkey({} as never, "quiet-tasks:view-new-task")).toBeNull();
    expect(commandHotkey(app({}), "quiet-tasks:view-new-task")).toBeNull();
  });

  it("is null when the hotkey manager fails", () => {
    expect(commandHotkey(app({ getHotkeys: () => { throw new Error("changed"); } }), "quiet-tasks:view-new-task")).toBeNull();
    expect(commandHotkey(app({ getHotkeys: () => [{ modifiers: ["Alt"] }] }), "quiet-tasks:view-new-task")).toBeNull();
  });

  it("is null when the command has no hotkey", () => {
    expect(commandHotkey(app(manager({})), "quiet-tasks:view-new-task")).toBeNull();
    expect(commandHotkey(app(manager({ "quiet-tasks:view-new-task": [] })), "quiet-tasks:view-new-task")).toBeNull();
  });

  it("returns the hotkey bound to the command under the plugin's id", () => {
    const m = manager({ "quiet-tasks:view-new-task": [hk("Alt+N")], "view-new-task": [hk("Alt+X")] });
    expect(commandHotkey(app(m), "quiet-tasks:view-new-task")).toEqual(hk("Alt+N"));
  });

  it("returns only the first of several hotkeys", () => {
    expect(commandHotkey(app(manager({ "quiet-tasks:view-toggle-batch-mode": [hk("Alt+B"), hk("F6")] })), "quiet-tasks:view-toggle-batch-mode")).toEqual(hk("Alt+B"));
  });

  it("falls back to the default hotkeys until the user changed them", () => {
    const defaults = { "quiet-tasks:view-undo": [hk("Alt+U")] };
    expect(commandHotkey(app(manager({}, defaults)), "quiet-tasks:view-undo")).toEqual(hk("Alt+U"));
    // The user removed the default hotkey
    expect(commandHotkey(app(manager({ "quiet-tasks:view-undo": [] }, defaults)), "quiet-tasks:view-undo")).toBeNull();
  });
});

describe("withShortcut", () => {
  const app = (custom: Record<string, Hotkey[]>) => ({ hotkeyManager: { getHotkeys: (id: string) => custom[id] } }) as never;

  it("names the fixed key", () => {
    expect(withShortcut("Create task", "Mod+Enter")).toBe("Create task (Ctrl+Enter)");
    expect(withShortcut("Batch", null)).toBe("Batch");
    expect(withShortcut("Search", ["/", "Mod+F"])).toBe("Search (/, Ctrl+F)");
  });

  it("names the user's hotkey after the fixed key, or alone", () => {
    const a = app({ "quiet-tasks:view-new-task": [hk("Alt+N")], "quiet-tasks:view-toggle-batch-mode": [hk("Alt+B")] });
    expect(withShortcut("New task", "N", { app: a, command: "quiet-tasks:view-new-task" })).toBe("New task (N, Alt+N)");
    expect(withShortcut("Batch", null, { app: a, command: "quiet-tasks:view-toggle-batch-mode" })).toBe("Batch (Alt+B)");
    expect(withShortcut("Hide completed", null, { app: a, command: "quiet-tasks:view-toggle-hide-completed" })).toBe("Hide completed");
  });
});
