# A. Drag and drop

Base: `origin/v2` (009c6fd). Paths are relative to the repository. "Proof" = run in a scratch copy with the UI harness
(`dd-proof/test/ui/ddproof.test.ts`; for PR 118 `dd-pr118/test/ui/pr118.test.ts`). jsdom has no
layout or pointer hit testing, so what a pointer really hits was read from the CSS, not seen on screen.

## 1. Matrix

Marks: **line** = 2.5px line (`is-drop-before/after`), **ring** = inset outline of a row (`is-drop-into`), **outline** = `drop-highlight` of a
card/column/cell, **tint** = 12-16% background, **-** = refused, no mark. (!) = finding, see the ID.

### 1a. A top-level task (T), a subtask (S), a batch selection (B) x targets

| Target | T | S | B | Mark | Notice on success (T) | Without dragging |
|---|---|---|---|---|---|---|
| Row, list boards, left half | before row, sort -> Manual | last subtask of the row's task | together before row | line / ring | none (DD-12) | Alt+up/down, menu "Move up/down", cut + paste |
| Row, day card, left half | reorder / reschedule into place | last subtask | same | line / ring | "Rescheduled to" | Alt+up/down |
| Row, right half (setting on) | last subtask of the row | last subtask (whole line) | last subtasks | ring | none | **none for a top-level task** except cut + paste onto a subtask |
| Row, matrix / My month, left half | falls through to quadrant / day | last subtask | as T / S | outline / ring | as the card | - |
| Row, Waiting / Recurring / shelf / kanban "All" column, left half | - | last subtask | - / ring | none / ring | - | - |
| Row, Unscheduled | before row in its list | last subtask | same | line / ring | none | Alt+up/down |
| Own row | nothing | nothing | nothing | line above | - | - |
| Among shown subtasks | - (PR 118: taken) | between two | only if all S (PR 118: all) | line | - | Alt+up/down (S only) |
| Subtask's own line | - (PR 118: taken) | upper/lower half | same | line | - | Alt+up/down |
| End zone, list boards + Unscheduled | end of list | - | end | line | none | Alt+down |
| Gap / body, All, single list, kanban | between rows | - | same | line | none | - |
| Gap / body, **Unscheduled** | **- (!DD-4)** | - | - | none | - | Alt+up/down works across groups |
| Header, All section, kanban column | move to list | - | move | outline | **none (DD-12)** | menu "Move to list" |
| Header, **Unscheduled** group | **- (!DD-4)** | - | - | none | - | Alt+up/down, paste |
| Kanban "All" column, "New list" column | - | - | - | none | - | - |
| Day card header (My day/week) | reschedule / to end of day | dated, subtask stays put (!DD-8) | reschedule | outline | "Rescheduled to" | menu, Alt+up/down |
| Day card body | between rows | - | between rows | line | "Rescheduled to" | Alt+up/down |
| Collapsed day card / section | yes (header) | as header | yes | outline | as header | - |
| **Shelf card** (header, body, rows) | **- (!DD-6)** | - (rows: ring) | - | none | - | menu "Move to shelf", batch bar "Shelve" |
| Month calendar cell | reschedule | dated (!DD-8) | reschedule | outline | "Rescheduled to" (also when nothing changes, DD-13) | menu; no key |
| Month stream card, body | reschedule | dated (!DD-8) | reschedule | outline | same | same |
| Matrix quadrant | set flags | set flags on S (!DD-8) | set flags | outline | "Moved to" | Alt+up/down (T, B) |
| Schedule hour | date + full hour (!DD-7) | date + hour, not shown afterwards (!DD-8) | same | tint | "Scheduled for" | cut + paste, drawer |
| **Schedule "All day / no time"** | **- (!DD-5)** | - | - | none | - | drawer only |
| Timeline hour cell | date + hour, minutes kept, length kept | - | no batch in this layout | tint | date and time | menu (days only), drawer |
| Timeline "All day" strip | date, time removed | - | n/a | tint of the day | "Rescheduled to" | drawer |
| Timeline strip **over a multi-day bar** | **- (!DD-3)** | - | n/a | none | - | - |
| Timeline day heading | - (DD-14) | - | n/a | none | - | - |
| Sidebar list (My lists, favorites) | move | - | move, ends batch mode (deferred `keep-batch-mode-on-sidebar-drops`) | tint | "Moved to" | menu |
| Sidebar folder, tag, favorite tag, context, "Unassigned", section entry (My day, Goals, ...) | - (DD-15) | - | - | none | - | varies: goal in menu + batch bar; tag, context: drawer only |
| Recurring column, Waiting card, goal card | - (DD-15) | - | - | none | - | drawer; "Waiting for..."; "Goals" submenu |
| Header focus button, filter bar, detail drawer, Today panel, calendar events (PR 120) | - | - | - | none | - | panel and events: refusal is spec'd |

