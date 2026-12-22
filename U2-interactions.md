# U2: interactions on desktop

Tested in Obsidian 1.15.1 (window 1400x900, instance 2) at `origin/v2`, with real mouse drags.
Screenshots: `shots/<name>.png`.
No page or console errors were seen, except ones caused by test data I injected and removed again.

## High

### U2-01 Search suggestions are hidden behind the board (bug, high, clear, S)
- Evidence: `2-x-search`, `u2m-y` (six boards). Clicking the empty search box opens the operator list (`tag:`, `list:` ...), but only the strip above the first card shows. Hit test: 30 of 31 sample points covered on My day, My week, My month, All, Matrix, Schedule, Unscheduled, Recurring and Waiting for.
- Cause: `src/styles/_toolbar.scss:36` `backdrop-filter` makes `.sx-header` a stacking context with no z-index, so `z-index: 31` of `.sx-search-ops` (`_controls.scss:695`) does not count against the later `.sx-body` (`position: relative`).
- Effect: the search syntax cannot be read or clicked with the mouse.
- Fix: `position: relative; z-index` on `.sx-header`. Tried live with z-index 20: list is fully visible (`2-z-fixed`). Check it against the drawer, backdrop and filter bar (z-index 26 at `_toolbar.scss:126`), and on phones. Applies in the same way to anything else hanging below the header (`.sx-search-below`).

### U2-02 A list dragged down lands after the marked place (bug, spec-vs-code, high, clear, S)
- Evidence: `2-e-listnext`: line above Home, result Someday, Home, Empty list. `2-e-listend`: line above the last entry, list lands last. Below the last list there is no mark (`2-e-listbelow`).
- Code: `src/view/rail/RailListItem.svelte:53-58` always marks "before"; `src/store.ts:2321-2329` takes `toIdx` before removing the list, so moving down inserts after the target.
- Spec: task-rows "Drop indicators": a line "where it would be inserted between rows or sidebar lists". Contexts are right (`2-r-ctx`, `RailContextItem.svelte`, dropSide).
- Fix: use the before/after side as contexts do.

### U2-03 Escape on an open context menu also acts on the view (bug, high, clear, S)
- Evidence: with a menu open, Escape closes the menu and also closes the drawer, or ends batch mode and loses the selection, or clears the search. Repeated for all three.
- Code: `src/view/view.ts:122-131`, `src/view/keyboard.ts:31-58`; Obsidian does not stop the key. main-view "Escape key" does not mention menus.
- Fix: ignore Escape while a `.menu` is open; add it to the spec's order. Dialogs are handled correctly.

## Medium

### U2-04 Dragging in "My favorites" reorders "My lists" (bug, medium, decision, S/M)
- Evidence: `2-e-fav`, `2-e-list2fav`: a line shows in favorites; after the drop favorites are unchanged and "My lists" has a new order. `RailListItem` is `reorderable` by default, also for favorites.
- Spec sidebar "My favorites": "each in pin order and behaving like the entries in "My lists"". Favorite tags cannot be dragged. From code only (not tried): favorites stay draggable when "My lists" is sorted by name or count.
- Options: (a) drag changes the pin order, lists and tags; (b) no dragging in favorites (tasks can still be dropped).

### U2-05 The same drop does different things in Schedule and in the timeline (spec-vs-spec, medium, decision, M)
- Schedule, own hour: 09:30 becomes 09:00 (`2-i-ownslot`); timeline "SHALL keep its minutes" (planning-boards "Timeline drops").
- Schedule, multi-day 12/21-12/25 dropped on today 10:00: due date becomes 12/22, the range is cut (`2-i-multi`); timeline "SHALL keep its length" (planning-boards:1374).
- Schedule uses plain `store.update` (`ScheduleBoard.svelte` ~105), so the postponed count is not treated like a reschedule. Notice "Scheduled for 14:00" vs "Rescheduled to {date}, {time}".
- Decision "Timeline drops move a multi-day task as a whole" (`lat.md/decisions.md:3390`) covers day cards vs timeline, not Schedule.
- Recommended: Schedule follows the timeline rules.

### U2-06 Schedule: "All day / no time" is no drop target (missing-hint, medium, decision, S)
- `2-i-allday`, `2-i-alldayrow`: no mark, no action. The timeline's "All day" strip removes the time. Recommended: do the same.

### U2-07 Schedule events have no context menu and no `⋯` (missing-action, medium, clear, S)
- Right click opens nothing (`2-i-evmenu`), code `ScheduleBoard.svelte:221-245`. Timeline events and all task rows have the menu; main-view "Menu buttons for context menus". PR 120 changes this file for calendar events but does not add it.

