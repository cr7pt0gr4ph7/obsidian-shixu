# U3: narrow widths, sidebar, Today panel, language, keyboard

Real Obsidian 1.15.1, instance 3, base `origin/v2`. Paths: code relative to the repository; screenshots in
`shots/` (file name given). No page errors in any run.
I used real mouse/keyboard events, except: sections were often opened by command, pins and the kanban layout were set through
the settings object, and the right split was sized by API.

## High

### U3-01 Phone search box is hidden behind the board (bug, high, clear, S)
- Shots: `3-srch-day.png`, `3-srch-list.png`, `3-srch-cmd.png`, `3-search390.png`; mobile emulation `3-mob-search.png`.
- Tapping the search button (or "Search tasks") focuses the box, but only a sliver of its border shows. Measured: box at y 142-178,
  `elementFromPoint` in its centre returns `.sx-day-card-head` (My day) / `.sx-filter-pill` (All). The user types blind; the operator list and error line are hidden too.
- Cause: `.sx-header` has `backdrop-filter: blur(18px)`, which makes it a stacking context with z-index auto, so the box's `z-index: 30`
  (`_controls.scss:202-219`) only counts inside the header; `.sx-body` (`position: relative`, `_toolbar.scss:277`) paints after it.
- Spec: mobile "Search button": "THEN the search box is shown".
- Fix: give the phone header `position: relative; z-index` above the body. Check the detail drawer afterwards (see U3-10).

### U3-02 Today panel is unusable in windows up to 760 px, so on every phone (bug, high, clear, S)
- Shots: `3-mob-panel2.png` (mobile emulation: no task at all), `3-panel-win700.png` (700 px window).
- Measured on the emulated phone: header 330x643, `.sx-today-cards` 16 px wide, day cards 0 px wide. At 1400 px the direction is `column`, at 700 px `row`.
- Cause: `_base.scss:35-38` `@include phone { flex-direction: row !important }` on `.sx-root` beats `.sx-root.sx-today-root { flex-direction: column }` (`_today.scss:7`).
- Spec: today-panel has a requirement for the panel on phones (spec line ~260).
- Fix: exclude `.sx-today-root` from the rule, or set the column with `!important`.

### U3-03 Arrow keys loop when a task is on the board twice (bug, high, clear, S)
- "My day" with the multi-day task "Design review": the walk is Write > Call > Triage > Water > Design > Buy > Design > Buy > ... forever; "Publish the report" (day 3)
  is never reached. "My week" wraps back to Monday at the task's second copy. "Waiting for" with a task waiting for two people stays on the first row for good (14 presses, no movement).
- Cause: `src/view/keyboard.ts` finds the current row with `findIndex` by task id, so it always lands on the first copy. `navigableTasks()` (line 149) removes duplicates only for the timeline.
- Spec: main-view "Keyboard shortcuts": arrows "select the previous/next visible task (wrapping around)".
- Fix: remove duplicates for all boards, as the timeline does. (Remembering the row instead of the id would also visit each copy.)

### U3-04 Space on the day progress bar also completes the selected task (bug, high, clear, S)
- Repro: "My day", arrow down (selects "Write the report"), Tab/focus to the progress bar, Space. Result: the done list opens AND the task's status becomes `x`. Shot `3-space-prog.png`.
- Cause: the last branch of `onGlobalKey` in `keyboard.ts` only exempts `target.tagName === "BUTTON"`; the bar is a focusable `div`.
- Any other focusable non-button would be affected the same way (not tried).
- Fix: also skip targets inside `[role=button]`, or skip when `ev.defaultPrevented`.

### U3-05 Most controls show no keyboard focus (visual, high, clear, M)
- Screenshots of each control before and after focusing, with `:focus-visible` matching, are byte-identical for 20 of the 24 controls compared: header buttons, "Hide completed",
  header `+`, filter pills, card `+`, task circle, sidebar `+`, group toggle, sidebar search/tree toggle, settings gear, day progress, day span, subtask chevron, matrix select, quadrant zoom,
  "Completed only" switch, statistics report button and period switch, memo "Delete". Shot `3-focus-header.png`: focus is on "Groups", nothing shows it.
- The four that do change: "Add task" line, statistics bars, statistics period arrow, memo text. Statistics rows also have a 2 px outline by computed style. So the plugin has a focus style, used in few places.
- Cause: Obsidian's ring is a `box-shadow`; the plugin's button rules set their own/no `box-shadow` with higher specificity and `outline` is none.
- Fix: one shared `:focus-visible` outline for controls in `.sx-root`, like `_stats.scss:288`. No spec covers this; worth adding a requirement.

