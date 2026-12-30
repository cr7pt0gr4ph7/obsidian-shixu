// The keys that move what is typed in place: Alt with the arrow keys (→ and ← also as Tab and Shift+Tab, if the setting is on) in a row's title field move the edited task, in an "Add task" or
// "Add subtask" field the place of the new task. The views' Scopes claim them before Obsidian's keymap runs a hotkey; the
// fields handle them themselves while a suggestion list has the keymap.
import { Platform } from "obsidian";
import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
import type { QxSettings } from "#obsidian-plugin/settings/index";
import type { TaskHost } from "./host.svelte";

/** In: one level down; out: one level up; up and down: among what is on the same level */
export type InlineMove = "in" | "out" | "up" | "down";

const ARROWS: Record<string, InlineMove> = { ArrowRight: "in", ArrowLeft: "out", ArrowUp: "up", ArrowDown: "down" };

/** Whether Tab and Shift+Tab indent tasks on this device */
export function tabIndentsHere(settings: Pick<QxSettings, "tabIndents">): boolean {
  return platformChoiceApplies(settings.tabIndents, Platform.isMobile);
}

/** Tab as Alt+→ and Shift+Tab as Alt+←, where the setting is on; null: another key, or the setting is off on this device */
// @tg: implements:: [[openspec:task-operations#Tab as an indent key]]
export function tabMoveOf(ctx: TaskHost, ev: KeyboardEvent): "in" | "out" | null {
  if (ev.key !== "Tab" || isImeEvent(ev) || ev.ctrlKey || ev.metaKey || ev.altKey || !tabIndentsHere(ctx.store.getSettings())) return null;
  return ev.shiftKey ? "out" : "in";
}

/** What the key asks for; null: another key */
function inlineMoveOf(ctx: TaskHost, ev: KeyboardEvent): InlineMove | null {
  if (ev.key === "Tab") return tabMoveOf(ctx, ev);
  if (isImeEvent(ev) || ev.ctrlKey || ev.metaKey || ev.shiftKey || !ev.altKey) return null;
  return ARROWS[ev.key] ?? null;
}

/** Act on the key if it moves what is typed in the focused field; false: the key is not for it */
// @tg: implements:: [[openspec:inline-add-row#Moving the field with the keyboard]]
// @tg: implements:: [[openspec:task-operations#Moving a task while its title is edited]]
export function onInlineMoveKey(ctx: TaskHost, ev: KeyboardEvent): boolean {
  const move = inlineMoveOf(ctx, ev);
  const active = ctx.contentEl.ownerDocument.activeElement;
  if (!move || !active || !ctx.contentEl.contains(active)) return false;
  // Held down, the key would go on with the next level
  const held = ev.repeat && (move === "in" || move === "out");
  if (ctx.addRowMove && active.classList.contains("qx-addrow-input")) {
    if (!held) ctx.addRowMove(move);
    return true;
  }
  if (!ctx.movesRows() || !ctx.titleEdit?.row.contains(active)) return false;
  if (!held) void ctx.moveTitleEdit(move, ev.repeat);
  return true;
}

/** The same for the `keydown` of a field, unless a Scope handled the key already */
export function onInlineFieldKey(ctx: TaskHost, ev: KeyboardEvent): boolean {
  if (ev.defaultPrevented || !onInlineMoveKey(ctx, ev)) return false;
  ev.preventDefault();
  ev.stopPropagation();
  return true;
}