### U2-08 Batch bar and batch menu offer different actions (missing-action, medium, decision, S/M)
- `2-j-bar`, `2-j-menu`. Menu lacks "Goals" (bar and single-task menu have it). Bar lacks "Mark failed", "Reopen", "Postpone one week". task-rows:717-728 lists the menu without goals, task-operations "Batch goal action" only the bar.
- Names differ: Complete / Mark complete; Shelve / Move to shelf; Move to… / Move to list; Goal / Goals.
- The task menu requirement (task-rows:275-288) also does not list "Goals", which the menu shows.
- Recommended: menu has everything; bar a documented subset; same words.

### U2-09 Dark theme: "Delete" in the drawer is not red (visual, medium, clear, S)
- `2-n-subdrawer`: rgb(203,213,225) on rgb(39,42,51), like the other buttons; in light it is red.
- Cause: `src/styles/_detail.scss:524-526` (`.theme-dark & { ... !important }` on `.sx-detail button.sx-btn`) beats `.sx-detail button.sx-btn-danger` at :555, which has no dark rule.

### U2-10 Unscheduled: list cards take drops only on rows (missing-hint, medium, decision, S)
- Rows show a line (`2-r-uns`), the space below the last row too (`2-s-unsend`), but the card header does not (`2-s-unshead`), nor the empty place between rows and card. In "All" the same cards accept both. `UndatedBoard.svelte` has no list drop target; unscheduled-board says nothing on drops.
- Recommended: same as "All".

### U2-11 The shelf takes no drops (missing-hint, medium, decision, S)
- "Shelved tasks" shows no mark in list or timeline layout (`2-m-toshelf`, `2-m-shelfrow`), though tasks can be dragged out of it. Dropping on a day "SHALL take it off the shelf" (planning-boards:1398); the reverse is only in the menu, drawer and batch bar.
- Recommended: dropping on the card shelves the task.

### U2-12 Notices after the same change differ (naming, medium, decision, S/M)
- Drag to a day: "Rescheduled to ..."; menu "Move to today/tomorrow" and "Mark complete": none. Drop on a sidebar list: 'Moved to ...'; drop on a list section or kanban column: none.
- "Deleted" names no task and has no Undo button (task-operations:684 asks for exactly this).
- Alt+Up/Down switching to manual sort shows a notice (`keyMove.ts:57-64`, `decisions.md` ~1964 "The switch shows a notice"); a drag that switches does not (`dragDrop.ts` ensureManualSort).
- Recommended: one rule, e.g. a notice only when the result is not visible in the view, plus always for the sort switch.

### U2-13 No commands for some sections (missing-action, medium, clear, S)
- Goals, Waiting for, Recently deleted and Activity have no "open" command; the other sections have. Probably also reported by the actions reviewer.

## Low

### Drag and drop
- **U2-14** A drop on the task's own place is announced as a change (bug, clear, S): own sidebar list is highlighted and says 'Moved to "Work/Tickets"' (`2-e-ownlist`; the task goes to the end), own calendar day "Rescheduled to Today" (`2-g-cell22`), own quadrant 'Moved to ...'. Own day card and own section say nothing.
- **U2-15** Schedule event over itself shows no mark, although `is-drop-before` is set; the CSS exists only for `.sx-task` (visual, clear, S; `2-i-own`).
- **U2-16** Spec scenarios contradict the rule (spec-vs-spec, clear, S): task-rows:439-447 want tomorrow's card highlighted "over an empty part" and today's card outlined when dragging "over today's card". The requirement and the UI highlight the card only from its header (`2-ds-bodytoday`, `2-ds-headtoday`, `2-x-dkcard`). Write "header". PR 118 edits the same spec part: coordinate.
- **U2-17** Kanban: over the "Add task" row and below, the whole column is highlighted (`2-f-k-below`); in list cards the same place shows a line at the end (visual, decision, S).
- **U2-18** Kanban column drag highlights the whole target column and does not show the side (missing-hint, clear, S; `2-g-col`).
- **U2-19** Dragged sidebar lists and contexts are not dimmed; tasks and columns are (visual, clear, S).
- **U2-20** The line of a dragged row over itself is drawn at the row's 40% opacity (`2-dr-own`); above the first row of a card the line is thinner (`2-dr-row-left`) (visual, clear, S).
- **U2-21** Sidebar tags, contexts, goals and boards, and the Waiting for board, accept no tasks: no mark, no action (`2-dr-rail-tag`, `2-p-task2ctx`, `2-p-task2goals`, `2-p-wait`). Specs name only lists, so this is an idea, not a fault (missing-action, decision, M).
- **U2-22** A column header dragged over a sidebar list, or a list over a column, leaves its mark after Escape (`2-g-col2rail`, `2-g-rail2col`, `2-h-stale`). Unsure: may come from the simulated drag. `blockDropZone` has no dragleave handler; clearing on dragend would be safe (bug, clear, S).

### Menus and actions
- **U2-23** Memos have no context menu (`2-menu-memo`) (missing-action, decision, S).
- **U2-24** Timeline day headers offer only "New task" and no `⋯`; day cards add "Paste" and "Reset manual order"; month days and quadrants have "Paste" (missing-action, clear, S).
- **U2-25** "Edit goal" cannot rename (separate "Rename goal"), the context editor can; contexts cannot be pinned while lists and tags can (naming/missing-action, decision, S).

