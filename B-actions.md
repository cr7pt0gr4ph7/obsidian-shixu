# B. Actions across surfaces

Checkout: a checkout of `v2` (origin/v2, 009c6fd). Paths below are relative to it; `specs/` is `openspec/specs/`.
Method: reading of specs, `lat.md/decisions.md` and code. No UI run, no tests run; effects are derived from code. "No long-press" means that the code has no `longPress` handler: some touch systems (Android) send a context-menu event of their own on a long press, iOS does not; not tried on a device.

## 1. Matrix

Legend: Y = offered, - = not offered, (x) = remark. "Batch" columns act on all ticked tasks.

### 1a. Task actions

| Action | Task menu | Drawer | Row | Quick add / dialog | Command (single) | Key | Selection menu | Batch bar | Command (batch) | Drag | API |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Complete / reopen | Y | Y | circle | dialog: create as done | Y | Space | Y (2 entries) | Complete only | Y | - | Y |
| Mark failed | Y | Y | - | - | Y | - | Y | **-** | - (decided) | - | Y |
| Complete on another day | - | right-click only (decided) | - | - | - | - | - | - | - | - | - |
| Today / Tomorrow | Y | Y | - | Y | Y | - | Y | Y | Y | Y | Y (date) |
| Postpone one week | Y | "Next week" | - | "Next Monday" (other date) | Y | - | Y | **-** | Y | Y | Y (date) |
| Any date, clear date | - | Y | - | Y | - | - | - | - | - | to a day | Y |
| Start date, time, repeat | - | Y | - | Y (start: dialog only) | - | - | - | - | - | time: slots | Y |
| Deadline | - | Y | mark only | Y | - | - | - | - | - | - | **-** |
| Estimate | - | Y | - | **-** | - | - | - | - | - | - | - |
| Important / urgent | **-** | Y | - | Y | Y | Alt+arrows in Matrix | **-** | **-** | - (decided) | quadrant | Y |
| Shelve | Y (day, week) | - | - | - | Y | - | Y | Y | Y | shelf card | Y |
| Tags | - | Y | click filters | Y | - | - | - | - | - | - | Y |
| Goals | Y | Y | chip filters | dialog | - | - | **-** | add only (decided) | - | - | - |
| Blocked by / Waiting for | Y | Y | - | - | - | - | - | - | - | - | - |
| Follow up | Y | - | - | - | - | - | - | - | - | - | - |
| Answer received | Y | Y | - | - | - | - | - | - | - | - | - |
| Links | convert (subtask) | Y | - | - | - | - | - | - | - | - | - |
| Start / stop focus | Y | Y (not in the dialog) | - | - | Y | F | - | - | - | - | - |
| Move to list | Y | Y | - | dialog | Y | - | Y | Y | Y | Y | Y |
| Move up / down | Y | - | - | - | Y | Alt+arrows | - | - | Y | Y | - |
| Cut / copy / paste | Y | - | - | - | Y | Ctrl+X/C/V | cut, copy | cut, copy | cut, copy | - | - |
| Subtask to own task | Y ("Move to new task") | via its menu | - | - | - | - | - | - | - | Y | - |
| Make it a subtask of another | **-** | - | - | - | - | - | - | - | - | only way | addTask parent |
| Rename | - | Y | double-click | - | - | - | - | - | - | - | Y |
| Delete | Y | Y | - | - | Y | - | Y | Y | Y | - | Y |
| Open file | Y | Y | - | - | Y | - | - | - | - (decided) | - | - |
| Duplicate | no such action (copy and paste; decided) | | | | | | | | | | |
| Undo | - | - | - | - | Y (also header, phone menu) | Ctrl+Z | - | - | - | - | - |

The Today panel uses the task menu without move up/down and clipboard (recorded), and has no batch mode, no undo (recorded).

### 1b. Where the task menu can be opened

