// The indentation Obsidian's editor uses, which subtasks follow by default
import type { App } from "obsidian";

/**
 * Whether Obsidian's editor indents with tabs ("Indent using tabs" in its Editor settings) rather than four spaces.
 * The public API has no way to read this: if the vault's `getConfig` is missing or fails, it is Obsidian's default, tabs.
 */
// @tg: implements:: [[decisions#Subtask indentation follows the editor]]
export function readUseTab(app: App): boolean {
  try {
    return (app.vault as unknown as { getConfig?(key: string): unknown }).getConfig?.("useTab") !== false;
  } catch {
    return true;
  }
}