### Batch bar
- **U2-26** With 0 selected only Cut and Copy are disabled; Complete, Today, Tomorrow, Move to, Goal and Delete look active and do nothing (`2-j-bar0`) (visual, clear, S).
- **U2-27** The select-all checkbox uses Obsidian's purple accent next to the plugin's blue (`2-j-bar`, `.sx-batch-all`) (visual, clear, S).

### Drawer and dialogs
- **U2-28** Placeholders cut off: "Add a block", "Add a perso" in 80px fields (`2-d2`) (visual, clear, S).
- **U2-29** Two "Time" headings in the drawer: clock time, and Estimate/Spent (`2-d2`, `2-v-donedrawer`). Rename the second, e.g. "Effort" (naming, decision, S).
- **U2-30** New task title field has no placeholder, label or visible focus ring (`2-m-quick`); the search box has no placeholder either (visual, clear, S).
- **U2-31** Date presets differ: New task has Today, Tomorrow, In 2 days, Next Monday, No date; drawer has Today, Tomorrow, Weekend, Next week, Next month, Clear. Both are specified (new-task-dialog:40, task-detail:318). Also "Date & duration" vs "Date & repeat", "Time (optional)" vs "Time" (spec-vs-spec, decision, S).
- **U2-32** Confirm buttons: "OK" (rename), "Apply" (List appearance), "Save" (context, goal), "Create" (new goal) (naming, decision, S).
- **U2-33** Goal dialog: "Period" and "Target" stick to the field above (`2-m-goalnew`). List appearance: swatches are indented against the icon grid, the default tags field is lower than the others (`2-m-appear`) (visual, clear, S).
- **U2-34** Tab leaves the drawer for the covered board behind the backdrop (bug, decision, S).
- **U2-35** The Delete confirmation focuses the red button, so Enter deletes (`2-m-del`) (decision, S).
- **U2-36** The focus chip touches the header line, gap 0px (`2-p-focus`) (visual, clear, S).

### Rows and boards
- **U2-37** The hover `⋯` covers the end of the row's date: "Today 14:0", "day 2/" (`2-start`) (visual, clear, S).
- **U2-38** Waiting for: the card info at the right starts with a stray "·" ("· 1 task · oldest 7 days"), as it is not next to the name (`2-waiting`, `WaitingBoard.svelte:29-32`) (visual, clear, S).

### Settings (light theme)
- **U2-39** "Rest days" wraps between a weekday and its toggle: "We" ends row 1, its toggle starts row 2 (`2-t-set4`). `src/styles/_settings.scss:136`: labels and toggles are separate flex items. Group each pair (visual, clear, S).
- **U2-40** "List figures in all lists": three buttons squeeze the text into a column of about 100px, 11 lines (`2-t-set7`) (visual, clear, S).
- **U2-41** "Task groups": the `+` stands alone in a row without a title, between two cards (`2-t-set5`) (visual, decision, S).
- **U2-42** The menu item is "Icon & color", the dialog it opens is "List appearance"; it also sets default date, tags and goals, which the menu item does not suggest (`en.json:110`, `:358`; task-lists:273) (naming, decision, S).

## Checked and consistent
- One mark at a time for task drags over rows (left line, right outline), subtasks (before, after, into), day card headers, list sections, end zone, kanban rows, header and empty column, all quadrants, month cells and cards, Schedule hours, timeline cell from the shelf, sidebar lists, memo categories. Marks go away after drop and cancel. Same in dark for row, outline, card, quadrant, hour and month cell (`2-x-dk*`, `2-v-dk*`).
- Subtasks are refused outside rows; undo of drops; batch drag dims all selected rows; "Turn subtasks into top-level tasks?" dialog; Escape in dialogs and suggestion lists.
- Context reorder; menus of lists, goals, contexts, days and quadrants (other than above); completed-task drawer and menu; blocked-by and waiting-for dialogs; Fit my day menu and preview; focus start from menu.

## Not covered
- Settings tab in the dark theme, its subpages ("Field names", a task group rule) and changing the values; Chinese texts.
- Dropping a Fit my day preview block on another hour; dragging a timeline event to another cell or to "All day".
- Favorites drag while "My lists" is sorted (code only); drags inside My week; dropping a multi-day task on a month cell.
- Focus countdown running to its end, breaks, and stopping from the drawer.
- Recurring board drags; suggestions while typing an operator value in search; screen reader and full keyboard walk-through.
- Phone and touch.

Open proposals taken into account: PR 118 (row hints and left/right split: U2-16 touches the same spec), PR 120 (ScheduleBoard, TimelineBoard: U2-05 to U2-07 touch the same files); no deferred change covers the findings above, as far as I checked by name.
