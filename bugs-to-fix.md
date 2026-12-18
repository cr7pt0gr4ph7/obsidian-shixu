# Bugs to fix

Known bugs in the current implementation, found by the UI tests in `test/ui/`. Each bug has failing tests that stay in place, with a comment that explains the bug. Remove an entry once its tests pass.

## Keys typed with an input method editor are handled as shortcuts

The view's keyboard handler (`onGlobalKey` in `src/view/keyboard.ts`) never checks `isImeEvent` (`src/view/ime.ts`). So keys that an input method editor (for example a Chinese input method) uses to compose text are handled as shortcuts:

- Space completes the selected task.
- `N` opens "New task".
- Escape, pressed to cancel a composition in the search box, leaves the search box.

This breaks the constraint [[lat.md/constraints#Constraints#Input method editors]].

- Spec: `openspec/specs/main-view/spec.md`, requirement "Keyboard shortcuts", scenario "Input method editor".
- Failing tests in `test/ui/main-view.test.ts`, under "keyboard shortcuts":
  - "ignores keys typed with an input method editor"
  - "does not handle Space as a shortcut while composing"
  - "does not handle N as a shortcut while composing"

Likely fix: return early from `onGlobalKey` when `isImeEvent(ev)` is true, as the task row, detail drawer and dialogs already do.

## The query pill in My day appears only after the next full redraw

Typing in the header's search box only redraws the board (the search box's `onChange` in `src/view/header/header.ts` calls `CurrentBoard.render`). On boards without their own filter bar, such as "My day", the pill that shows the query is part of the filter banner (`renderFilterBar` in `src/view/render.ts`). The banner sits outside the board, so the pill only appears after the next full redraw, for example after switching sections.

- Spec: `openspec/specs/main-view/spec.md`, requirement "Search", scenario "Query pill".
- Failing test in `test/ui/main-view.test.ts`, under "search": "shows the query as a pill in My day that clears the search when clicked".

Likely fix: redraw the filter banner too when the query changes, or redraw the whole view when the search box turns empty or non-empty.

## The header shows "List" after the shown list is deleted

When the list shown in a single-list board no longer exists (for example after its file was deleted), the board falls back to the first list, but the header still shows the generic title "List" without an icon. `renderView` (`src/view/render.ts`) builds the header before the board. The header (`Header.build` in `src/view/header/header.ts`) looks up `ctx.activeListName`, which still names the deleted list. Only afterwards does `SingleListBoard.render` (`src/view/boards/list.ts`) switch `ctx.activeListName` to the first list.

- Spec: `openspec/specs/list-boards/spec.md`, requirement "Single list", scenario "List no longer exists".
- Failing test in `test/ui/list-boards.test.ts`, under "single list": "falls back to the first list, with its name in the header, when the shown list no longer exists".

Likely fix: resolve the shown list (falling back to the first list) before the header is built, for example in a shared helper that both `Header.build` and `SingleListBoard.render` use.

## Moving a memo with the selector shows no notice

Moving a memo with the "Move to category…" selector in the memo's footer moves the file, but shows no notice. Dragging a memo onto a category shows the notice `Moved to "<category>"`. In `MemoBoard` (`src/view/boards/memo.ts`), the category's `drop` handler calls `new Notice(tr("view.movedToCategory", …))` after `renameFile`; the selector's `change` handler renames the file and redraws, but never shows the notice.

- Spec: `openspec/specs/memos/spec.md`, requirement "Moving, opening and deleting memos", scenario "Move with the selector".
- Failing test in `test/ui/memos.test.ts`, under "moving, opening and deleting": "moves a memo picked in the Move to category selector with a notice".

Likely fix: in the selector's `change` handler, after `ctx.app.fileManager.renameFile(file, target)`, add `new Notice(tr("view.movedToCategory", { category: MemoBoard.categoryLabel(ctx, sel.value) }));`, as the `drop` handler does.

## Overdue repeating tasks get their next date counted from today

With auto-postpone on (the default), the view moves every overdue open task to today when it opens or the day changes (`applyAutoPostpone` in `src/store.ts`). When such a repeating task is completed, `spawnNextRepeatIfNeeded` computes the next occurrence from that new date, not from the task's old date. So `📅 2026-12-03 🔁 every 2 weeks`, completed on 2026-12-05, gets 2026-12-19 instead of 2026-12-17, and `📅 2024-02-29 🔁 every year` gets 2027-12-05 instead of 2027-02-28.

The two specs conflict: the recurrence spec computes from the task's date, while auto-postpone changes that date first. This conflict is recorded as a `-contradicts` edge in [[lat.md/task-lifecycle#Task lifecycle#Rescheduling#Auto-postpone]].

- Specs: `openspec/specs/recurrence/spec.md`, requirement "Next occurrence date" (scenarios "Overdue monthly task rolls into the future", "Interval", "Leap day" and "Custom rule"; the weekday scenarios give the same date either way, because today is a Saturday); `openspec/specs/task-operations/spec.md`, requirement "Automatic postponing of overdue tasks".
- Tests: the next-date tests in `test/ui/recurrence.test.ts` turn auto-postpone off, so they pass. With the default settings, the tests for these four scenarios fail.

Possible fixes: remember the original date when auto-postpone moves a task (for example in a field) and count the next occurrence from it, or leave repeating tasks out of auto-postpone. Or, if the current behavior is intended, state in the recurrence spec that its scenarios assume auto-postpone is off and add a scenario for an auto-postponed task.