| Task shown in | right-click | `⋯` | long-press |
|---|---|---|---|
| Rows of all boards, Today panel | Y | Y (not phones) | Y |
| "Other matches" rows | Y | shared | shared |
| Timeline (board layout) chips, bars, events | Y | Y | Y |
| **Schedule hour slots** | **-** | **-** | **-** |
| **Goal card rows** | opens the goal menu | - | opens the goal menu |
| **My day "done" list** | - | - | - |
| Drawer subtasks | Y | **-** | **-** (link rows beside them: Y) |

### 1c. Lists, tags, contexts, goals, memos, history

| Object | Menu entries | right-click / `⋯` / long-press | Reorder without drag | Delete |
|---|---|---|---|---|
| List (sidebar, sections, kanban) | New task, Paste, Icon & color, Rename, Move up/down, Pin, Open file, Delete | Y / Y / - | Y | confirm + notice |
| List (own page, header) | none (icon opens "List appearance") | - | - | - |
| Tag | Pin / Unpin | Y / Y / - | - (sort modes) | - |
| Context | Edit, Delete | Y / Y / - | - (drag only) | confirm, **no notice** |
| Goal | Open note, New task, Edit, Rename, Reached/Dropped or Reactivate, Delete | Y / Y / Y | by end date | confirm + notice |
| Memo | none (editor toolbar) | - | - | confirm + notice |
| Day card, month day, quadrant | New task, (Reset manual order), Paste | Y / Y / - | | |
| **Timeline day heading** | New task | Y / - / - | | |
| Recurring column | New task | Y / - (decided) / - | | |
| Deleted task | Restore, **Restore to list**, Delete forever | Y / **-** / **-** | | confirm |
| Activity entry | buttons only (Revert) | - | | Clear log |

## 2. Findings

### B1. Many changes never reach the activity log
- Kind: spec-vs-code (bug). Severity: **high**. `clear`. Size: M.
- Evidence: `openspec/changes/activity-log/specs/activity-log/spec.md`, "Logging changes": "SHALL add an entry to the activity log for every change it makes to tasks and lists: … rescheduling, moving, reordering … every batch action". `lat.md/decisions.md:3537`: "Every store operation that pushes an undo step also logs its change". In `src/store.ts` these push an undo step and never call `this.log`: `edit` 3094 (every API `update`), `setStatus` 3124 (API complete, fail, reopen), `dropInTimeline` 3432 (reschedule by dragging in the timeline), `moveBlock` 3771 and `reorderDayBlock` 3807 (Alt+arrows, including moves to another list), `batchSetPriority` 3828, `pasteTasks` 3904 (cut and paste, copy and paste), blockers 4084/4099, waiting 4116-4166 (follow up, answer received), links 4179-4260, list goals 4397, `batchAddGoal` 4540, `applyTimetable` 4697 (Fit my day), `batchMoveTo` 4799, `batchMoveSubtasks` 4829, `nestTasks` 4861 and `batchRescheduleIntoDay` 4901 (drags), `batchUpdate` 4920.
- Undoing such a step isn't logged either: `undo()` (1959) logs only `if (entry.log)`.
- Effect: "Activity" silently misses many ways to change a task. The same "move to list" is logged from the menu or batch bar, but not when dragged as a batch selection or moved with the keyboard, and can't be reverted from there.
- Fix: log in each of these methods; make `pushUndo` require a log draft (or `null` with a reason) so that a new operation can't forget it. The change is still open, so the fix belongs in it.

### B2. Tasks in Schedule's hour slots have no task menu
- Kind: missing-action. Severity: **high**. `clear`. Size: S.
- Evidence: `src/view/boards/ScheduleBoard.svelte:229-241`: the event has a click, a circle and drag, but no `oncontextmenu`, `⋯` or `longPress`. The same event in the timeline has all three (`TimelineBoard.svelte:123-124`, spec `specs/planning-boards/spec.md:1316` "Task menu in the timeline"), as do Schedule's own all-day rows. `specs/mobile/spec.md:138` "Touch gestures": "long-pressing a task SHALL open its menu". "Schedule interactions" doesn't mention a menu.
- Effect: a timed task in Schedule can't be failed, postponed, cut or deleted by right-click; there is no long-press handler for phones.
- Fix: same three handlers as `TimelineBoard`; extend "Schedule interactions".

