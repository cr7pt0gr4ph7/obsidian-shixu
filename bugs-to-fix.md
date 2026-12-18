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

## Moving a memo with the selector shows no notice

Moving a memo with the "Move to category…" selector in the memo's footer moves the file, but shows no notice. Dragging a memo onto a category shows the notice `Moved to "<category>"`. The category's `drop` handler (`onDrop` in `src/view/boards/MemoBoard.svelte`) calls `new Notice(tr("view.movedToCategory", …))` after moving the file; the selector's handler (`move` in `src/view/boards/MemoEditor.svelte`) moves the file and refreshes the view, but never shows the notice.

- Spec: `openspec/specs/memos/spec.md`, requirement "Moving, opening and deleting memos", scenario "Move with the selector".
- Failing test in `test/ui/memos.test.ts`, under "moving, opening and deleting": "moves a memo picked in the Move to category selector with a notice".

Likely fix: in `move`, after `moveMemo(...)`, add `new Notice(tr("view.movedToCategory", { category: categoryLabel(sel.value) }));`, as the `drop` handler does.

## Overdue repeating tasks get their next date counted from today

With auto-postpone on (the default), the view moves every overdue open task to today when it opens or the day changes (`applyAutoPostpone` in `src/store.ts`). When such a repeating task is completed, `spawnNextRepeatIfNeeded` computes the next occurrence from that new date, not from the task's old date. So `📅 2026-12-03 🔁 every 2 weeks`, completed on 2026-12-05, gets 2026-12-19 instead of 2026-12-17, and `📅 2024-02-29 🔁 every year` gets 2027-12-05 instead of 2027-02-28.

The two specs conflict: the recurrence spec computes from the task's date, while auto-postpone changes that date first. This conflict is recorded as a `-contradicts` edge in [[lat.md/task-lifecycle#Task lifecycle#Rescheduling#Auto-postpone]].

- Specs: `openspec/specs/recurrence/spec.md`, requirement "Next occurrence date" (scenarios "Overdue monthly task rolls into the future", "Interval", "Leap day" and "Custom rule"; the weekday scenarios give the same date either way, because today is a Saturday); `openspec/specs/task-operations/spec.md`, requirement "Automatic postponing of overdue tasks".
- Tests: the next-date tests in `test/ui/recurrence.test.ts` turn auto-postpone off, so they pass. With the default settings, the tests for these four scenarios fail.

Possible fixes: remember the original date when auto-postpone moves a task (for example in a field) and count the next occurrence from it, or leave repeating tasks out of auto-postpone. Or, if the current behavior is intended, state in the recurrence spec that its scenarios assume auto-postpone is off and add a scenario for an auto-postponed task.

## Clicking a tag group row doesn't collapse the group

In tag tree display, a parent path that no task uses as a tag itself is shown as a group row. Only the row's chevron collapses or expands the group. A click on the rest of the row runs the handler meant for tag entries (`onclick` in `src/view/rail/RailTagItem.svelte`): it sets `ctx.activeTag` to the row's empty tag, so nothing visible changes. Folder rows in "My lists" collapse when clicked anywhere.

- Spec: `openspec/specs/sidebar/spec.md`, requirement "Tag tree display", scenario "Collapse a tag group".
- Failing test in `test/ui/sidebar.test.ts`, under "tag tree display": "hides and shows a group's tags when its row is clicked".

Likely fix: in `onclick`, call `toggle.onToggle()` and return when the row has no tag of its own (`!tag && toggle`).

## "Weekend" in the detail drawer picks a Friday on Saturdays

The "Weekend" quick date button should move a task to the coming Saturday. The drawer's `quickDates` (`src/view/task/TaskDetail.svelte`) computes the offset as `(6 - base.getDay() + 7) % 7 || 6`. On a Saturday the first part is 0, so it adds 6 days and picks the next Friday (2026-12-11 for Saturday 2026-12-05) instead of a Saturday.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Quick date buttons".
- Failing test in `test/ui/task-detail.test.ts`, under "quick date buttons": "picks a Saturday with Weekend when today is a Saturday".

