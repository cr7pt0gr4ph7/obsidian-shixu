# C - Boards compared

Base: `origin/v2` at 009c6fd. Paths are relative to the checkout. "Probed" = I ran the state in the UI test harness (jsdom, in a scratch copy at `cboards`, `test/ui/cprobe.test.ts`; the checkout itself is unchanged); everything else was verified by reading spec text and code.
Abbreviations: MV = `openspec/specs/main-view/spec.md`, PB = `planning-boards`, TR = `task-rows`, LB = `list-boards`, SB = `sidebar`, CM = `commands`.

## Matrix

### Filtering, search, order

| Board | Tag/list/goal filters | Filter pills shown | Search: bare word matches list name | Closed tasks during text search | Other matches | Quick/own filters | Sort button | Groups |
|---|---|---|---|---|---|---|---|---|
| All, list | yes | yes | yes | shown | yes | quick, tags, contexts | yes | yes |
| All, kanban | yes | yes | **no** | shown | yes | same | yes | yes |
| Single list | yes | yes | yes | shown | yes | quick (no Favorites), tags | yes | yes |
| Matrix | yes | **no (one positive tag only)** | **no** (match counter: yes) | shown | yes | own bar | yes | no |
| Schedule | yes | yes | no | follow Hide completed | yes | - | no | no |
| Unscheduled | yes | yes | yes | shown | yes | deadline-only toggle | yes | yes |
| Recurring | yes | yes | no | follow (spec'd) | yes | - | yes | yes |
| Waiting for | yes, via top-level task | yes | yes | open only | yes | - | **shown, no effect** | no |
| My day, list / board | yes | yes | no | follow, **and lost** | yes, minus done rows | - | yes / yes | yes / no |
| My week, list / board | yes | yes | no | follow | yes | - | yes / yes | yes / no |
| My month | yes | yes | no | shown (no Hide completed) | yes | Completed only | yes (Manual = file order) | yes |
| Today panel | context only (by design) | - | - | behind the progress bar | - | - | follows the setting | yes |
| Goals | no | no | goal name; **shares the task query** | - | - | - | - | - |
| Memos | no | no | own query | - | - | - | - | - |
| Statistics | yes, no search | yes | - | - | - | - | - | - |
| Recently deleted, Activity | no | no | own query | - | - | - | - | - |

The chosen context narrows every task board, the badges, the panel and the status bar. Goals and Memos ignore it by design.

### Cards

| Board | Collapse | Number on the card | Add line | `+` | `⋯` / right-click | Select all | Empty state |
|---|---|---|---|---|---|---|---|
| All, list | yes | open | yes | yes | list menu | yes | **blank when filters hide all** |
| All, kanban | no | open | yes, pinned | yes | list menu ("All" column: none) | yes | columns stay |
| Single list | - | none | yes | header | none (header icon only) | **none** | Add task line |
| Matrix | zoom | open | no (deferred proposal) | yes | yes, with Paste | yes | No tasks |
| Schedule, all day | no | **all, incl. completed** | no | **no** | none | yes | area stays |
| Schedule, hours | - | - | - | slot click | **events have no menu** | - | - |
| Unscheduled | **no** | open | no (deferred proposal) | **no** (in the menu) | list menu | yes | one text for empty and filtered |
| Recurring | no | open | no (deferred proposal) | yes (not Custom) | right-click only, by spec | yes | No tasks |
| Waiting for | no | text "n tasks" | no | no | none | **none** | one text for empty and filtered |
| My day, list | 2nd card on | open, without days off | yes | yes | yes, with Paste | yes | Add task line |
| My week, list | **no** | open, **with days off** | yes | yes | yes, with Paste | yes | Add task line |
| My day/My week, board | strip only | as in the list layout | no | yes | right-click only, no Paste | no batch, by spec | columns stay |
| My month stream | no | done / open, with days off | no (deferred proposal) | yes | yes, with Paste | yes | Free |
| Shelved tasks | yes | open | no | no | none | yes | card hidden |
| Today panel | 2nd card on | open rows, **with days off** | yes | - | none | no batch | Add task line |
| Goals | Past goals | tasks | - | header | goal menu | - | only when there is no goal at all |

### Header, keyboard, phone

| Board | Batch button | Hide completed | Lists button | Report | ↑/↓ | Command opens it | Phone `⋯` |
|---|---|---|---|---|---|---|---|
| All, single list, Matrix, Unscheduled, Recurring | yes | yes | no | - | rows | yes | yes |
| Waiting for | yes | shown, **no effect** | no | - | rows | **no** | yes |
| Schedule | no (kept when switching) | yes | no | - | **all-day rows only** | yes | yes |
| My day | list layout | yes | yes | daily | rows / items | yes | yes |
| My week | list layout | yes | yes | **none** | rows / items | yes | yes |
| My month | no (kept when switching) | Completed only | yes | monthly | rows | yes | yes |
| Goals | no | no | - | - | - | **no** | none; no focus entries |
| Memos | no | no | - | - | - | yes | none; **no search button either** |
| Statistics | no | no | - | all | - | yes | none |
| Recently deleted, Activity | no button, **command works** | no button, **command works** | - | - | - | **no** | own; no focus entries |

### What "today" counts

Probed on 2026-12-22 with four open tasks: `a` dated today, a shelved task dated 12-20, a day-off task 12-01 to 12-31, and `old` dated 12-21 at 09:00.

| Place | Number | Counts |
|---|---|---|
| Sidebar badge "My day" | 4 | shelved yes, days off yes, blocked/waiting no |
| Card "Today" of My day | 2 | shelved no, days off no, blocked/waiting yes |
| Card of today in My week (and timeline of My week) | 3 | shelved no, days off yes |
| My month, today | 2 open | the day-off task yes, overdue no |
| Sidebar badge "Schedule" | none | board shows the event `old` |
| Status bar | same function as the My day card | |

## Findings

### High

**C-01 A list filter survives renaming or deleting the list and empties every board**
Kind: bug. Clear, S.
- `src/view/rail/menus.ts:86-89` (`promptRenameList`) updates `activeListName`, `quadListFilter` and `lastAddList`, but not `ctx.filters`. The delete action (`menus.ts:54-60`) updates neither `filters` nor `quadListFilter`.
- Probed: "My day" filtered to `Work`, list renamed to `Job`: no tasks, the pill still reads `Work ×`.
- Probed: Matrix with the list selector on `Work`, list deleted: all quadrants empty while the selector reads "All lists" (`QuadFilterBar.svelte:27` falls back to "", `QuadrantBoard.svelte:41` keeps filtering).
- Fix: rename and drop the filter in both places; better, treat a filter on a list the store does not hold as inactive, which also covers renames outside the plugin.

**C-02 The Matrix does not show active list, goal, negative and second tag filters**
Kind: spec-vs-code. Clear, S.
- MV "Filter pills" (l.558): "Every active tag and list filter SHALL be shown as a removable pill in the filter bar". MV "Goal filter" (l.1040 ff.): "Active goal filters SHALL be shown as removable pills".
- `src/view/header/FilterBar.svelte:130-131` renders only the clear-all icon and `QuadFilterBar` for the Matrix. No other board leaves the pills out.
- Probed: with a list filter `Work` the quadrants show only `Work`, while the selector reads "All lists" and no pill is shown.
- Effect: tasks seem to be missing. The user can set such a filter on the Matrix itself, by Ctrl+clicking a tag or clicking a goal chip.
- Fix: append `filterPills(...)` for every filter the tag selector does not represent, like `extraFilters` in the list boards. Consider letting the list selector and the list filter be one thing (then M, and a decision).

**C-03 Timed tasks in "Schedule" have no task menu**
Kind: missing-action. Clear, S-M.
- MV "Menu buttons for context menus" (l.933) and TR "Task menu" (l.275) describe the menu for rows; PB "Task menu in the timeline" (l.1317) gives it to the same tasks in the timeline: "Right-clicking or long-pressing a chip, bar or event SHALL open the task menu ... a `⋯` button". PB "Schedule interactions" (l.481) is silent.
- `src/view/boards/ScheduleBoard.svelte:229-241`: only click and drag; no `oncontextmenu`, `longPress`, `⋯`, title tooltip or selected style. Compare `TimelineBoard.svelte:111-129`.
- Effect: postponing, moving, focus, cut, "Waiting for…" and delete are not reachable from the event; on a phone only through the drawer. A selected event is not marked, although task-clipboard (l.191) lets the paste hour depend on it.
- Fix: reuse the timeline's item attributes on events and add the sentence to "Schedule interactions". PR 120 touches the same file and does not change this.

### Medium

**C-04 ↑/↓ skip timed tasks in "Schedule"**
Kind: spec-vs-code. Clear, S (with C-03).
- MV l.636: "previous/next visible task (wrapping around)". `src/view/keyboard.ts:100` uses `navigableTasks`, which knows `.sx-task[data-id]` and `.sx-tlb-item` only; events carry no `data-id`. On a day with only timed tasks the keys do nothing.

**C-05 The "My day" badge disagrees with the board it opens**
Kind: spec-vs-spec / bug. Decision, S.
- `src/view/rail/rail.ts:99` counts shelved tasks and day-off tasks, even day-off tasks of the past; `today.ts` (`rowsOnDay`, `dayCounts`) leaves both out for the My day card, the Today panel's progress and the status bar. Probed: badge 4, card 2 (table above).
- SB "Section counts" (l.51): "open actionable tasks on today or overdue" mentions neither. `lat.md/decisions.md` "Counts follow the chosen context": "A badge that counts tasks the board then hides would send the user looking for them." PB "Days off": such a task is a marker, not work.
- The badge also leaves out blocked and waiting tasks, which the card, panel and status bar count. That part is specified (SB l.51), so the numbers differ by design whenever a task is blocked.
- Options: (a) recommended: leave shelved and day-off tasks out of the badge, keep "actionable"; (b) also drop "actionable" so all four numbers agree; (c) make card, panel and status bar actionable-only.

**C-06 "My week" and the timeline count day-off tasks as open**
Kind: spec-vs-code. Clear, S.
- PB "Days off" (l.649): "It SHALL NOT count in the number of open tasks of a day card".
- `WeekBoard.svelte:45` counts every open row, `DayBoard.svelte:115` uses `dayCounts`. The Today panel's head has the same fault (`TodayPanel.svelte`, `ColCount n={card.rows.length}`), as have My month's "n open" badges (`MonthBoard.svelte:74,80,107`). Probed: today is 2 in My day and 3 in My week.
- Fix: `counts.openEnds + counts.openContinues` in all of them. My month's card is a day card too, but the spec does not say so; name it.

**C-07 A search by list name finds tasks on some boards only**
Kind: spec-vs-code. Decision, S.
- MV "Search" (l.331): the board is filtered to tasks "whose title, note, `#tags` or list name contains the text". The open change `search-query-language` keeps "list name".
- `queryMatchesList=false` in Kanban (`KanbanBoard.svelte:28,35`), Matrix, Schedule, Recurring, My day, My week, My month and the shelf; true in the list layout, single list, Unscheduled and Waiting for. No reason is recorded in `lat.md/`; the parameter dates from commit 36570c1.
- Probed: search `invoices` with a list `Invoices`: "All" in the list layout shows its task, the kanban layout shows none and lists it under "Matches in other views". Clicking that header ("lists every match", MV l.407) then changes nothing.
- Options: (a) recommended: match list names on every board, as specified; (b) keep it off for mixed boards, write that into "Search", and turn it on in the kanban layout at least.

**C-08 The Matrix's "n tasks" can be larger than the number of rows**
Kind: bug. Clear, S.
- `QuadFilterBar.svelte:39` calls `matchesQuery(ctx, t, l.name)`, `QuadrantBoard.svelte:43` passes `false`. Probed: search `work` with the pill "No date": one row, "2 tasks". Solved by C-07 (a); otherwise pass `false`.

**C-09 "My day" swallows completed search matches**
Kind: spec-vs-code. Clear, S.
- MV "Matches in other views" (l.363): lists the matches "that the current task board doesn't show".
- `DayBoard.svelte:154` reports `doneRows` of all days as shown. The list they belong to exists on the first card only, is collapsed by default, and does not exist in the board layout.
- Probed: "Hide completed" on, search `invoice`, one completed match today. My day shows no row and no other match; so does the timeline. My week lists it under "Matches in other views".
- Fix: report `doneRows` only for the first card, in the list layout, while the progress list is expanded.

**C-10 Clicking a slot in "Schedule" ignores the filters**
Kind: spec-vs-code. Clear, S.
- MV "List filter" (l.464): "A new task SHALL get the filtered list as its list where no other list applies"; MV "Context defaults for new tasks" (l.766) and "Goal filter presets new tasks" (l.1100 ff.).
- `ScheduleBoard.svelte:118-123` opens `AddTaskModal` directly with `lastAddList`: no list filter, tag or goals. The timeline uses `ctx.openContextAddModal` (`TimelineBoard.svelte`, `addAt`).
- Effect: under a filter the new task disappears at once. Fix: `ctx.openContextAddModal({ dateStr, timeStr })`.

**C-11 Batch mode stays on where nothing can be selected**
Kind: bug. Clear, S.
- PB "Planning board layouts" (l.1107): "Switching to the board layout SHALL end batch mode". `togglePlanLayout` (`actions.ts:73`) does so, but opening a board that is already in the board layout does not. `ShixuApp.svelte:51` excludes Memos, Statistics and the history sections from the bar, but not Goals.
- Probed: batch on in "All", then "My week" in the board layout: batch bar, no checkbox, and no "Exit batch" button in the header. The same in Goals.
- Fix: hide the bar in Goals and in the board layout (keeps the per-view selections of TR "Batch selection per view"), and add both to the spec.

**C-12 "Waiting for" was left out of batch mode and shows dead controls**
Kind: missing-action / spec-vs-code. Clear for batch, decision for the buttons. S.
- TR "Select all tasks of a card" (l.926): "the header of every card that shows task rows". TR "Selection count chips" (l.697) says "a card". `WaitingBoard.svelte:41-51` has neither `SelectAll` nor `BatchChip`, while "Batch" is offered. The parentheses in TR l.929 and l.614 (sections with a selection) also omit "Waiting for".
- The sort button and "Hide completed" are shown (`Header.svelte:298-306,359-369`), though the board lists open tasks only, in waiting order. MV "Header" and "Hide completed tasks" (l.274-277) do not mention the section. Options: hide both buttons and the commands there (recommended, as "Schedule" hides sort), or keep them because "Hide completed" is shared with the other task boards.

**C-13 The search box of "Goals" shares its text with the task boards**
Kind: bug. Decision, S.
- `Header.svelte:424` and `GoalBoard.svelte:24` use `ctx.query` as plain text; task boards read it as a query. Going from "All" with `is:important` to "Goals" leaves the box filled and hides every goal (probed: the value is kept).
- With goals present and no match the board is blank: `GoalBoard.svelte:40` has an empty state only for "no goals at all". Going back, a goal search filters the tasks.
- Options: (a) recommended: a query of its own, as Memos and the history sections have, plus a "no matches" text; (b) keep it shared and only add the text.

**C-14 No search on phones in "Memos"**
Kind: missing-action. Clear, S.
- `src/styles/_controls.scss:198-201` hides the search box in the phone header until it is opened with the search button; `Header.svelte:412-413` renders no such button for Memos (probed: the header has only the menu button). Goals and the history sections have one.
- `mobile` "Phone layout" (l.11): single-row header "with a menu button, a search" button and `⋯`. Fix: render the same button for Memos.

**C-15 Batch and "Hide completed" commands act in "Recently deleted" and "Activity"**
Kind: spec-vs-code. Clear, S.
- CM "View commands" (l.174): "A command whose control the shown section does not have SHALL NOT be available". `actions.ts:45-54` does not exclude the history sections. Probed: both commands run in "Recently deleted"; batch mode turns on without any sign.
- Fix: `isHistorySection` in both functions; add the sections to CM l.175-176.

**C-16 The specs of the newest sections would remove the ones before them**
Kind: docs. Clear, S.
- The open changes `recently-deleted-tasks` and `activity-log` (code merged, specs not) carry MODIFIED copies of MV "Sections", "Header", "Header search and toggles" and SB "Section entries", "Section counts" written before "Waiting for" and "Goals". Example: "Tasks - "All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Recently deleted"". Archiving them as they are would delete "Waiting for", "Goals", the tags and lists buttons and "actionable" from the main specs.
- Neither change has a delta for `commands`: "Section cycling" (l.216) does not say that both sections are left out of the cycle, which the code does (`sections.ts`, `adjacentSection`), nor do "View commands" or "Search tasks".
- Fix: rebase the deltas before archiving, add a `commands` delta.

**C-17 No command opens "Waiting for" or "Goals"**
Kind: missing-action. Clear, S.
- Every other section that can be a default view has one (`main.ts:297-303`, `commands.ts:129-131`; CM table l.20-31, MV "Opening the view" l.11). `lat.md` gives no reason. "Recently deleted" and "Activity" have none either; decide with them.
- Fix: `open-waiting`, `open-goals`, plus the table in CM.

**C-18 CM contradicts PB and the code on "Switch between list and board layout"**
Kind: spec-vs-spec. Clear, S.
- CM l.176: not available "outside "All"". The code offers it in "My day" and "My week" too (`commands.ts:189`), and the tooltip of their layout button names its hotkey. Fix CM l.172-177 and the list of named controls in MV "Shortcuts in tooltips" (l.970).

**C-19 "All" in the list layout is blank when nothing matches**
Kind: visual. Clear, S.
- `ListBoard.svelte:34,61-63`: lists without matches are hidden and the only empty state is "no pinned lists". Probed: search `zzz`: nothing at all on the board. LB l.30 requires hiding the lists and is silent on the rest.
- "Unscheduled" then says "No unscheduled tasks" (`UndatedBoard.svelte:85`), and "Waiting for" explains how to mark a task (`WaitingBoard.svelte:59`), although there are such tasks and only a filter hides them. "Recently deleted" and "Activity" do it right with `history.noMatches`.
- Fix: one "No matching tasks" state for these three boards.

### Low

**C-20 "All day / no time" in Schedule: count, `+` and drop**
Kind: spec-vs-code / missing-action. Count clear, rest decision. S.
- `ScheduleBoard.svelte:196` shows `data.allDay.length`, completed tasks included; every other card counts open tasks.
- A timed task cannot be dropped on the area to lose its time, which the timeline's strip allows (PB "Timeline drops"); the area has no `+`. Recommended: add the drop.

**C-21 The "Schedule" badge leaves out overdue timed tasks the board shows on today**
Kind: spec-vs-spec. Decision, S.
- `rail.ts:95` against `ScheduleBoard.svelte:66`; probed: no badge, one event. SB l.50 says "open tasks on today with a time", while PB "Tasks on a day" puts overdue tasks on today. Recommended: count them. With auto-postpone on (the default) only blocked, waiting and shelved tasks are affected.

**C-22 A quick filter loses its highlight when a tag is added but keeps filtering**
Kind: visual / spec-vs-spec. Decision, S.
- `FilterBar.svelte:97`: `is-active` needs `!ctx.filters.length`, so "Urgent" plus `#x` shows only `#x` as active. The other way round, a quick filter clears the tag (LB l.143 "choosing one SHALL clear the tag filter") and also list and goal filters, which the spec does not say. MV "Removing all filters" assumes that both can be active.
- Options: highlight the quick filter whenever it applies (recommended, except "All"), or let the two exclude each other both ways.

**C-23 "Today" means two things**
Kind: spec-vs-spec. Decision, S.
- LB "Quick filters" (l.140): tasks covering today, without overdue ones (`filters.ts:163`). Matrix (`matrix-board` l.96): "on today or overdue and open". The planning boards agree with the Matrix. Recommended: include overdue tasks in the quick filter.

**C-24 "Reset" and the filter icon do nearly the same in the Matrix**
Kind: naming. Decision, S. `QuadFilterBar.svelte:68-75` clears all but the search, `clearAllFilters` clears the search too. Both sit in one bar. Options: drop "Reset", or leave as is.

**C-25 Mixed boards other than My day, My week and My month never name a task's list**
Kind: missing-action. Decision, S-M.
- `context.svelte.ts:564` and `actions.ts:138`; MV l.160 and l.461 specify it. Matrix, Schedule's all-day rows, Recurring, "Waiting for" and the kanban "All" column mix lists as well, so neither the name nor the click to filter by it exists there. The recorded reason (`lat.md/view.md:283`) only restates the rule. Recommended: offer it on Matrix, Recurring and "Waiting for".

**C-26 The lists button has a different icon than specified**
Kind: spec-vs-code. Clear, S.
- MV l.160: "the lists button (`list`...)"; `Header.svelte:398` uses `folder`, `actions.ts:363` uses `list` in the phone menu. The rows use a folder icon, so change spec and menu. The phone menu's "Hide completed" uses `eye` (`actions.ts:342`), the header a checkbox.

**C-27 Headings of "Unscheduled" behave unlike the same lists in "All"**
Kind: missing-action. Decision, S.
- `UndatedBoard.svelte:55-79`: the icon does not open "List appearance", the group does not collapse, there is no `+` (the menu has "New task"). LB "List layout" (l.26) gives all three to list sections. Recommended: icon and `+`; collapse is optional.
- Only here the `⋯` has a tooltip (l.72); `ListBoard.svelte:92-99` and `KanbanBoard.svelte:87-94` have none. Clear, S.

**C-28 Headings of the timeline miss "Paste" and `⋯`**
Kind: missing-action. Decision, S.
- `TimelineBoard.svelte:137` opens a menu with only "New task", which the visible `+` covers. MV l.933 and task-clipboard l.183 promise "Paste" for "day cards"; it is unclear whether a column is one. As in the reason for "Paste entries get menu buttons on day cards and quadrants", an empty day of the timeline cannot be pasted into without switching the layout. Planned time, progress bar and "Day complete" are missing there too, without a statement in the spec.

**C-29 "My week" has no report button**
Kind: missing-action. Decision, S. "My day" and "My month" have "Report" in the header and the phone menu; the weekly report exists only as a command and in "Statistics" (`StatsBoard.svelte:51`), though `copyWeeklyReport` is ready. It always reports the current week, so a button must take the shown week or be hidden on others (then M).

**C-30 Cards of "My week" cannot be collapsed**
Kind: missing-action. Decision, S. PB "Day cards" (l.122) names "My day" only; the Today panel, the shelf and list sections collapse. Seven cards make it more useful here.

**C-31 My day and My week share one day offset**
Kind: bug / decision. S.
- `actions.ts:158` and `context.svelte.ts:120`: one `planOffset` in days. Going › once in "My week" makes "My day" start seven days later; › in "My day" can move "My week" to the next week. "Schedule" and "My month" keep positions of their own. PB "My week" (l.273) speaks of "‹ and › by a week, reset by "This week"" only. Not recorded in `lat.md/`. Options: separate offsets, or specify the coupling.

**C-32 The `+` button and N use today although another day is shown**
Kind: spec-vs-spec. Decision, S. MV "Context defaults" (l.766): "today's date in "My day" and "Schedule", the selected day in "My month"". `context.svelte.ts:344-346`. With "Schedule" on Friday, `+` adds to today, while a slot click and "Paste" (task-clipboard l.191, "the shown day") use Friday. `clipboard.ts:133` therefore has a rule of its own. Recommended: the shown (first) day.

**C-33 Planned time ignores search, filters and context, the number next to it does not**
Kind: spec-vs-spec. Decision, S. `DayBoard.svelte:116`, `WeekBoard.svelte:46` against PB l.508, which is silent; `contexts` "Chosen context narrows every board" at least covers the context. The Today panel shows no planned time.

**C-34 Shelved tasks can be dragged out of the shelf but not onto it**
Kind: missing-action. Decision, S-M. `ShelfCard.svelte:36` has no drop target; shelving works by menu and batch bar only. The card exists only while something is shelved, which limits a drop to later tasks. Coordinate with PR 118.

**C-35 The done list differs between "My day" and the Today panel**
Kind: spec-vs-code / visual. Decision, S.
- The panel lists completed tasks as task rows (circle reopens, menu); `DayBoard.svelte:213-231` lists plain items that only open the task.
- The bar appears in the panel when `total > 0`, in My day when anything is listed, also `0/0` with only a failed or continuing task (`DayBoard.svelte:119`). `today-panel` "Today panel progress" promises "the progress bar of "My day"".

**C-36 The status bar item hides on days that do have tasks**
Kind: spec-vs-code. Decision, S. `today.ts`, `statusBarText`: null when `total` is 0. The spec hides it "While today has no tasks". With only a continuing multi-day task the item is gone, and so is the next timed task. Options: show `0/0`, show the parts after it, or change the sentence to "nothing to count".

**C-37 "My month" and "Tasks on a day"**
Kind: spec-vs-spec. Clear (docs), S.
- PB l.11: "On today, open tasks with a date before today ... SHALL also appear", without naming boards; "My month day stream" (l.364) and `MonthBoard.svelte` list tasks on their date only. Name the boards.
- MV l.238: Manual uses `[order::n]` "in "My day" and "My week""; Schedule's all-day rows and the Today panel use it too, "My month" does not.
- A card whose only task failed reads "Free" above a listed row (`MonthBoard.svelte:108-113`).

**C-38 Search tooltips and Escape in the newer sections**
Kind: spec-vs-code. Clear, S.
- MV "Shortcuts in tooltips" (l.960): the search box and Undo name the user's hotkey. In Goals and the history sections `Header.svelte:296,420,424,426,434,438` pass no command; the search box of Memos has no tooltip at all.
- Escape clears `query` only (`keyboard.ts:50`), not `historyQuery` or `memoQuery`.
- "Search tasks" switches to "All" from Goals, which has a search, but focuses the history search in "Recently deleted" and "Activity", which have no task search (`commands.ts:141`). CM l.129 calls Goals a section without task search, so only the history sections need a line.

**C-39 Focus entries are missing from the phone menu of some sections**
Kind: spec-vs-code. Clear, S. `mobile` "Focus timer on phones" (l.186): "The `⋯` menu SHALL offer "Pause focus"". `actions.ts:264-277` returns before them in the history sections; Goals, Memos and Statistics have no `⋯`. The focus bar below the header still offers both, so narrowing the sentence to the task boards is enough.

**C-40 Lists in the specs that forgot boards or controls**
Kind: docs. Clear, S.
- MV "Hide completed tasks" (l.275): group of task boards without "Waiting for" (also in the delta of `search-query-language`).
- `inline-add-row` scenario "Other boards": without "Waiting for" and the board layout of My day and My week.
- `mobile` "Mobile overflow menu": without "Show deadline-only tasks" and "Paste" (both in `actions.ts:368-389`).
- MV "Header search and toggles" (l.156): "three icon buttons", without the deadline-only button and without Goals.
- `recurring-board` ("The search and "Hide completed" apply"), `unscheduled-board` ("The search applies") and PB "Shelved tasks card" ("filtered by the search and "Hide completed"") omit the tag, list, goal and context filters, which apply. Refer to one rule in MV instead.

## Covered by open proposals, not counted

- Add line in Matrix, Unscheduled, Recurring and My month: `inline-add-row-more-boards` (deferred).
- Batch scope switch: `batch-selection-scope-control` (deferred).
- "Recently deleted" and "Activity" missing in MV and SB: `recently-deleted-tasks`, `activity-log` (but see C-16).

## Minor notes, no action proposed

- A single list has no select-all checkbox because it has no card header. TR l.926 asks only for card headers, but selecting a whole list takes a Shift+click range. Could go into the batch bar together with `batch-selection-scope-control`.
- The Matrix mixes completed with open rows; the "Completed (n)" group is specified for the list boards, Unscheduled and Recurring only.
- Recurring keeps completed tasks hidden during a search. This is specified explicitly.
- "Waiting for" searches the waiting subtask itself, so "Matches in other views" can list the parent of a row it shows.

## Checked and consistent

- The chosen context: all boards, badges, panel, status bar.
- Unscheduled: badge, board and the matrix's "No date" use one function.
- "Postponed" means the same in quick filters and the Matrix.
- Today panel, My day card and status bar share `today.ts` for progress.
- Shelved tasks: left out of My day, My week and the panel; shown elsewhere as specified.
- Groups toggle: spec, header and phone menu list the same boards.
- Drop of a task on a day card, list section and quadrant sets what "Paste" there sets, according to the two specs.
- "Matches in other views": placement, paging, menu without shelving.
- `⋯` on Recurring columns: missing on purpose (MV l.933).
- Panel ignoring search and filters, subtasks in the "Waiting for" badge, badge of Goals: deliberate, in `decisions.md`.

## Not covered

- Printing: no board or spec has a print feature; only the Markdown reports were looked at.
- Real rendering, widths and touch: read from code and styles or probed in jsdom, not seen in Obsidian.
- Statistics' tabs, the memo editor and the goal cards beyond header, search and empty state.
- `task-lists` beyond renaming, `task-operations` and drop hints (other reviewers); `settings` beyond section names.
- Chinese texts.