### B3. Phones can't switch "All" between list and board
- Kind: missing-action. Severity: **medium**. `clear`. Size: S.
- Evidence: `specs/list-boards/spec.md:10` "Layout switch": "the header button … SHALL switch between them", with no phone exception. On phones `.sx-nav`, which holds that button, is `display: none !important` (`styles.css:1296-1310, 1318-1330`), and `openMobileMoreMenu` adds the layout entry only for "day" and "week" (`addLayoutItem`, `src/view/header/actions.ts:304, 311`). `specs/mobile/spec.md:85` lists it only for those two as well.
- Effect: a phone shows whichever layout was last saved. With settings synced from a desktop that uses the board, the phone is stuck in it; only the command palette's "Switch between list and board layout" helps.
- Fix: call `addLayoutItem` for "all" too (it must use `boardLayout()`/`toggleBoardLayout`); add "All" to the mobile spec.

### B4. "Restore to list" is reachable only with a right mouse button
- Kind: spec-vs-code / missing-action. Severity: **medium**. `clear`. Size: S.
- Evidence: `src/view/boards/DeletedBoard.svelte:71` has only `oncontextmenu`; the visible buttons are "Restore" and "Delete forever", the menu also has "Restore to list" (`src/view/history.ts:44-56`). `specs/main-view/spec.md:935`: "Everything in the view that opens a menu on right-click (or long-press) SHALL also show a `⋯` button". The exception (every entry is a visible button) doesn't apply.
- Effect: no dependable way to restore into another list by touch, and none by keyboard, which matters most when the original list is gone.
- Fix: `⋯` button on the row plus `longPress`; name both in the open change `recently-deleted-tasks`.

### B5. Commands and paste act in "Recently deleted" and "Activity", which have no such controls
- Kind: spec-vs-code. Severity: **medium**. `clear`. Size: S.
- Evidence, all from missing history sections in a list of exceptions:
  - "Toggle batch mode" and "Toggle hide completed" are available there: `src/view/header/actions.ts:45-54` excludes memos, goals and stats but not `isHistorySection`. `specs/commands/spec.md:168`: "A command whose control the shown section does not have SHALL NOT be available". Batch mode is then on without any bar (`ShixuApp.svelte:51` hides it) and is still on when the user goes back to a board.
  - "Search tasks" focuses the history search instead of a task search: `src/commands.ts:141` switches to "All" only for memos, goals, stats.
  - Paste is accepted: `src/view/task/clipboard.ts:19` `NO_PASTE = {recurring, stats, memos}`. Ctrl+V or "Paste tasks" in "Recently deleted", "Activity" and **"Goals"** adds a task to the default list, where the user can't see it.
- The specs list the same incomplete sets (`specs/commands/spec.md:125, 168`, `specs/task-clipboard/spec.md:179` "In "Recurring", "Statistics" and "Memos" tasks SHALL NOT be pasted").
- Fix: exclude the history sections in the three places, Goals too for paste; name them in the specs, best as one term ("sections without tasks").

### B6. Alt+arrows and "Move up/down" do nothing, silently, in "Waiting for", "Goals" and the timeline
- Kind: spec-vs-code. Severity: **medium**. `clear`. Size: S.
- Evidence: `specs/task-operations/spec.md:886`: on boards without a manual order "the notice "Tasks can't be reordered on this board" SHALL be shown". `src/view/task/keyMove.ts:32` counts only recurring, month, schedule; for the others `moveSelection` finds no `ORDERED_CARD` and returns at `if (!card) return;` (line 132). `boardMoves` (83) also returns true there, so the commands are offered although `specs/commands/spec.md:375` limits them to "boards where the keys move it".
- Fix: decide by section and layout in `boardMoves` and show the notice in `moveSelection`; add "Waiting for", "Goals" and the board layout to the spec's list.

### B7. The spec of "Switch between list and board layout" contradicts the timeline
- Kind: spec-vs-spec. Severity: **medium**. `clear`. Size: S.
- Evidence: `specs/commands/spec.md:168`: ""Switch between list and board layout" outside "All"" SHALL NOT be available, and "like the layout switch of "All"". `specs/planning-boards/spec.md:1107` gives "My day" and "My week" the same switch; code (`src/commands.ts:184-191`) and the header tooltip follow the latter.
- Fix: "outside "All", "My day" and "My week"".

