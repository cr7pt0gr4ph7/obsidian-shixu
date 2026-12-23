## Context

`src/main.ts` registers the commands with `addCommand({ id, name, callback })`. The view handles its
fixed keys in `onGlobalKey` (`src/view/keyboard.ts`) on its content element, and Ctrl/Cmd+Enter in
its own `Scope`. The view's state lives in `QxViewContext`: `section`, `selectedId` (the task
shown in the detail drawer), `batchMode` and the batch selection, `mobileNavOpen`. The task menu
(`src/view/task/row.ts`) calls the store directly: `toggle`, `postpone`, `setShelved`, `moveTask`,
`remove`, `locateTask`.

## Goals / Non-Goals

**Goals:**

- Every action of the task menu, and the header's toggles, can get a hotkey and appear in the
  command palette, on desktop and on mobile.
- Commands do exactly what the menu entry or button does, including undo steps and notices.
- Ids that later features can extend without renaming.

**Non-Goals:**

- Default hotkeys. Obsidian's guidelines ask plugins not to set any, and every good key is taken.
- Replacing or rebinding the view's fixed keys.
- Commands for the detail drawer's fields, the sort mode, date navigation or the memo editor.
- Commands that act on a task in a note's editor (the capture work covers the editor).

## Decisions

1. **Availability through `checkCallback`.** View commands check that the active view is the Quiet Tasks
   view (`workspace.getActiveViewOfType(QxView)`); task commands also check for a selected task
   or a batch selection. Obsidian hides unavailable commands from the palette and ignores their
   hotkeys, so a hotkey such as Alt+T can mean something else in a note.
   - *Alternative:* always-available commands that show a notice ("Open the Quiet Tasks view first").
     Clutters the palette in every note. Rejected.
   - *Alternative:* acting on the open but inactive view. A hotkey pressed in a note would then
     change a task the user is not looking at. Rejected.
2. **"Selected task" is the task in the detail drawer.** That is `ctx.selectedId`, the same task
   Space completes today. Before acting, a command saves the drawer's pending edits
   (`flushPendingEdits`), because a hotkey with modifiers also fires while focus is in one of the
   drawer's fields.
3. **In batch mode the task commands act on the ticked tasks.** Each such command runs the batch
   action of the batch bar (one undo step, a notice, batch mode ends). Commands without a batch
   counterpart (failed, important, urgent, open in file) are unavailable in batch mode.
   "Postpone one week" gets a batch form, which the batch bar does not have yet. The user chose this
   over disabling task commands in batch mode. The check "selected task or batch selection" is one
   helper, to be reused by the later keyboard-move, indent and clipboard commands.
4. **Fixed keys and user hotkeys live side by side.** The fixed keys stay in `onGlobalKey`. Obsidian
   handles a bound hotkey on the window before the view sees the key and stops the event, so an
   action never runs twice. If a user binds a bare key such as `N` globally, it also fires in notes
   while the view is not active only if the command is available there; view commands are not.
   - motivated_by: [[constraints#Obsidian keymap runs first]].
   - *Alternative:* remove the fixed keys and ship them as default hotkeys. Bare keys as global
     hotkeys would need the "no text field focused" and input method checks that Obsidian's keymap
     does not make. Rejected.
5. **"Search tasks" works everywhere, "Undo last change" only in the view.** Search opens and
   focuses the view like the section commands, then focuses the search box. Undo from a note would
   change a file the user cannot see.
6. **"New task in current section" next to "Quick add task".** The new command is `N`: it opens "New
   task" with the section's defaults (see main-view "Context defaults for new tasks"). "Quick add
   task" stays the command that works from anywhere.
7. **Id scheme.** `open-*` opens a section or panel, `view-*` acts on the view, `task-*` on the
   selected task, `report-*` copies a report. Existing ids keep their names, including `open-list`
   ("Open All tasks"), `quick-add` and `copy-daily-report`. Because `open-list` is taken, nothing
   else is called `*-list` without a verb (`task-move-to-list`).
8. **"Toggle sidebar" adds a hidden state on desktop.** The desktop layout has no way to hide the
   sidebar today. The command needs one to be worth binding; the state is a view preference
   (`sidebarHidden`). In the phone layout the command toggles the existing drawer and saves nothing.
   No button is added: the command is the only way to hide it, and to show it again. To keep users
   from losing the sidebar, the hidden state leaves a narrow handle at the left edge that shows it
   again on click.
9. **List picker as a `FuzzySuggestModal`.** Obsidian's own picker gives search, arrow keys and
   mobile behavior for free. It lists every list except the task's own, in sidebar order.
10. **Reports.** "Copy weekly report" copies this week's report, "Copy monthly report" the current
    month's (not the month shown in "My month", so the command means the same from everywhere).
    The user chose not to add commands for the previous week or month.

## Constraints

- Obsidian keymap: hotkeys are handled on the window before a view's listeners
  ([[constraints#Obsidian keymap runs first]]). Binds: "Command availability" and decision 4.
- Obsidian stores hotkeys by `<plugin id>:<command id>`. Binds: "Commands and their ids".
- Obsidian's command palette lists a command only while its `checkCallback(true)` returns true.
  Binds: "Command availability".

## Risks / Trade-offs

- [34 commands crowd the palette] → 19 of them are hidden unless the view is active.
- [A user hides the sidebar by accident and cannot find it] → The edge handle of decision 8, and
  the command is only available while the view is active.
- [A hotkey fires while the user types in the drawer's note field] → Only hotkeys with modifiers can
  do that; pending edits are saved first, so no text is lost.
- [Command names are fixed at load] → As today for the existing commands: after changing Obsidian's
  language, the names change with the next restart.
