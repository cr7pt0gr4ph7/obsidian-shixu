## Context

`withShortcut(label, keys)` in `src/view/shortcuts.ts` builds "Label (Keys)" and writes Cmd for
`Mod` on macOS. The header's controls call it with their fixed key. Obsidian keeps the user's
hotkeys in `app.hotkeyManager`: `getHotkeys(commandId)` returns the user's hotkeys for a command
(`{ modifiers: string[], key: string }[]`, or nothing when none were set) and `getDefaultHotkeys(
commandId)` the defaults. Neither is in the public typings; the plugin already uses the equally
private `app.setting` to open its settings tab.

## Goals / Non-Goals

**Goals:**

- The user sees their own hotkey where they would otherwise reach for the mouse.
- No new place to look: same tooltip, same format.

**Non-Goals:**

- A shortcut overview or help panel (rejected in [[decisions#Shortcuts named in tooltips]]).
- Hotkeys in menu entries, which have no tooltips.
- Showing hotkeys of commands that have no control in the view (e.g. "Next section").
- Detecting that a user hotkey shadows a fixed key.

## Decisions

1. **The user's hotkey is added after the fixed key, not instead of it.** Both keys work, so both
   are named: "New task (N, Alt+N)". The user chose this over replacing the fixed key and over
   leaving tooltips as they are.
   - refines: [[decisions#Shortcuts named in tooltips]].
   - *Alternative:* the user's hotkey replaces the fixed key. Shorter, but hides a key that still
     works. Rejected.
2. **Which controls.** Only header controls whose action is a command of `more-commands`:

   | Control | Fixed key | Command |
   | --- | --- | --- |
   | `+` button | `N` | `view-new-task` |
   | search box and the phone layout's search button | `/` | `search-tasks` |
   | "Undo" button | Ctrl+Z | `view-undo` |
   | "Batch" button | none ("Exit batch" names Esc) | `view-toggle-batch-mode` |
   | "Hide completed" toggle | none | `view-toggle-hide-completed` |
   | layout switch ("Board" / "List") | none | `view-switch-layout` |
   | "Report" button of "My day" | none | `copy-daily-report` |

   The "Hide completed" toggle names its hotkey in both states ("Show completed" and "Hide
   completed"). The "Batch" button keeps having no tooltip while its label is shown, unless a hotkey
   is bound.

   The "Report" button of "My month" copies the shown month, the command the current month, so it
   names no hotkey.
3. **Only the first hotkey of a command is named.** Obsidian allows several per command; a tooltip
   with three key combinations stops being readable.
4. **Formatting.** Modifiers in the order Ctrl, Alt, Shift (Cmd, Ctrl, Alt, Shift on macOS: Obsidian's
   `Mod` is written Cmd there, `Meta` is written Cmd on macOS and Win elsewhere), then the key:
   letters in upper case, named keys by their name ("Enter", "Space", "F2", "↑"). Joined with "+",
   as `shortcutKeys()` does.
5. **Looked up when the view draws, refreshed when the view becomes active or the pointer or focus
   enters the header.** Hotkeys change only in Obsidian's settings window. In Obsidian 1.15.1 the
   settings are a separate window, and closing it fires no `active-leaf-change`: the view's tab never
   stopped being active. So the header also looks the hotkeys up again on `pointerenter` and `focusin`
   (before a tooltip can show) and redraws its tooltips only when one changed. `active-leaf-change`
   covers settings changed while another tab was active. No listener on the hotkey manager is needed.
   - *Alternative:* patching the hotkey manager's save function to get an event. More private API for
     no visible gain. Rejected.
6. **Private API behind one function with a fallback.** `commandHotkey(app, id)` is the only place
   that touches `app.hotkeyManager`; if the manager or its function is missing or throws, it returns
   nothing and the tooltips name the fixed keys only.

## Constraints

- Obsidian's public API has no way to read the user's hotkeys. Binds: decision 6 and the wording of
  the requirement (the hotkey is named "when Obsidian makes it available").

## Risks / Trade-offs

- [An Obsidian update changes the hotkey manager] → The fallback of decision 6; the check in real
  Obsidian is part of the tasks and should be repeated when Obsidian's installer version changes.
- [A tooltip names a user hotkey that Obsidian also assigned elsewhere] → The tooltip shows what
  the user bound; Obsidian's Hotkeys settings already mark conflicts.