### U3-06 Chinese: "Due date" and "Deadline" have the same label (naming, high, decision on wording, S)
- `src/locales/zh.json:98` `deadline` and `:103` `dueDate` are both "截止日期". "New task" and the details show two identical date fields. Shots `3-zh-new.png`, `3-zh-det.png`.
- The settings text in the same file (line 450) already separates "日期/任务日期" from "截止日期". Same clash at line 451 `dayEmojiDue`.
- Options: `dueDate` = "日期" or "计划日期"; keep "截止日期" for the deadline.

### U3-07 Statistics: counts run out of the "Completed by" card on a desktop window (visual, high, clear, S)
- Shot `3-stats1400-2.png` (1400 px window, default sidebar): "0 done in this period · 0 total" crosses the card's border and goes under "Completed tasks".
- Cause: the row wraps only under `@include phone` (`_stats.scss:579-595`), i.e. by window width; between that and a wide card nothing shrinks.
- Fix: wrap the counts by the card's own width (container query, as task rows do).

## Medium

### U3-08 "Statistics" keeps the full sidebar in a very narrow pane (spec-vs-spec, medium, decision, S)
- Shot `3-pane-stats.png`: view 407 px wide in a 1400 px window; the sidebar takes 196 px, the board about 140 px, its content is cut off by up to 123 px. Every other section shows the drawer there.
- mobile "Phone layout" says the sidebar becomes a drawer only when the header does not fit, and scenario "Sidebar beside a header that fits" wants this at 700 px; scenario "Phone header" says
  "GIVEN the view is 400 pixels wide THEN ... the sidebar is hidden". `lat.md/decisions.md:1036-1044` explains the header rule but not such narrow panes.
- Options: (a) always a drawer below a fixed view width, e.g. 560 px; (b) a drawer once the board would get less than e.g. 360 px; (c) keep it and limit the "Phone header" scenario.

### U3-09 Some phone styles follow the window, not the view (spec-vs-code, medium, clear, M)
- mobile "Phone layout": the rest of the phone styles "SHALL apply whenever the view is at most 760 pixels wide, in a window of any width".
- Same width, different look: filter bar is one scrolling line in a 390 px window (`3-n390-list.png`), but 5 lines in a 407 px pane (`3-pane-list.png`, `3-pane-quadrant.png`).
  "Recently deleted"/"Activity" buttons are icons in a narrow window (`3-hist390-R.png`), full labels in a narrow pane that squeeze the title (`3-pane-R.png`).
- Code: `_toolbar.scss:148` `@include phone`, `_history.scss:138` `@media (max-width: 560px)`, `_stats.scss:580` `@include phone`. Other `@include phone` uses are candidates; dialogs are meant to follow the window.

### U3-10 Detail drawer does not cover the header on phones (spec-vs-code, medium, decision, S)
- mobile "Full screen drawer": "covers the whole view, with a '‹ Back' button at the top". Shots `3-det390.png`, `3-mob-detail.png`: menu, title, search, `⋯` and `+` stay above it.
- Cause: `.sx-detail` has `inset: 0` inside `.sx-body` (`position: relative`), not `.sx-root`.
- Options: cover the header (more room, matches the spec), or change the spec to "covers the board". Fix together with U3-01.

### U3-11 Detail drawer scrolls sideways at 390 px (bug, medium, clear, S)
- Shots `3-det390.png`, `3-det390b.png`: a horizontal scrollbar; the long subtask pushes its `×` out of view, so it cannot be deleted without scrolling sideways. Not seen at 600 px or in the mobile emulation at 390 px (wider drawer there).

