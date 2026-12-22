# U1: all boards on desktop (1400 / 1000 px, light and dark)

Tested in real Obsidian 1.15.1 with the seed vault, then with a 45+30 task list with long names and nested tags, then with an empty vault.
Screenshot folder: `shots/` (names below are relative to it; `1-m*.png` are montages of several boards).
Code paths are relative to the checkout of the repository. No page errors or console errors occurred while clicking around.

## High

### U1-01 Task title squeezed to one letter per line when a row has much meta — bug, high, clear
- Evidence: `1-squeeze-real.png`, `1-mM1.png` (Matrix, "Task 32"), `1-mM2.png` (My day and My month, "Task 24"). Realistic task `Prepare the launch announcement #marketing/social-media #project/launch 📅 today ⏰ 16:00 🔁 every 2 weeks 🎯[[Ship v2]] [waiting::[[Alice]], Bob]` in the list `Marketing campaign 2027`: row 774 px wide and **501 px high**. With still longer names the measured title width is **0 px**, and the meta overflows the row's right edge by up to 48 px, so the date is cut off (My month).
- Cause: `src/styles/_tasks.scss:166-176` puts the meta below the title only for rows up to 480 px; above that the meta never shrinks or wraps. `lat.md/decisions.md` "Two-row task rows by row width" was made to prevent exactly this, but only looks at the row width, not at the meta width.
- Effect: title unreadable on My day / week / month (list name shown), Matrix (rows of about 500 px) and any list with nested tags.
- Fix (S): keep the row-width rule, and give the title a minimum (`.sx-task-text { min-width: 40% }`) with `flex-wrap: wrap` on the line, or cap the meta (`max-width: 60%`) and ellipsize long tag / list chips. Rejected option in the decision ("let the meta wrap on the title's line") needs a short amendment.

### U1-02 Row meta (date, tags, list, repeat, progress) nearly invisible — visual, high, decision
- Evidence: `1-L14-day.png`, `1-mD1.png`. Measured contrast (text over real background): date / tag / list **1.42:1** in light, **1.66:1** in dark, at 10.5 px; repeat 1.49, `0/2` 1.54, goal chip 1.58, count badge 1.87, empty-state text 1.76-1.85, "Add task" 1.95, filter pills 2.33, day progress `1/5 (20%)` 2.11, completed titles in My month 1.39, "Completed 2026-…" 1.29. WCAG AA asks 4.5 (3 for large text).
- The code says it is on purpose (`_tasks.scss:461`: "de-emphasized to the extreme"; `:1074-1075` `#b4bcc8` with opacity .78; dark `:472-473` `#5b6375` with .80), but neither a spec nor `lat.md/decisions.md` records it. "Waiting" and multi-day badges in the same row are 3.5-4.3:1, so equal kinds of information differ widely.
- The due date is the main information of a planner row, so it should not be the faintest text.
- Options: (a) one token for resting meta at about 4.5:1 (`#6b7280` / `#8b93a5`, as card headings already use), no opacity; (b) only date and overdue readable, tags / list fainter at 3:1; (c) keep and record as a decision. Recommended: (a). Size S.