### B8. The API completes the focused task without ending its session
- Kind: spec-vs-code (bug). Severity: **medium**. `clear`. Size: S.
- Evidence: `specs/focus-timer/spec.md:339`: "Completing or failing the focused task SHALL stop the session and record its time together with the status change, as one undo step". `toggleTask`, `completeTasks`, `failTasks` call `this.onClose` (`src/store.ts:3194, 4583, 4617`); `setStatus` (3117-3132), which the API's `complete` and `setStatus` use (`src/api.ts:406, 498`), doesn't.
- Effect: after a script completes the task, the timer keeps running on a closed task until stopped by hand.
- Fix: the same two lines in `setStatus`, or let all four share one method (would fix the B1 gap for it too).

### B9. The API doesn't know deadlines
- Kind: missing-action. Severity: **medium**. `clear` for the deadline, `decision` for the rest. Size: S (deadline), M (rest).
- Evidence: `src/api.ts:222-225` and `ShixuTask` (14-38) have no `deadline`; `specs/plugin-api/spec.md:39, 234` don't either. `addTask("Report due friday")` stores a deadline, since the text is parsed as in quick add, but the returned task doesn't show it, and `update(ref, { deadline })` fails with "Unknown field". The change `2026-12-22-do-date-and-deadline` doesn't mention the API. The filter `unscheduled` is documented as "neither date nor start date" (README), while the plugin itself now excludes deadline-only tasks from "Unscheduled" (`decisions.md:3683`).
- Decision, also missing: goals, estimate, spent, waiting/since, blocked by, links. Options: (a) deadline only; (b) also read-only fields for the rest; (c) full read and write.
- Fix: add `deadline` to task, `addTask(fields)`, `defaults`, `update`; define `unscheduled` accordingly. Additive, so `version` stays 1.

### B10. "Failed", "Reopen" and "Postpone one week" are missing from the batch bar
- Kind: missing-action. Severity: **medium**. `decision`. Size: S.
- Evidence: bar (`src/view/header/BatchBar.svelte:60-105`): Complete, Today, Tomorrow, Shelve, Move to…, Goal, Cut, Copy, Delete. Selection menu (`src/view/task/row.ts` `batchTaskMenu`, `specs/task-rows/spec.md:717`): also Mark failed, Reopen, Postpone one week, but no Goal. The specs describe the two different lists; no decision explains the difference (`decisions.md:1896` covers only commands).
- Effect: users must discover that right-clicking a ticked row offers more. On phones that's a long-press on a row whose tap toggles the checkbox.
- Options: (a) add the three to the bar; (b) keep the bar short and add a `⋯` button that opens the selection menu (recommended: one source for the actions, room for later ones); (c) leave and record why. In (a) and (b) add "Goals" to the selection menu.

### B11. Priority can't be set from the task menu or for several tasks
- Kind: missing-action. Severity: **medium**. `decision`. Size: M.
- Evidence: important/urgent: drawer pills, commands for one task (`src/commands.ts`), dragging and Alt+arrows in "Matrix". Not in the task menu, selection menu or batch bar; `decisions.md:1896` excludes flags from batch commands only. The store already has `batchUpdate`/`batchSetPriority`, used by dragging a selection onto a quadrant (`QuadrantBoard.svelte:54`), so batch priority exists but only in "Matrix" and only with a mouse.
- Options: (a) "Priority" submenu (Important, Urgent, both, none) in both menus; (b) task menu only; (c) leave.
- The same question applies to tags and an arbitrary date ("Move to date…") for a selection: neither has a batch form anywhere except dropping on a day.

### B12. A task can become another task's subtask only by dragging
- Kind: missing-action. Severity: **medium**. `decision`. Size: M.
- Evidence: `store.nestTasks`/`moveSubtask` are called only from `src/view/task/dragDrop.ts`; "dragging tasks SHALL be disabled" on touch (`specs/mobile/spec.md:138`). The opposite, "Move to new task", is in the menu but has no command.
- Effect: impossible on phones and by keyboard.
- Options: (a) "Make subtask of…" in task and selection menu with a task picker like the one of "Blocked by…"; (b) also a command; (c) leave. PR 118 changes only the drag hints.