### U3-12 Date fields on phones: calendar icon over the text (visual, medium, clear, S)
- Shots `3-det390.png`, `3-new390.png`, `3-det600.png`, `3-mob-new2.png`: the icon covers the first "m" of "mm/dd/yyyy" and the "1" of "12". On desktop the field has 24 px left padding.
- Cause: `padding: 0 11px !important` for phones (`_detail.scss:263-271`, likewise the dialog's field rules in `_task-form.scss`). Checked on Linux and in emulation only; iOS/Android draw date fields themselves.

### U3-13 Batch bar and card headers at 390 px (visual, medium, clear, S)
- Shot `3-batch390.png`. "Move to…" is 350 px wide in a 322 px bar (its longest list name sets the width) and runs off the right edge.
- The card header loses the list's name entirely ("4 · 1 task selected") and its `⋯` is cut off.
- Fix: `max-width: 100%; min-width: 0` on the select; let the "selected" chip give way before the name.

### U3-14 The board keeps the scroll position of the previous section (bug, medium, clear, S)
- Real clicks at 1400 px: "All" scrolled to 900, click "Unscheduled": opens at 784. At 390 px "All" 900 > "Recurring" opens at 106. Shots `3-n390-recurring.png`, `3-n390-unscheduled.png`, `3-n390-stats.png` open mid-page.
- Cause: `Body.svelte` uses one `.sx-board` element for all sections and never resets `scrollTop`. Spec "Stable scroll and focus" is about redraws after a change, not about another section.
- Fix: scroll to the top (or restore a position per section) when the section or list changes, before the scroll-to-today effect.

### U3-15 `/` does nothing in the phone header (bug, medium, clear, S)
- At 390 px the key leaves the focus on the body, although the button's tooltip reads "Search (/)". The "Search tasks" command works.
- Cause: `keyboard.ts` focuses the hidden input directly; `focusSearch()` in `header/actions.ts` opens it first. Fix: call `focusSearch()`.

### U3-16 Memos cannot be searched on a phone (missing-action, medium, clear, S)
- Shot `3-n390-memos.png`: the header has only the menu button. Tasks, "Goals", "Activity" and "Recently deleted" have a search button.
- `Header.svelte`: the `memos` branch renders `<SearchBox>` without the `sx-mobile-search-btn`. Spec mobile: header has "a menu button, a search button and a `⋯` button"; main-view: "Memos" shows its own search box.

### U3-17 Phone `⋯` menu of "My month" has no sort entry (missing-action, medium, clear, S)
- Entries seen: Previous month, Back to this month, Next month, Completed only, Copy monthly report, Hide tags, Hide lists, Show groups, Paste. The desktop header of "My month" has the sort button.
- `header/actions.ts` puts "Change sort" inside `section !== "month"`. Spec mobile "Mobile overflow menu" lists "the sort mode" without an exception.

### U3-18 "All" cannot change its layout on a phone (missing-action, medium, decision, S)
- With the board layout saved, "All" shows as a board on the phone (`3-d-kanban.png`) and the menu has no "List layout" (`3-dark-kanban-menu.png`). "My day" and "My week" have it.
- Mobile spec names only "My day" and "My week"; list-boards "Layout switch" says the button SHALL switch, with no phone exception.
- Options: add the entry to "All"; or always show the list layout there on phones.

### U3-19 Sidebar entries cannot be reached with the keyboard (missing-action, medium, decision, M)
- Sections, lists, tags, folders are `div`s without `tabindex`/role (`Rail.svelte:113`, `RailListItem.svelte`, `RailTagItem.svelte`). Tab stops only at each entry's pin and `⋯`, two stops per list that never open it.
- Sections can be opened by commands; I found no key that opens a certain list or tag. `decisions.md:722` wants the `⋯` buttons reachable by keyboard.
- Options: each entry a Tab stop with Enter/Space; or one stop for the sidebar with arrow keys (fewer stops with many lists).

### U3-20 Tag group rows have the tooltip "#null" (bug, medium, clear, S)
- Tags in tree display, any group that is not a tag itself (`t3`, `t7`): `aria-label="#null"`.
- `RailTagItem.svelte`: `tooltip(label !== tag ? `#${tag}` : undefined)` with `tag === null`. Fix: show the group's path or nothing.

### U3-21 Cut-off names in the sidebar have no tooltip (missing-hint, medium, clear, S)
- At the default 196 px, "Work/Projects", "Work/Projects/Alpha", "Work/Projects/Beta…" read "Work/Proje…" and cannot be told apart. Shots `3-rail150b.png`, `3-sheet-j.png`.
- `RailListItem.svelte`: tooltip only when `depth > 0`; tags likewise only when the label differs. In flat display and in "My favorites" there is none. Fix: also when the label is cut off.

### U3-22 Details from the Today panel show two close buttons (visual, medium, clear, S)
- Shot `3-panel-detail.png`. `_today.scss:108` hides `.modal-close-button`; in Obsidian 1.15.1 the button's class is `modal-header-button mod-raised clickable-icon`. Fix: hide both classes.

### U3-23 "Completed tasks" rows are centred (visual, medium, clear, S)
- Shots `3-stats1400-2.png`, `3-stats390-4.png`: dates left, task rows centred, so the circles don't line up. `button.sx-done-log-row` (`_stats.scss:565`) needs `justify-content: flex-start`.

## Low

- **U3-24 Shift+N in the panel's tooltip** (spec-vs-code, clear, S): the panel's line says "Add task (Shift+N)"; today-panel: "Shift+`N` SHALL NOT open the panel's field". `AddRow.svelte:197`.
- **U3-25 Memo search has no tooltip** (spec-vs-code, clear, S): `/` works there, but the box has no "Search (/)"; main-view "Shortcuts in tooltips". `Header.svelte`, memos branch passes no `title`.
- **U3-26 Lists button icon** (spec-vs-code, decision, S): main-view says `list`; the header uses `folder` (`Header.svelte`), the `⋯` menu `list` (`actions.ts`). Rows show a folder, so `folder` everywhere plus a spec change looks best.
- **U3-27 "✓ 3 days" in the `⋯` menu** (visual, clear, S): the check mark is typed into the title, so the text shifts and the three entries don't line up with those that have icons. Use Obsidian's `setChecked`. Shot `3-menu390-day.png`.
- **U3-28 `⋯` with nothing in it** (visual, clear, S): empty "Activity" and "Recently deleted" show `⋯` on phones, tapping it shows no entries. Desktop hides "Empty"/"Clear log" then.
- **U3-29 Done list differs** (visual, decision, S): "My day" shows slim lines "✓ Team sync … Work/Projects", the panel full task rows. Shot `3-panel-done.png`. Both work; choose one look or record why.
- **U3-30 Schedule hours touch the card's edge on phones** (visual, clear, S): `3-n390-schedule.png`; label is 44 px there against 62 px on desktop (`_schedule.scss:71-90`).
- **U3-31 "My month" on phones** (visual, clear, S): the day cards are narrower than the calendar card (274 px against 290 px at 390 px). `3-n390-month.png`.
- **U3-32 Cut-off placeholders** (visual, clear, S): "Add a blo", "Add a per" on phones (inputs 80 px wide; fits on desktop). "Add goal" next to them is a bare field, the other two are pills. `3-det390b.png`.
- **U3-33 Row details are very faint** (visual, decision, S): tags, list, date are `#b4bcc8` at 0.78 opacity, about 1.6:1 on white, and get darker only on hover, which touch does not have. I found no recorded reason. Options: darker on touch only, or everywhere.
- **U3-34 "New task" buttons below the fold on phones** (visual, decision, S): the dialog's buttons scroll with the form (`3-mob-new.png`), the drawer's stay visible. At the end of the form the first icon button is cut off (`3-mob-new2.png`).
- **U3-35 "Copy weekly report" is cut off at 390 px** (visual, clear, S): `3-d-stats.png`; "Lists / Tags / Weekdays" also breaks onto two lines (`3-stats390-1.png`).
- **U3-36 Tag groups show no count, list folders do** (visual, decision, S): `3-sheet-j.png`. The tag order uses such a count, but it is not shown.
- **U3-37 Extra Tab stop after the header search** (bug, clear, S): Tab from the empty search box leaves the focus on `body`, the next Tab goes on. Probably the scrollable operator list that closes on blur (not proven).
- **U3-38 Controls without a name** (missing-hint, clear, S): `‹` and `›` in the header and the task circles have no tooltip or `aria-label`; the statistics arrows do ("Previous period"), and so do the `⋯` menu entries.
- **U3-39 Language switch leaves the old name** (visual, clear, S): the tab turns to "时序", the pane header beside the arrows still reads "Shixu". `3-zh-day.png`.
- **U3-40 Chinese "folder"** (naming, clear, S): "事项文件夹", "备忘录文件夹" but "目标目录" (`zh.json:555, 518, 562`).
- **U3-41 `N` and "New goal"/"New memo"** (missing-action, decision, S): in "Goals" and "Memos" `N` opens "New task", while the button shown there makes a goal or memo. This follows the current spec.

Matters of spec text only: main-view "Sections" and sidebar "Group headings" don't list "Recently deleted" and "Activity"; the open proposals `recently-deleted-tasks` and `activity-log` cover those sections.

## Checked and consistent
- Phone header, drawer (opens, closes on choice), `⋯` entries of "My day", "All", "Matrix", "My week", "Schedule", "Recurring" at 390 px; date navigation and layout entries.
- Sidebar resizing: limits 150 and 480, double-click gives 196; header collapses along. Search, "No matching tags", Escape, tree display, pins shown without hover, counts, hidden sidebar and its handle.
- Chinese: no untranslated interface text on the ten boards opened by command, the panel, "New task", details, status bar; switching applies at once; no overflow seen. "Goals", "Waiting for", "Activity", "Recently deleted" not checked in Chinese.
- Keys: arrow down, Escape, `/` (desktop) and `N` work alike on all task boards; Shift+N does nothing on boards without an "Add task" line.
- Dark theme at 390 px: "All" (board), "My day" (list, timeline), "Statistics", "My month" look right.

## Not covered
- Real touch: swipes, long-press; on-screen keyboard; real iOS/Android. Mobile emulation only for "My day", drawer, details, menu, search, "New task", panel.
- Dragging (lists, tasks to the sidebar), contexts with entries, focus timer bar on phones, stable position when pinning far down.
- List/tag sort buttons: only their tooltips. Arrow up, Alt+arrows, `F`, cut/copy/paste keys.
- Status bar: only text and hover; its click settings were not tried. Today panel in the left sidebar or as a tab.
- 760 px: boards only, no dialogs. Settings tab beyond its first screen in Chinese.