### U1-03 No visible keyboard focus on most buttons — bug (accessibility), high, clear
- Evidence: pixel comparison before/after focusing (with `:focus-visible` = true). IDENTICAL pictures for: header buttons (`.sx-btn`), header `+`, tags / lists / completed toggles, filter pills, card `+` (`.sx-sec-add-btn`), day-span buttons, "Copy weekly report", goal name and goal figures. Visible focus only on: goal `+` / `⋯` (Obsidian's ring), Add task line, statistics rows, timeline items.
- Cause: `box-shadow: none` in `_controls.scss:23,39,80,154` removes Obsidian's focus ring (a box-shadow) and only some components (`_controls.scss:535,567,615,645`, `_history.scss:97`, `_stats.scss:288`) add an outline back.
- Fix (S): one rule `.sx-root :is(button, [role=button], [role=link], [tabindex="0"]):focus-visible { outline: 2px solid var(--sx-primary); outline-offset: 1px }`; check task rows, which use their own selected style.

### U1-04 Right-clicking a task on a goal card opens the goal's menu — bug / missing-action, high, clear
- Evidence: right-click on a task row in "Goals" gives "Open note | New task | Edit goal | Rename goal | Mark reached | Mark dropped | **Delete goal**". Rows show no `⋯` on hover (`1-H-goal.png`), no tags, no subtask count, no priority tint.
- Cause: `src/view/goals/GoalCard.svelte:93` (`oncontextmenu` on the whole card) and `:149-160` (hand-made row instead of `TaskRow`, without its own handler). Spec `goals` "Next tasks of a goal": "A row SHALL behave like on the boards"; `main-view` "Menu buttons for context menus" lists task rows as having a `⋯`.
- Effect: the user expects the task menu and is offered "Delete goal".
- Fix (M): open the task menu on right-click / long-press and add the `⋯` button; or reuse `TaskRow`. Meta order also differs: date then list here, list then date everywhere else.

### U1-05 Statistics "Completed by" text runs out of its card — bug, high, clear
- Evidence: `1-ST1-moonstone.png` (1400), `1-ST10.png` (1000). "44 open · 30 done in this period · …" is cut off by the neighbouring card; the rest of the text is never readable, at either width. At 1000 px the bars shrink to about 2 px.
- Cause: `src/styles/_tasks.scss:825-827` fixes `.sx-list-stat-meta` to 155 px, too narrow for the current text.
- Fix (S): put the counts on their own line below name and bar as on phones (`_stats.scss:579-595`), or shorten the text and size the column to its content.

### U1-06 Statistics "Completed tasks" rows are centered — bug, medium, clear
- Evidence: `1-mST.png`: every task starts at another x position, while the day headings are left-aligned.
- Cause: `src/styles/_stats.scss:565` `button.sx-done-log-row` is `display:flex` without `justify-content`; Obsidian's `button { justify-content: center }` applies (measured `center`), so the `text-align: left` at `:286` has no effect.
- Fix (S): `justify-content: flex-start`.

### U1-07 Statistics chart: equal values get bars of different height and base line — bug, medium, clear
- Evidence: `1-ST10.png`; measured for value 2: day 5 is 65 px high ending at y=829, days 2-4 and 6-9 are 74 px ending at y=841. Zero stubs of days 1, 5, 10, … also float above the others (`1-L14-stats.png`).
- Cause: `.sx-bar-lbl` (`_stats.scss:232`) has no height; a column with an empty label gives its track 12 px more. `.sx-bar-val` next to it has a fixed `height: 14px`.
- Fix (S): `height: 12px; line-height: 12px` on `.sx-bar-lbl`.

## Medium

### U1-08 "All" and "Goals" are blank when nothing matches — visual, medium, clear
- Evidence: `1-E14-all.png`, `1-E14-goals.png`: search `zzzz` leaves an empty gray area. Every other board shows an empty state. Lists without matches must be hidden (`list-boards` "List layout"), but nothing says the board may be empty. Also after a quick filter or tag without matches.
- `ListBoard.svelte` renders `Empty` only for Favorites; `GoalBoard.svelte` only when there is no goal at all.
- Fix (S): `Empty` with "No matches", see U1-09.

### U1-09 Empty states name the wrong reason while searching or filtering — naming, medium, clear
- Evidence: `1-mE1.png`, `1-mE2.png`. With the search `zzzz`: Unscheduled "No unscheduled tasks", Waiting for "Nobody to wait for. Choose …" (although two people have tasks), Memos "No memos", Matrix / Recurring "No tasks", My month badge "Free" and "No tasks on this day". Only "Recently deleted" and "Activity" say "No matches" (key `history.noMatches`).
- Fix (S-M): use "No matches" on every board while a search or filter is active. My month's "Free" badge for days that only have filtered-out tasks is the most misleading.

### U1-10 The sort button does nothing on "Waiting for" — spec-vs-spec, medium, clear
- Evidence: clicked through "Priority first", "Date first", "Manual"; the order stayed the same. `waiting-for` "Waiting for board" fixes the order (longest waiting first; `src/view/task/waiting.ts:73`), while `main-view` "Header" shows the sort button everywhere but in "Schedule" and `Header.svelte` follows it. The click still changes the order of all other boards silently (shared setting).
- Fix (S): hide the button on "Waiting for" and adapt both texts of the header spec.

### U1-11 "Waiting for" cards have no "select all" checkbox — spec-vs-code / missing-action, medium, clear
- Evidence: `1-B14-waiting.png` against `1-B14-unscheduled.png`. `task-rows` "Select all tasks of a card": "the header of **every card that shows task rows** … SHALL show a checkbox"; `WaitingBoard.svelte` is the only such board without `SelectAll` / `BatchChip`.
- Fix (S): add both; add the person card to the spec's enumeration.

### U1-12 "Waiting for" card heading differs from all others and shows a stray dot — visual, medium, clear
- Evidence: `1-L14-waiting.png`: "· 1 task · oldest 7 days" on the right starts with a separator. The spec wants "Alice · 3 tasks · oldest 9 days" following the name. `_tasks.scss:1282` even says "Follows the name without the heading's gap; the text starts with ' · '", but `.sx-col-name` grows and pushes it to the right.
- Also: heading 40 px high (46-48 elsewhere), no count badge. 
- Fix (S): `flex: none` on the name in this head (then the text follows the name), or keep it on the right without the first dot. Prefer the first (spec).

### U1-13 Paste missing on the timeline's day headings — missing-action, medium, clear
- Evidence: right-click menus: day card in the list layout "New task | Reset manual order | Paste (Ctrl+V)", My month day "New task | Paste (Ctrl+V)", timeline heading of the same day only "New task". Task menus in the timeline do offer Paste. `TimelineBoard.svelte:137` calls `openSectionMenu(ev, onAdd)` without `onPaste`; `DayBoard.svelte:164` and `WeekBoard.svelte:69` pass it.
- Not listed in `planning-boards` "Timeline columns" either ("a `+` button for a new task"), and no decision explains it.
- Fix (S-M): pass the paste handler, then add the `⋯` button too (`main-view` "Menu buttons": headers whose menu holds Paste show it). Space at 120 px columns is tight, see U1-14.

### U1-14 Timeline headings lose today's date in narrow columns — visual, medium, clear
- Evidence: `1-LB1000-week.png`: "Tue · Dec …" (today) at 1000 px, `1-LB1000-week-many.png` also "Thu · Dec…" once the count has two digits. At 1400 px "Mon · Dec / 21" breaks inside the date while "Fri · Dec 25" stays on one line (`1-LB1400-week.png`).
- Cause: `_timeline.scss:103-115` clamps the heading to 2 lines of about 45 px beside count and `+`; the comment says "so that weekday and date fit".
- Fix (S): break only at the separator (weekday on line 1, no-break date on line 2) and leave out " (today)" in the timeline, where the column is marked anyway.

### U1-15 The current-time line is drawn differently in Schedule and the timeline — visual, medium, decision
- Evidence: `1-nowline.png` (Schedule: hidden behind tasks, only a stub at the left stays visible) and `1-H-tl.png` (My day timeline: drawn across the titles, "Task 29" looks struck through).
- Cause: Schedule line z-index 2 under events with z-index 3 (`_schedule.scss:120,143`); timeline line z-index 4 (`_timeline.scss:232`). Specs only say "a line at the current minute".
- Options: (a) both above events but semi-transparent; (b) both behind, with the dot on top; (c) both on top, starting right of the circle. Recommended (b) or (a). Size S.
- Not pursued: in the first screenshots at 1400 px the Schedule line looked dark gray instead of red (`1-L14-schedule.png`), although its computed color is `rgb(239,68,68)`; probably rendering of the 1.5 px height at a fractional position. A height of 2 px would avoid it.

### U1-16 Today is not highlighted in My month in the dark theme — bug, medium, clear
- Evidence: `1-mD3.png`; measured today's heading, dark: My day / My week `rgb(96,165,250)` weight 600, My month `rgb(139,147,165)` weight 500 (same as any other day). Light: My day / week `#2563eb` 600, My month `#0071e3` 500.
- Cause: `_day-week.scss:186` (`.sx-month-day-card.is-today …`) loses against `.theme-dark & { color: #8b93a5 }` at `:190-196`; the rules at `:199,204` name only `.sx-day-card`.
- Fix (S): add `.sx-month-day-card` to the two rules at `:199` and `:204`, drop `:186`.

### U1-17 The row's `⋯` hides the end of the date on hover — visual, medium, decision
- Evidence: `1-L14-all.png` "Today 14⋯", `1-L14-day.png` "12/21~12/25 · day 2⋯", `1-mH.png` "To⋯". The last item, always the date or time, is covered while the row is hovered, which is also the only moment the meta is readable (U1-02).
- `lat.md/decisions.md` "Menu button for every context menu" deliberately chose an overlay so that nothing moves; covering the date is not discussed there.
- Options: (a) keep; (b) shift the meta left by 30 px while hovered (`padding-right`), so only the meta moves; (c) reserve the 30 px always on desktop. Recommended (b) for the one-line layout (in two-row rows nothing is covered). Size S. Same in Schedule's all-day rows.

### U1-18 `⋯` of list sections and kanban columns is not a button — missing-hint / accessibility, medium, clear
- Evidence: `ListBoard.svelte:93`, `UndatedBoard.svelte:71`, `KanbanBoard.svelte:88`: `<span class="sx-col-more" onclick>` without tooltip, label or tab stop. Day cards, months and quadrants use `SectionAdd` with a real `<button>` and the tooltip "More options". `main-view` "Menu buttons": the menu must be "reached without a right mouse button".
- Fix (S): use `SectionAdd`'s `onMore` in the three boards.

### U1-19 Batch bar: actions look enabled with nothing selected — visual, medium, clear
- Evidence: `1-B14-waiting.png` ("0 selected"): Cut and Copy are disabled, but Complete (primary blue), Today, Tomorrow, Move to, Goal and Delete look active. `BatchBar.svelte` sets `disabled={!selection.length}` only on Cut and Copy.
- Fix (S): the same `disabled` on all.

### U1-20 Selects grow to the longest list or tag name — visual, medium, clear
- Evidence: `1-M14-matrix.png`: "All lists" becomes 388 px and "All tags" 265 px wide because one list has a long name, which pushes the matrix filters onto a second line; the batch bar's "Move to…" grows to 370 px in the same way (`1-mB1.png`).
- Fix (S): `max-width: 160px; text-overflow: ellipsis` on `.sx-quad-filter-sel` (`_quadrants.scss:187`) and the batch bar's selects.

### U1-21 A single list's view offers no list menu — missing-action, medium, decision
- Evidence: `1-S-emptylist.png`, right-click on the title: no menu. The same list has `⋯` and right-click (Icon & color, Rename, Paste, Pin, Open file, Delete, …) in "All", "Unscheduled", the kanban layout and the sidebar; only its own page has none, just the icon that opens "List appearance" (`Header.svelte`, `list-boards` "Single list").
- Options: (a) `⋯` beside the title plus right-click on the title; (b) right-click only; (c) leave. Recommended (a). Size S.

### U1-22 Date formats differ from board to board — naming, medium, decision
The same day, English interface:

| Place | Text |
|---|---|
| My day | `Today · Dec 22 Tue` |
| My week | `Tue · Dec 22 (today)` |
| My month | `Dec 22 Tue · Today` |
| Schedule | `2026-12-22 Tue · Today` |
| Statistics subtitle / log | `2026-12-22 Tue` / `12-22 Tue` |
| Recently deleted, Activity | `2026-12-22` |
| Row meta: far date / multi-day / completed | `2027/1/5` / `12/21~12/25` / `Completed 2026-12-22 Tue` |

- Evidence: `1-mH.png`, `1-mM2.png`, `1-mST.png`. Options: (a) one helper with `Tue, Dec 22` plus year when it is another year, "Today · " always in front; (b) only align the four planning boards; (c) leave. Recommended (b) first, S; (a) M. Touches texts quoted in the specs.

### U1-23 Header arrows ‹ › have no tooltip or label — missing-hint, medium, clear
- Evidence: on Schedule, My day, My week and My month the only header buttons without `aria-label` and without text; `navBtn("‹", …)` in `Header.svelte` passes no title. All other icon buttons in the header have one, and so do the ‹ › buttons in Statistics.
- Fix (S): "Previous day / week / month" and "Next …".
- Related: a task's circle has no label on boards but has "Complete" on goal cards (`GoalCard.svelte`).

## Low

- **U1-24 Dark cards use two different grays** — visual, clear, S. List, day, month and matrix cards are bluish `#1e2028`; their heading strip is neutral `#202020`, and goal and memo cards are neutral `#1c1c1c` (`1-mD1.png`, `1-mD2.png`, `1-mD3.png`). Goal cards also have radius 12 and a faint shadow against 16 and a strong one (`_goals.scss:102-109`, no dark rule). Fix: use `card-surface` / `card-surface-dark` for goal cards, and mix the heading from the dark card color.
- **U1-25 Board widths differ slightly** — visual, decision, S. List boards 800 px, Schedule 820, Goals and history 760, Statistics 1040 (`_tasks.scss:840`, `_schedule.scss:8`, `_goals.scss:88`, `_history.scss:8`, `_stats.scss:9`): the edges jump by 10-30 px when switching boards. Suggest 800 for all but Statistics.
- **U1-26 Statistics header is lower than the others** — visual, clear, S. 44.4 instead of 51 px, title 3 px higher (`1-L14-stats.png`), so the header line jumps. Cause: no 28 px control in it. Fix: `min-height: 51px` on `.sx-header`.
- **U1-27 Obsidian's accent color leaks into checkboxes** — visual, clear, S. Partly checked "select all" boxes and "Include repeating tasks" are purple while the whole plugin is blue (`1-mB1.png`, `1-mST.png`). `_toolbar.scss:320` sets `accent-color: var(--sx-primary)`, which has no effect because Obsidian draws the boxes with `--checkbox-color` (see the comment at `:326`). Fix: set `--checkbox-color` on `.sx-root`.
- **U1-28 Matrix quadrant Ⅳ has two names** — naming, clear, S. Matrix "Neither important nor urgent", Statistics "Ⅳ Neither" (`en.json:762,1053`), while the other three match exactly. Matrix also cuts it to "Neither important …" at 1000 px. Suggest one shorter name for both.
- **U1-29 Icons in card headings differ in weight** — visual, clear, S. Quadrant zoom and the goal cards' `+` / `⋯` are dark (`#5c5c5c`) and larger, the neighbouring `+` / `⋯` light gray `#9ca3af` (`1-L14-matrix.png`, `1-L14-goals.png`). Use the `sx-sec-add-btn` style.
- **U1-30 Kanban "All" column heading is lower than the others** — visual, clear, S. 37 against 45 px (no `+` / `⋯`), so its separator line and first row sit 8 px higher (`1-LB1400-all.png`). Fix: `min-height` on `.sx-col-head`. (That it has no Add task line is deliberate, see proposal `inline-add-row-more-boards`.)
- **U1-31 Card heights of list headings** — visual, clear, S. 48 px in "All", 46 in "Unscheduled", 45 in "Recurring", 40 in "Waiting for"; one `min-height` fixes U1-12, U1-30 and this.
- **U1-32 Wrapped filter pills are not aligned** — visual, clear, S. The second line starts left under the filter icon, not under the first pill, at 1000 px and at 1400 px with long tags (`1-m101.png`). Fix: icon outside the wrapping flex box.
- **U1-33 The lists button's icon: spec says `list`, code shows a folder** — spec-vs-code, clear, S. `main-view` "Header search and toggles": "the lists button (`list`, …)"; `Header.svelte` uses `folder`, matching the row chip. Correct the spec.
- **U1-34 My month hides the shadow of its day cards at the sides** — visual, clear, S. The stream's scroll box cuts the shadows sharply, visible as a gray stripe left and right (`1-L14-month.png`, `1-m103.png`). Fix: padding with negative margin on the stream.
- **U1-35 Hovering a row in light mode is heavy** — visual, decision, S. An untinted row turns mid-gray (about `#e7e7e7`) across the whole width; tinted rows change only slightly (`1-L14-day.png` "Design review").
- **U1-36 The header search box shows neither placeholder nor name** — missing-hint, decision, S. On all boards it is an empty box with a magnifier; the tooltip "Search (/)" exists on all but "Memos" (`Header.svelte`, `SearchBox` for memos without `title`). At least add the tooltip to "Memos"; optionally a placeholder "Search" everywhere.
- **U1-37 Schedule shows shelved tasks, the My day timeline does not** — spec-vs-spec, decision, S. "Shelved thing" appears in Schedule's all-day area without any mark (`1-mH.png`), and unmarked in "All" too; `planning-boards` "Timeline columns" says "without shelved tasks", "Schedule timeline" says nothing. Options: hide in Schedule; mark with the shelf icon; document. Please merge with the planning reviewer's finding if there is one.

## Already covered
- Add task line in Matrix, Unscheduled, Recurring and My month: proposal `inline-add-row-more-boards` (deferred). Until then their empty states read "No tasks" instead of the Add task line.
- Missing Batch in My month / Schedule and missing `⋯` on Recurring columns: specified, decision recorded.
- Icon-only header buttons at 1400 px in My day but not in My week: result of the measured breakpoints (specified).

## Checked and consistent
- Header order and controls match `main-view` "Header" on all boards; Undo always sits before Batch; heading size, search box, toggles and `+` are at the same place everywhere except Statistics.
- Header never wraps at 1000 px; collapse steps work in list and board layout.
- Batch mode: checkbox alignment, "N tasks selected" chips and bar on All, Matrix, Unscheduled, Recurring, My day.
- Tag filter and search pills on boards without a filter bar; context filter on All and Waiting for.
- Task menus have the same entries on My day rows, timeline items and Schedule events ("Move to shelf" is missing in Schedule, as specified for My day / week only).
- Collapsed sections, Recently deleted and Activity in both themes; empty vault on all boards; dark theme of all task boards.

## Not covered
- Phone width, Chinese interface, other community themes, Windows / macOS fonts.
- Drag and drop and its hints (other tasks), detail drawer, dialogs, sidebar details, today panel, status bar.
- Groups toggle on, completed tasks shown on every board, focus chip, Fit my day preview, year / quarter charts, past goals, goals with target.
- Dark theme with batch mode, search and many tasks was not looked at board by board; the matrix batch mode at 1000 px was captured (`1-B10-matrix.png`) but not examined.
- Tooltips were checked through their attributes, not by looking at every popup.