### B13. "Goals" and "Waiting for" have no open command
- Kind: missing-action. Severity: **medium**. `clear`. Size: S.
- Evidence: every other task section has one (`src/main.ts:295-304`, `src/commands.ts:129-131`); `specs/main-view/spec.md:11` and the id table `specs/commands/spec.md:11` omit both; so does the README. ("Recently deleted" and "Activity" have none either: not asked for by their proposals; low priority.)
- Fix: `open-goals`, `open-waiting`; add to both specs and README.

### B14. The commands spec's table is missing two registered commands
- Kind: spec-vs-spec. Severity: **low**. `clear`. Size: S.
- Evidence: the table holds "The ids of all the plugin's commands" but not `update-list-figures` and `create-list-dashboard` (`src/main.ts:317-335`; `specs/list-figures/spec.md:204, 246`). "Command availability" gives rules only for the prefixes `open`, `view-`, `task-`, `focus-` and reports. The two ids also ignore the prefix rule of `decisions.md` "Stable command ids with prefixes".
- Fix: add both rows and their condition; record that the ids stay.

### B15. "Waiting for" offers batch mode, but its cards have no "select all" checkbox
- Kind: spec-vs-code. Severity: **low**. `clear`. Size: S.
- Evidence: `specs/task-rows/spec.md:926`: "In batch mode the header of every card that shows task rows … SHALL show a checkbox". `src/view/boards/WaitingBoard.svelte:42-54` has no `SelectAll`; every other board has it. The header does offer "Batch" there.
- Fix: add `SelectAll`; name the card in the spec's list. Note that a task waiting for two people appears in two cards.

### B16. A timeline day heading offers less than the same day's card
- Kind: missing-action. Severity: **low**. `clear`. Size: S.
- Evidence: `TimelineBoard.svelte:137` calls `openSectionMenu(ev, onAdd)`, so its menu holds only "New task". The day's card in the list layout has "New task", "Reset manual order", "Paste" and a `⋯` button (`WeekBoard.svelte:72`, `DayBoard.svelte:173`). `decisions.md:2173` gives every day "Paste" so that an empty day can be pasted into without a keyboard. "Timeline columns" doesn't mention a menu.
- Fix: "Paste" and `⋯` on the heading ("Reset manual order" makes no sense there).

### B17. A subtask in the drawer has its menu only on right-click
- Kind: spec-vs-code. Severity: **medium**. `clear`. Size: S.
- Evidence: `src/view/task/TaskDetail.svelte:611` (subtask) has `oncontextmenu` only; the link row right below (621) also has `longPress`. Neither has the `⋯` that `specs/main-view/spec.md:935` asks for.
- Effect: on a phone, "Move to new task", "Convert to link", dates or "Mark failed" of a subtask aren't dependably reachable in the drawer.
- Fix: `longPress` on the subtask row, `⋯` on hover or focus on both kinds. Coordinate with the deferred change `links-as-list-items`.

### B18. Deleting a subtask with `×` in the drawer shows no notice
- Kind: spec-vs-code. Severity: **low**. `clear`. Size: S.
- Evidence: `specs/task-operations/spec.md:681`: "Deleting a task SHALL remove it with its subtasks and note … and show a "Deleted" notice". `TaskDetail.svelte:615` calls `ctx.store.remove(c.id)` directly; the button also has no tooltip or label, unlike the link row's `×` (631). The drawer's own "Delete" (554) is a third copy, which skips `forgetTasks` of the shared `deleteTask` (`src/view/task/actions.ts:69`).
- Effect: a mis-click removes a subtask with its note without a trace; the user doesn't learn that undo would help.
- Fix: use `deleteTask` in all three places; add the tooltip "Delete subtask".