Likely fix: use `|| 7` instead of `|| 6`, or decide whether "the coming Saturday" on a Saturday means today and state it in the spec.

## The note field's growth is faked

jsdom computes no layout, so a textarea's `scrollHeight` is always 0. The test makes `scrollHeight` follow the number of lines, then checks the height that `resizeTextarea` (`src/view/controls/autoSize.ts`) sets in `--sx-ta-h`. It does not check that the field really grows on screen, for example that the CSS uses `--sx-ta-h` or that long text scrolls once the field reaches its maximum height.

- Spec: `openspec/specs/new-task-dialog/spec.md`, requirement "Dialog fields", scenario "Growing note field".
- Test in `test/ui/new-task-dialog.test.ts`, under "fields": "grows the note field with its content".

## Tab moving on from a group of pills is not checked

jsdom does not move the focus when Tab is pressed. The test checks the roving tabindex that `src/view/controls/PillGroup.svelte` sets: only the selected pill has `tabIndex` 0, so Tab should leave the group from it. It does not check that Tab really moves the focus to the next group of the dialog.

- Spec: `openspec/specs/new-task-dialog/spec.md`, requirement "Date presets and inputs", scenario "Keyboard navigation of pills".
- Test in `test/ui/new-task-dialog.test.ts`, under "date presets and inputs": "moves the selection and the focus with → and keeps only the selected pill in the Tab order".

## Sidebar layout is checked through styles only

jsdom has no layout and no `:hover`. The sidebar tests load the plugin's stylesheet (`width: 1200`) and check computed styles instead:

- "List entry": the pin and `⋯` buttons are hidden until the entry has the focus (`:focus-within`, which shares its CSS rules with `:hover`). The test doesn't hover.
- "No matching tags": the placeholder row has the same padding, font size and line height as a tag entry. The test doesn't measure the height.
- "Always visible": the footer with the gear is the sidebar's last child and `position: sticky` at the bottom. The test doesn't check that it stays on screen while scrolling.
- "Pin from far down the list" and "Unpin from far down the list": every row of the sidebar gets a fake height of 30 px. The tests check the scroll correction, not the real row heights.

- Spec: `openspec/specs/sidebar/spec.md`, requirements "My lists", "Sidebar search results", "Settings button" and "Stable position when favorites change".
- Tests in `test/ui/sidebar.test.ts`.

## The detail drawer's growing fields are faked

As for the note field of the new task dialog, the test makes the title's and note's `scrollHeight` follow their content and checks the height that `resizeTextarea` sets in `--sx-ta-h`.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Title and note", scenario "Growing fields".
- Test in `test/ui/task-detail.test.ts`, under "title and note": "grows the title and note fields with their content".

## A date picked in the drawer's date picker is a change without focus

jsdom has no date picker. The test changes the due date while the input has no focus, as a touch picker does, and checks that it is saved at once. On the desktop, the input has focus while its picker is open. The drawer then saves the date only when the input is left (see `saveOnLeave` in `src/view/task/TaskDetail.svelte`), like a typed date. Check in real Obsidian whether a date picked there is saved without leaving the input.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Saving date and time inputs", scenario "Picker saves immediately".
- Test in `test/ui/task-detail.test.ts`, under "saving date and time inputs": "saves a due date picked in the date picker right away".

## The drawer's footer staying visible is checked through the stylesheet

jsdom does not scroll. The test checks that the footer sits outside the drawer's body, that the body scrolls (`overflow-y: auto`) and that the footer does not shrink, not that it stays on screen while scrolling.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Drawer footer", scenario "Footer stays visible".
- Test in `test/ui/task-detail.test.ts`, under "drawer footer": "keeps the footer outside the drawer's scrolling body".

## Tab leaving the drawer's quick date buttons is not checked

As for the pills of the new task dialog, the test checks the roving tabindex (only one quick date button has `tabIndex` 0), not that Tab really moves the focus out of the group.

- Spec: `openspec/specs/task-detail/spec.md`, requirement "Quick date buttons", scenario "One Tab stop".
- Test in `test/ui/task-detail.test.ts`, under "quick date buttons": "moves the focus with →, End and Home and keeps only one quick date button in the Tab order".