All task drops are one undo step. T/B drops on list and day rows switch the sort mode to "Manual"; that setting is not undone.

### 1b. Other draggable things

| Source | Target | Effect | Mark | Undo | Without dragging |
|---|---|---|---|---|---|
| Sidebar list | sidebar list | takes its place | line, always **above** (!DD-1) | no (not listed in the undo spec, DD-17) | menu "Move up/left", "Move down/right" |
| Favorite list | favorite or My lists entry | reorders **My lists**, favorites unchanged (!DD-2) | line above | no | none for favorites' own order |
| Sidebar list | section of "All" / kanban column | reorders | outline (!DD-1) | no | menu |
| Kanban column header | column | reorders | outline (!DD-1) | no | menu |
| Kanban column header | sidebar list | reorders, only if "My lists" is manual | line above | no | menu |
| List | folder | - | none | - | "Rename list" |
| Context | context | takes its place | line on the correct side | no | **none (!DD-10)** |
| Context | "Unassigned" | - (spec'd) | none | | |
| Tag, favorite tag, folder, section entry | - | not draggable | | | |
| Goal (card) | - | not draggable, ordered by period | | | |
| Memo | category | moves the file | tint, also on its own category (DD-13) | no | "Move to category..." |
| Memo | "All", "+ New category" | - | none | | |
| Schedule event | as a task | as a task | as a task | yes | |
| Timetable block | hour row | moves in the preview | tint | n/a (preview) | menu, exemplary |
| "Did not fit" item, "Matches in other views", done list in the day progress | - | not draggable | | | menu (matches) |
| Subtask / link grip (drawer, New task) | same list | slides aside | gap | drawer yes, dialog n/a | Alt+up/down |
| Text or files from outside | - | nothing listens; dragging a task into a note inserts nothing (only `text/shixu-task` is set) | none | | Ctrl+C / Ctrl+V does both (DD-16) |

## 2. Findings

### DD-1 Dragging a list down shows the line above the target, but the list lands below it
- bug / spec-vs-code, **high**, `clear`, S
- `src/store.ts:2321` `reorderList`: `names.splice(fromIdx, 1); names.splice(toIdx, 0, fromName)`: moved down, a list ends *after* the target.
  `src/view/rail/RailListItem.svelte:58` always sets `dropBefore = true`. Proof 1: A onto C marks `is-drop-before` on C, result B, C, A.
- Spec: task-rows "Drop indicators", "the place where it would land if released SHALL be marked". `lat.md/view.md:246` even says contexts work "as a dragged list does, and the
  line marking the spot is drawn on the side it will land on"; only `RailContextItem.svelte:56` does that (`dragFrom > index ? "before" : "after"`).
- Kanban columns and sections of "All" have the related gap: a dragged list outlines the whole column, the same look as "the task moves into this list", with no side shown
  (`dragDrop.ts:373`; Proof 3).
- Fix: the context entry's before/after logic for lists; for columns a vertical line at the side it lands on. The spec's line sentence should then name columns, and task-lists "List order" should say
  "takes its place: before it when moved up, after it when moved down" as contexts "Reorder contexts" does (it only has the up case).

### DD-2 Dragging a favorite list changes the hidden order of "My lists", never the favorites
- bug / spec-vs-code, **high**, `decision`, S
- `RailFavorites.svelte` renders `RailListItem` without `reorderable`, which defaults to `true`; the drop calls `store.reorderList`. Favorites are shown in pin order (sidebar "My favorites": "each in pin order").
- Effect: the line appears, the drop leaves the favorites as they are and silently reorders "My lists" and "All". It also works while "My lists" is sorted, against sidebar "List and tag sort order":
  "lists SHALL be draggable only in the manual order". Proof 2 (sorted by name, C onto A): favorites A, B, C unchanged, "All" now C, A, B.
- Options: (a) favorites not draggable, still take tasks (S, smallest, matches the spec); (b) dragging reorders the pins (M, needs spec, favorite tags too).

### DD-3 The timeline's "All day" strip refuses a drop on a multi-day bar
- bug / spec-vs-code, **medium**, `clear`, S
- planning-boards "Timeline drops": "every day's part of the "All day" strip SHALL be a drop target". Bars (`TimelineBoard.svelte`, `.sx-tlb-bar`) are siblings above `.sx-tlb-strip-day` (z-index 2) and have only `timelineDrag`,
  so a drag over a bar reaches no target. Proof 4: no mark over the bar, drop does nothing; next to it the strip is marked.
- A trip cannot be moved by one or two days by dropping it where its own bar lies, and with several bars most of the strip is dead.
- Fix: while a task is dragged let bars pass the pointer through (class on the grid, `pointer-events: none`; not on the source before the drag has started), or make each `.sx-tlb-bar-day` a `timelineDropTarget`.

### DD-4 "Unscheduled" groups take tasks on rows and end zones, but not on the heading or between rows
- missing-hint / asymmetry, **medium**, `clear`, S
- `UndatedBoard.svelte` passes `inlineDropList` (rows, end zone) but has neither `listDropTarget` on the section nor `orderedBody` on the body, as `ListBoard.svelte` has. Proof 5: heading and gap no mark, row and end zone a line. The mark flickers on the way.
- Specs: task-rows "Dragging tasks" names "list sections" and "Drop indicators" wants marks "on every board"; the ordered-body paragraph leaves "Unscheduled" out. Keyboard moves and paste treat its groups as lists (task-operations "Keyboard moves across cards", task-clipboard "Paste target").
- Fix: add both attachments and name "Unscheduled" in task-rows "Drop indicators", list-boards "Drag and drop in list boards" and unscheduled-board. That spec doesn't mention dragging at all; neither do recurring-board and waiting-for, whose rows are draggable.

### DD-5 "Schedule": a task can be dragged to an hour, but not back to "All day / no time"
- missing-action, **medium**, `decision`, S
- `ScheduleBoard.svelte` `.sx-timeline-allday` has no drop target (Proof 6: no mark). The timeline has exactly this ("Drop on the all-day strip removes the time"). The only way back is the drawer.
- Options: (a) add it: drop sets the shown day and removes the time (recommended); (b) state in "Schedule interactions" that the area refuses drops.

### DD-6 The shelf gives tasks but takes none
- missing-action, **medium**, `decision`, S-M
- Shelved tasks can be dragged onto a day, hour or strip (task-operations "Shelving tasks"), but `ShelfCard.svelte` is no target. Proof 8: no mark. "Move to shelf" exists in the menu and the batch bar.
- Not recorded as deliberate in `lat.md/decisions.md` (section on shelving explains only taking off by drop).
- Options: (a) card takes top-level tasks and selections as a whole, outline, notice as the menu's (the card is only shown while something is shelved; showing it during a drag is a further question); (b) state the refusal in the spec.

### DD-7 "Schedule" and the timeline treat the same drop on an hour differently
- spec-vs-spec, **medium**, `decision`, S-M. Proof 6, all in "Schedule" on 2026-12-05:

| Drop | Schedule (`ondrop`, `store.update {due, time}`) | Timeline (`dropInTimeline`) |
|---|---|---|
| task at 09:20 on the 09:00 row | 09:00, minutes lost | unchanged (spec'd) |
| `🛫 05 📅 07` on its first day | `📅 2026-12-05`: the trip shrinks to one day | length kept (spec'd) |
| shelved task | stays `[shelved::yes]` | taken off the shelf (spec'd) |
| undo label | "edit" | "reschedule" |
| notice | time only | day and time |

- "Schedule interactions" says "its time to the full hour" and is met literally, but losing a date range is not mentioned there, and task-operations "Shelving tasks" wants "dropping it on a day" to unshelve.
  `lat.md/decisions.md` "Timeline drops move a multi-day task as a whole" accepts the difference for *day cards* ("aligning the two is left to the user"), not for "Schedule".
- Related: on a day card or calendar day before its start date, a multi-day task gets an inverted range (Proof 14: `🛫 2026-12-06 📅 2026-12-05`). The accepted "changes only the date" does not say so.
- Options: (a) "Schedule" uses `dropInTimeline`, batch too (recommended), and day drops at least never end before the start; (b) day cards also move the range as a whole; (c) document the differences.

### DD-8 A dragged subtask is taken by day headers, month days, quadrants and Schedule hours, where nothing visible happens, and refused by the timeline
- spec-vs-spec, **medium**, `decision`, S
- `taskDropZone` (`dragDrop.ts:431`) takes subtasks; `timelineDropTarget` (`:811`) refuses them. The timeline spec says only "Dropping a task".
- These boards list top-level tasks only: Proof 13, a subtask on tomorrow's header gets the date and the notice "Rescheduled to Tomorrow" while tomorrow's card shows nothing new. Proof 6: "Scheduled for 12:00", no event appears.
- **Contradiction inside task-rows "Drop indicators"**: "A dragged subtask SHALL be refused in such a body outside the rows" versus scenario "Subtask over another day card": over "an empty part of tomorrow's card ... tomorrow's card is highlighted".
  Code refuses the body; the test (`test/ui/task-rows.test.ts:734`) quietly uses the card *head*. The scenario should say "the header of tomorrow's card" (`clear`, S). PR 118 keeps the contradiction, and in it `C` would no longer be simply "outlined": on the left half it gets a line.
- Options: (a) refuse subtasks on all of them, as the timeline does (then scenario "Back from a row to a quadrant" changes); (b) keep, and take them in the timeline too; the spec should then say what the drop does to a subtask.

### DD-9 PR 118: the hint "Insert as top-level task" is shown where the drop does something else or nothing
- PR 118, spec-vs-code of that branch, **high for the PR**, `decision`, S-M. `dropHints` shows both hints on every split row; it never asks whether the left half does anything. Run on the PR branch:

| Board, left half of a row | Hint | Mark | Drop |
|---|---|---|---|
| Recurring, task (same: Waiting, kanban "All" column) | "Insert as top-level task" highlighted | none | nothing |
| Shelf card row, task | highlighted | none | nothing |
| Matrix, task | highlighted | quadrant outlined | changes the priority, not the place |
| Matrix, subtask | highlighted | line above the row | becomes top-level before that row *in its list*, without the quadrant's flags, and the sort mode switches to "Manual" though the matrix has no manual order |
| My month, subtask | highlighted | line above the row | becomes an undated task: disappears from the board, no notice |

- The branch's spec says so for "other boards" ("in that task's list"), but then the line and the hint promise a place the task doesn't take, against "the place where it would land if released SHALL be marked".
- Options: (a) hide the left hint where the left half is refused or left to the card, and make a lifted subtask take the date / flags as a top-level task does there; (b) split rows only on list boards and day cards.
- `naming` in the same PR: "Insert as sub-task" / "Insert as top-level task"; the app writes "subtask" everywhere else (37 lines in `en.json`), and "Insert" appears for no other move ("Move to ..."). `clear`, S.

### DD-10 Contexts can only be reordered by dragging
- missing-action, **medium**, `clear`, S
- `rail/menus.ts` `openContextMenu` has "Edit context" and "Delete context"; the list menu has "Move up / left" and "Move down / right" for the same job. HTML dragging is unreliable on touch (`lat.md/constraints.md:98`), so the order can't be changed on a phone.
- Fix: "Move up" / "Move down" in the context menu (manual order only), and contexts "Context menu".

### DD-11 Many drops are missing from the activity log
- spec-vs-code, **medium**, `clear`, M
- `openspec/changes/activity-log` (not deferred, implemented): an entry for "every change it makes to tasks and lists: ... rescheduling, moving, reordering ... every batch action".
  These store operations push an undo step but never call `this.log`: `dropInTimeline`, `nestTasks`, `batchMoveTo`, `batchMoveSubtasks`, `batchRescheduleIntoDay`, `batchUpdate` (quadrants, hours);
  for keyboard moves also `batchSetPriority`, `moveBlock`, `reorderDayBlock`. A single drop on a list or day card is logged, the same drop on the timeline or of a selection is not. "Revert" is then missing too.
- The same method list probably has more gaps outside dragging (`edit`, `pasteTasks`, `batchAddGoal`, ...); left to the reviewer of that area.

### DD-12 Same move, different feedback
- naming / asymmetry, **low**, `decision`, S. Proof 12.
- A task on a *sidebar* list: "Moved to ...". On a section or column header of "All": nothing, although a *selection* dropped there reports "Moved 2 tasks to ...".
- A drag that switches the sort mode to "Manual" is silent (`dragDrop.ts:272`); the same move by Alt+up/down shows "Sort mode: Manual" (`keyMove.ts` `ensureManualSort`, spec'd). The rows jump in both cases, and decisions.md titles this "Keyboard moves do what a drop does".
- Suggested: notice on the switch for drags too; notice on section/column drops.

### DD-13 Places are marked, or a notice shown, where the drop changes nothing
- asymmetry, **low**, `decision`, S
- Own calendar day: outlined, "Rescheduled to Today" (Proof 9), and an undo step that restores nothing. Own quadrant: outlined, notice, undo step (single task only, `batchUpdate` skips it). Own list: section outlined, no effect; sidebar entry says `Moved to "A"` (Proof 12). Own memo category: tinted, no effect.
- A *completed* task on a calendar day: "Rescheduled to 12/20", gets `📅` and `[postponed::15]`, but stays on the day it was completed (Proof 9).
- The timeline and batch operations already skip unchanged tasks; a list's own entry is not marked. Suggested: no notice and no undo step without a change, at least.

### DD-14 Smaller mark and look differences (all low, S, `clear` unless noted)
- Schedule event over itself: `is-drop-before` is set, but only `.sx-task` has a style for it, so nothing shows (spec "Own row"), and the hour isn't marked either (Proof 6).
- A dragged Schedule event is not dimmed: `is-dragging` is styled for `.sx-task`, `.sx-tl-block`, `.sx-tlb-item` and `.sx-col` only. The same for sidebar lists and contexts, which set the class without any style; memos don't even set it.
- `RailContextItem` clears its line on every `dragleave`, also onto its own icon or label; `RailListItem` checks `relatedTarget`.
- The grab cursor appears only on kanban headers and sort grips; rows, sidebar lists, contexts and memos show the normal pointer (`decision`).
- Touch: tasks, blocks and timeline items check `isCoarsePointer()`; sidebar lists, contexts, memos and kanban headers stay `draggable`. mobile "Touch gestures" only forbids tasks, planning-boards "Timeline in narrow panes" says "nothing SHALL be draggable".
- Timeline day headings take no drop while day card headers do (`decision`; the spec lists hours and strip only).
- "Waiting for": a subtask shown as a row of its own is treated as a top-level row, so a subtask dropped on it goes one level deeper (Proof 10), while the same subtask under its parent places it before or after. PR 118's `deeper-subtasks` proposal says that is not possible by drag and drop.

### DD-15 Sidebar and cards that name an attribute don't take tasks
- missing-action, **low-medium**, `decision`, M
- Quadrants, days, hours and lists set what they stand for when a task is dropped. These look equivalent but refuse without a mark: sidebar **tags** (add the tag), **goals** (goal card; "Goals" submenu and batch bar exist), **"My day"** (today), **Recurring columns** (rule; their `+` presets it), **Waiting cards** (person), **contexts**, sidebar **folders**.
- Tags are the strongest case: neither the task menu nor the batch bar can add one, so there is no quick way at all. Contexts are the weakest: a context is a set of tags, a drop would be ambiguous.
- Options: choose per target; or state in task-rows "Dragging tasks" that only the listed targets take tasks.

### DD-16 Nothing can be dragged in from or out to notes
- missing-action, **low**, `decision`, M
- Copy and paste exchange task lines with other notes (task-clipboard); a drag sets only `text/shixu-task`, so dropping a row in an open note inserts nothing, and dragged text over the view is ignored. No spec says so. Option: put the clipboard text on the drag as `text/plain`, or leave and state it.

### DD-17 Spec texts that lag behind
- docs, **low**, `clear`, S
- task-rows "Dragging tasks" (list and scenario "Drop targets", :387, :410) and the mark list (:418) don't name the timeline's hours and strip, which planning-boards requires; nor "for top-level tasks the right half of a row".
- task-operations "Moving tasks between lists" (:405): appended at the end "unless it is dropped onto a task row"; a drop between rows also places it ("Drop indicators"). planning-boards "Day cards" has the same gap: "tasks of the same day are moved to its end" is true for the header only.
- task-operations "Moving tasks with the keyboard" (:894) lists "Recurring", "My month" and "Schedule" as boards without manual order. "Waiting for" is missing, and there Alt+up/down does nothing without the notice (`keyMove.ts` `UNORDERED`, `ORDERED_CARD`; S fix in code too).
- task-operations "Undo access and scope" lists what can't be undone (list creation, renaming, deletion, settings ...) but not reordering lists or contexts, nor moving memos, all done by drag.
- usage-hints "Batch actions hint" counts a drag to today or tomorrow; the timeline's drops never report (`timelineDropTarget` has no `reportReschedule`).

## 3. Relation to open work
- PR 118 settles the deferred `drop-task-among-subtasks` and lets subtasks become top-level on the left half. It does not touch DD-1 to DD-8 and DD-10 to DD-17, except that it changes the text around DD-8's contradiction. DD-9 is about the PR itself.
- With PR 118 a subtask may become a top-level task on a row's left half, but still not in the gap next to it, on the end zone or on a sidebar list (spec'd there). Worth a deliberate look: the gap shows no mark two pixels from a place that takes the drop.
- `keep-batch-mode-on-sidebar-drops` covers batch mode ending on sidebar drops; not repeated here.
- PR 120: calendar events are neither draggable nor targets, stated in its spec. Events inside an hour cell let the drag reach the cell; not tested.

## 4. Checked and consistent
- One mark at a time; marks cleared on leave, drop and cancel for the board targets. Subtasks refused by lists, sections, columns, end zones, bodies and sidebar lists, without a mark.
- All sections, single list and kanban columns behave the same; My day and My week behave the same.
- Batch drops on lists, rows, days, quadrants, hours and subtask targets: one undo step, batch mode kept, except the spec'd sidebar case. The timeline has no batch mode, so its ignoring `draggingGroup` is harmless.
- Contexts: line side, manual-order-only, "Unassigned". Timetable block: drag, menu, tap. Subtask and link grips: the same in drawer and dialog, with keys.
- Tasks can be dropped on lists in a sorted "My lists"; list tree entries reorder like flat ones; Today panel without dragging as specified.

## 5. Not covered
- Real-browser behavior: how marks look, auto-scroll at the edges while dragging, Escape during a native drag, the drag image, Android long-press starting a native drag on lists or memos.
- Phone layout beyond the `isCoarsePointer` checks; dragging between two open Shixu views.
- Settings' grouping rules (Obsidian's own list), resizing the sidebar.
- PR 120 in a running view; DD-11 outside drag and keyboard moves.