### B19. The details dialog has no focus controls
- Kind: spec-vs-code. Severity: **medium**. `clear`. Size: S.
- Evidence: `specs/task-detail/spec.md:581` "Details dialog": "the same fields, sections, footer buttons, keys and saving rules as the detail drawer". `src/view/modals/taskDetail.ts:18` calls `super(app, contentEl, store)` without the focus timer, so `ctx.focus` is null; the Today panel that opens it has the timer (`src/view/panel/context.svelte.ts:29`) but doesn't pass it on (49).
- Effect: from the Today panel, "Start focus" is in the row's menu but missing in the details, and a running session isn't shown there.
- Note: the spec's range "("List selector" to "Completing on another day")" may be read as leaving out the later requirement "Focus controls in the drawer" (671); fix the wording too.
- Fix: pass the timer to `TaskDetailModal` and follow it as the panel does.

### B20. Task rows on goal cards don't behave like rows
- Kind: spec-vs-code. Severity: **medium**. `clear`. Size: S to M.
- Evidence: `specs/goals/spec.md:473`: "A row SHALL behave like on the boards". In `GoalCard.svelte` right-click or long-press on a task row bubbles to the card and opens the **goal's** menu (91-95), which has "Delete goal"; there's no `⋯`; the circle calls `store.toggle` directly (48) instead of `toggleFromCircle`, so it has no completion animation.
- Fix: open the task menu on these rows and stop propagation; use `toggleFromCircle`.

### B21. The menu of a list can't be opened on the list's own page
- Kind: missing-action. Severity: **low**. `decision`. Size: S.
- Evidence: `specs/main-view/spec.md` "Header" gives a single list's title only the icon, which opens "List appearance"; "List menu" (`specs/task-lists/spec.md:306`) names sidebar entries and section or column headers. Rename, open file, delete need the sidebar, on phones the drawer.
- Options: (a) right-click and `⋯` on the header title; on phones the entries in the overflow menu; (b) leave.

### B22. Task menu spec leaves out "Goals"; mobile spec leaves out three entries
- Kind: spec-vs-spec. Severity: **low**. `clear`. Size: S.
- Evidence: `specs/task-rows/spec.md:275` "Task menu" and its scenario "Menu items of an open task" list every entry but "Goals", which only "Goals in the task menu" (986) adds. `specs/mobile/spec.md:85` omits "Paste" (required by `specs/task-clipboard/spec.md` "Clipboard controls"), the focus entries (185) and "Show/Hide deadline-only tasks", which only the code has (`openMobileMoreMenu` in `src/view/header/actions.ts`).
- Fix: complete the lists with references.

### B23. The same action has different names and icons
- Kind: naming. Severity: **low**. `clear` unless noted. Size: S (locale files, specs, tests).

| Action | Names now | Suggestion |
|---|---|---|
| +7 days | "Postpone one week" (menus, command), "Next week" (drawer, Follow up; the phone menu's "Next week" moves the view) | `decision`: "In one week" for the date buttons, or leave |
| next Monday | "Next Monday" in the dialog only, where the drawer has "Next week" (+7) | `decision`: same presets in both |
| remove the date | "Clear" (drawer), "No date" (dialog) | "No date" |
| shelve | "Move to shelf / Move out of shelf" (menus), "Shelve / Unshelve" (bar, command) | menus' wording, the bar may stay short |
| batch mode | "Batch" / "Exit batch" (header), "Batch edit" / "Exit batch mode" (phone) | "Batch edit" as in the phone menu, or "Batch" in both |
| fail | "Mark failed" (menus, command), "Failed" (drawer button, next to "Complete") | fine as a button label |
| split off a subtask | "Move to new task" (menu); PR 118's drag hint: "Insert as top-level task" | settle with PR 118 |
| daily report | "Daily report copied" (phone) vs "Daily report copied to clipboard" | the longer one |
| reopen icon | `check` (task menu, same as Mark complete) vs `rotate-ccw` (selection menu) | `rotate-ccw` |
| edit icon | `edit-3` (task, goal) vs `pencil` (context, where lists use `pencil` for Rename) | one icon for Edit, another for Rename |
| lists toggle icon | `folder` in the header (`Header.svelte:398`), `list` on phones (`actions.ts:363`) | spec says `list` (`specs/main-view/spec.md` "Header search and toggles"): **header deviates from the spec** |
| hide completed icon | `eye` on phones, checkbox icons in the header | checkbox icons |

### B24. Notices after the same action differ
- Kind: visual/naming. Severity: **low**. `clear`. Size: S.
- Evidence: moving to a list shows "Moved to …" from the drawer (`TaskDetail.svelte:486`) and in batch, but nothing from the task menu or the command (`src/view/task/actions.ts:61`), where the row often disappears from view. Deleting a context gives no notice (`src/view/rail/menus.ts:131-135`); deleting lists, goals and memos does.
- Fix: put the notice into the shared `moveToList`; add one for contexts.

### B25. Contexts can be ordered only by dragging
- Kind: missing-action. Severity: **low**. `decision`. Size: S.
- Evidence: list menu has "Move up/left", "Move down/right" (`src/view/rail/menus.ts:25-26`); the context menu has only Edit and Delete (122-125, `specs/contexts/spec.md:356`), and dragging doesn't work by touch or keyboard.
- Options: (a) add the two entries; (b) leave. Also: neither context nor tag menu offers "New task", which lists, goals and days do.

### B26. README's key table and command list are out of date
- Kind: docs. Severity: **low**. `clear`. Size: S.
- Evidence: `README.md:169-190` omits Space, Shift+N, Alt+arrows, Ctrl/Cmd+X/C/V and `F`, and the commands "Move selected task up/down", "Cut/Copy/Paste", the focus commands and "Open Today panel"; it says "(or, in batch mode, on all ticked tasks where it makes sense)" without naming which.
- Fix: complete it.

### B27. Small ones
- Kind: missing-action. Severity: **low**. `decision`. Size: S each.
- Batch bar: only Cut and Copy are disabled at "0 selected"; the others stay enabled and do nothing (`BatchBar.svelte:60-103`). Suggest disabling all (`clear`).
- "Estimate" exists only in the drawer, not in the "New task" dialog, although "Fit my day" depends on it.
- The drawer has no shelve button although menu, bar, command and API have one.
- "Follow up" is only in the task menu; the drawer's "Waiting for" row has "Answer received" but not "Follow up".
- Quick dates are hidden for completed tasks in the drawer (specified), yet the task menu offers "Move to today", "Move to tomorrow" and "Postpone one week" for them.
- Memo categories can't be renamed or deleted in the view.

## 3. Checked, not findings
- "Completed yesterday / Completed on…" only on right-click: recorded with its reason (`decisions.md:1314`). Still, there's no long-press handler of its own, so touch depends on the system's context-menu event. The general rule in `specs/main-view/spec.md:935` should name this exception.
- Batch commands without "Mark failed", flags and "Open in file": recorded (`decisions.md:1896`). Batch bar only adds goals: recorded (2418).
- Recurring columns without `⋯`: recorded. Matrix keys, cut/copy ending batch mode: recorded.
- Covered by open proposals: scope of the batch selection (`batch-selection-scope-control`), add row on more boards (`inline-add-row-more-boards`), links in the subtask list (`links-as-list-items`), undo after restart (`persistent-undo`), dropping between subtasks (`drop-task-among-subtasks`).

## 4. Consistent
- Task menu and selection menu match "Task menu" and "Task menu of a batch selection" in entries and order (apart from B22).
- List, goal and context menus and the "Paste" entries match their specs; the list menu is the same in sidebar, sections and columns.
- Confirmation: tasks are deleted without one everywhere and can be undone; lists, goals, memos, contexts and "Delete forever" ask everywhere.
- Every batch action is one undo step, ends batch mode and reports the count.
- Command ids match the spec table apart from B14; none has a default hotkey. en and zh locales have the same keys.

## 5. Not covered
- Nothing was run: no UI check, no screenshots, no tests.
- Settings tab, statistics board and status bar actions; import; usage hints per action.
- Quick-add syntax in depth (zh, de forms). zh wording beyond key equality.
- Drop targets and hints (only where they are the sole path to an action).
- PR 118 and PR 120 code.
