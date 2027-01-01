---
type: Concept
openspec: [task-statuses, what-now, recently-deleted, activity-log, main-view, commands, sidebar, list-boards, planning-boards, inline-add-row, matrix-board, unscheduled-board, recurring-board, task-rows, task-detail, mobile, statistics-and-reports, memos, contexts, usage-hints, today-panel, status-bar, task-dependencies, waiting-for, focus-timer, task-links, calendar-events, templates]
---
# The Quiet Tasks view

The single Obsidian tab where the user works with tasks and memos: a sidebar, a header and one board at a time, with a detail drawer over it.

The view only presents and edits what is in the list files; closing it loses nothing but session state such as collapsed sections. See [[architecture#View]].

## Quiet Tasks view

The plugin's one workspace tab, opened from the ribbon or a command ("Open task panel" or one per section, Unscheduled, Recurring and Memos included). There is never more than one: opening it again reveals the existing tab and focuses it.

On opening it loads the lists and shows the default section. Sections are keyed by their readable names (`all`, `matrix`, `schedule`, `unscheduled`, `recurring`, `memos`, `day`, `week`, `month`, `goals`, `stats`, and `single-list` for one list), listed in [[packages/plugin/src/view/sections.ts#SECTIONS]]; see [[decisions#Readable section names]]. It redraws after every change and on the plugin's day change, keeping scroll positions and focus; auto-postpone runs in the plugin. See [[architecture#Plugin entry]].

- defines:: [[openspec:main-view#Opening the view]]
- defines:: [[openspec:main-view#Day rollover]]
- defines:: [[openspec:main-view#Stable scroll and focus]]
- defines:: [[openspec:main-view#Saving pending edits when leaving]]

## Section

One of the view's pages, chosen in the sidebar. Most sections are boards that show tasks; "Memos", "Goals", "Statistics", "Recently deleted" and "Activity" are not task boards.

The sidebar groups them: Tasks ("All", "Matrix", "Schedule", "Unscheduled", "Recurring"), Notes ("Memos"), Planning ("My day", "My week", "My month") and Insights ("Statistics", "Goals"), plus one section per list. "Activity" (an icon button at the bottom of the sidebar) shows the history files in two views, "Changes" and "Recently deleted", and cannot be the default view. "Goals" shows goal cards ([[goals#Goals section]]) and opens the drawer of a task listed on a card.

- defines:: [[openspec:main-view#Sections]]

### Board

A section that shows tasks as rows, grouped in a way of its own. Boards share the sort mode, search, tag filter, task rows and the detail drawer.

Every board with one column is at most 820 pixels wide (`$board-max` in `_breakpoints.scss`), so the left edge stays in place when switching between them; "Statistics" gets 1040 pixels for its grid of cards, and boards with columns side by side the full width.

- defines:: [[openspec:main-view#Width of the boards]]
- defines:: [[openspec:task-rows#Row content]]

### List boards

"All" (one section or kanban column per list) and the single-list section. They have quick filters, tag pills, a "Completed (n)" group per list and drop targets for manual order.

"All" and each list have their own layout, List, Board (kanban) or Matrix. The header's layout button shows the current one and goes to the next on a click ([[packages/plugin/src/view/header/actions.ts#toggleBoardLayout]], [[packages/plugin/src/view/header/actions.ts#setBoardLayout]]). In the List and the Board layout a grouping button next to it switches between "By list" (the sections and the board below) and "By status" ([[packages/plugin/src/view/header/actions.ts#setGrouping]]; [[packages/plugin/src/view/context.svelte.ts#QxViewContext#grouping]]). Each layout keeps its own grouping. The List layouts start by list, the Board of "All" by list and a list's Board by status ([[decisions#A grouping per layout]]). A list's Board grouped by list shows only its own column (`KanbanBoard.svelte` with `list`). The choices of "All" are in the settings (`boardLayout`, `allListGrouping`, `allBoardGrouping`), a list's in the settings or its frontmatter ([[data-model#List#List appearance]]). `Body.svelte` picks the board from the layout and the grouping.

In the list layout of "All", a list with no task left to show is hidden while a context or "Unassigned" is chosen, or a search, tag, list or quick filter other than "All" and "Favorites" is active (`packages/plugin/src/view/boards/ListBoard.svelte`); otherwise its section stays, with only "Add task".

- defines:: [[openspec:list-boards#Layout switch]]
- defines:: [[openspec:list-boards#List layout]]
- defines:: [[openspec:list-boards#Kanban layout]]
- defines:: [[openspec:list-boards#Single list]]
- defines:: [[openspec:list-boards#Quick filters]]
- defines:: [[openspec:list-boards#Completed tasks in a group]]
- defines:: [[openspec:list-boards#Grouping choice]]
- defines:: [[openspec:list-boards#Storing layout and grouping]]

#### Status groups and the Matrix layout

Grouped by status, `ColumnBoard.svelte` shows the tasks of "All" or of the shown list by status type: columns in the Board layout, collapsible sections in the List layout.

It has neither an "All" nor a "New list" column; the List layout passes `stacked`.

The groups are "To do" (types Open and Unknown), "In progress", "Waiting", "Other" (only while it holds tasks) and "Done" (Completed and Failed), each with its name, a count (its open tasks; for "Done" the tasks it holds) and `+` ([[packages/plugin/src/view/boards/columns.ts#statusColumns]]). A drop on a group gives the first status of its type, "Done" completes, and a task already in the group keeps its status; a drop on a row also places the task before it if both are in one list ([[packages/plugin/src/view/host.svelte.ts#RowDrop]]). "Done" shows its tasks newest first, 20 at a time with "Load more", whatever "Hide completed" says, and the header hides that control while grouped by status ([[decisions#Done ignores Hide completed]]). `+` opens "New task" with the group's status, or "Create as done". On phones the columns stack and nothing can be dragged; the status menu sets the status.

The Matrix layout shows `QuadrantBoard.svelte` with the matrix filters, of all lists in "All" and of the shown list only in a list, which also hides the list filter and adds new tasks to that list ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#matrixShown]], [[packages/plugin/src/view/context.svelte.ts#QxViewContext#matrixList]]). The keys, the clipboard and the filters treat it as the "Matrix" section.

- defines:: [[openspec:list-boards#Status groups]]
- defines:: [[openspec:list-boards#Matrix layout]]
- defines:: [[openspec:main-view#Hide completed tasks]]

#### Group headers

Headers shown between the task rows of a list board or a planning board's day card by context, by list or by the grouping rules, as chosen with the header button "Groups".

By context, a task belongs to the first context in the manual order that it is in, and by the rules, to the first enabled one whose `#tag` it has. By list, cards that hold the tasks of one list only show no headers, since they would repeat the card's title ([[packages/plugin/src/view/host.svelte.ts#TaskHost#rowGrouper]]).

A header goes before every row whose group differs from the row above, so the same header can appear several times; rows in no group after a group get "Other", or "Unassigned" when grouped by context. The matching and the header placement are in [[packages/shared/task-views/src/grouping.ts#groupRows]]; `TaskGroup.svelte` renders them in the list boards and `DayRows.svelte` in the day cards of "My day", "My week" and "My month". The button always has Lucide's `group` icon; a click goes to the next grouping and names it in a notice ([[decisions#Notice names the grouping after a click]]), and its menu offers all four, each with its own icon ([[packages/plugin/src/view/header/actions.ts#addTaskGroupingItems]], [[decisions#Groups button cycles through groupings]]). It is hidden where no rows are grouped ("Schedule", "Matrix", memos, statistics); [[packages/plugin/src/view/header/actions.ts#hasTaskGroups]] decides.

- defines:: [[openspec:list-boards#Grouping rules]]
- defines:: [[openspec:list-boards#Group headers in a task group]]
- defines:: [[openspec:list-boards#Groups button]]
- defines:: [[openspec:list-boards#Grouping by context or list]]
- defines:: [[openspec:planning-boards#Group headers in a day card]]
- defines:: [[openspec:planning-boards#Day progress bar]]
- defines:: [[openspec:planning-boards#Day complete]]
- defines:: [[openspec:planning-boards#Days off]]
- defines:: [[openspec:planning-boards#Streak at risk]]
- defines:: [[openspec:planning-boards#Daily goal ring]]
- defines:: [[openspec:planning-boards#Goal days in the heatmap]]

The first card of "My day" has a progress bar of its day. Its total leaves out failed, blocked and waiting tasks and open multi-day tasks that continue after the day ([[decisions#Day progress leaves out what cannot be finished today]]), while the number in the heading, the same as the badge of "My day", counts all open tasks ([[decisions#The number of a day counts all open tasks]]), and it follows the filters like every count on a board.

Today's card can carry three quiet additions from the settings page "Planning, focus & motivation", all looking at the whole day whatever is filtered or chosen: the line "Day complete · N done" at the top of its body while nothing that ends today is open and something is done ([[decisions#A finished day is derived, not stored]]); from 18:00 the line "N-day streak · complete a task today to keep it" while a streak of 3 days or more would end without a completion today; and with a daily goal, a ring next to the open count that closes with a check mark at the goal ([[decisions#Daily goal as a number of completions]]). "My month" marks the days that reached the goal with a dot on top of the unchanged heatmap shading. Day-off tasks ([[data-model#Task dates#Day off]]) are shown as rows but count in none of these figures.

#### Timeline layout

"My day" and "My week" each have a list layout (the day cards) and a board layout, the timeline: the same days as columns, an "All day" strip and one row per hour from 07:00 to 23:00.

The header's layout switch chooses between them per board (`dayLayout`, `weekLayout`, see [[settings#Settings#View preferences]]); date navigation and day spans keep their meaning. `TimelineBoard.svelte` renders one CSS grid shared by both boards; [[packages/plugin/src/view/boards/timeline.ts#buildTimeline]] places the tasks of each day into bars, chips and hours (hours by [[packages/plugin/src/view/boards/timeline.ts#placeInHours]]; "Schedule" keeps its own placement, which also lays out the "Fit my day" blocks). Untimed multi-day tasks are bars across their columns, the strip shows three chips per day before "+n more", and today's column has a line at the current minute, moved by the view's minute tick (`ctx.clock`). Hour cells, strip days and day headings are drop targets ([[packages/plugin/src/view/task/cardDrops.ts#timelineDropTarget]]) that call [[packages/shared/task-store/src/store.ts#TaskStore#dropInTimeline]]. Bars lie over the strip's days, so while a task is dragged they let the pointer through (`.is-task-dragged`, set right after `dragstart`, since a dragged element that stops taking the pointer during it ends the drag). The shelf card and "Matches in other views" stay below the grid. See [[decisions#Timeline as the board layout of My day and My week]].

- defines:: [[openspec:planning-boards#Planning board layouts]]
- defines:: [[openspec:planning-boards#Timeline columns]]
- defines:: [[openspec:planning-boards#All-day strip]]
- defines:: [[openspec:planning-boards#Multi-day bars]]
- defines:: [[openspec:planning-boards#Timeline hours]]
- defines:: [[openspec:planning-boards#Current time in the timeline]]
- defines:: [[openspec:planning-boards#Timeline clicks]]
- defines:: [[openspec:planning-boards#Task menu in the timeline]]
- defines:: [[openspec:planning-boards#Timeline drops]]
- defines:: [[openspec:planning-boards#Dropping a multi-day task in the timeline]]
- defines:: [[openspec:planning-boards#Shelf in the board layout]]
- defines:: [[openspec:planning-boards#Timeline in narrow panes]]

Why headers never reorder tasks: [[decisions#Group headers follow the row order]].

### Planning boards

The date-based boards: "My day" (1, 3 or 7 day cards, then the [[data-model#Shelf]]), "My week" (Monday to Sunday, then the shelf), "My month" (completion heatmap and day stream) and "Schedule" (one day as an hourly timeline).

Which task shows on which day follows one rule for all of them, including multi-day, overdue and completed tasks: a completed one is on its planned days and on its completion day, in areas that say which ([[decisions#Closed tasks show on their planned day and their completion day]]). Days, cards, hour slots and "All day / no time" of "Schedule" are drop targets that reschedule.

Each board keeps the day, week or month it was moved to and its own collapsed day cards; "My day" can collapse the cards after the first, "My week" all seven.

In the heatmap of "My month", the day under the pointer gets a tint over its shade and a bolder number (weight 700 instead of 600). It does not grow: its number would change size and place, and the selected day's ring would touch the next day.

"Schedule" also lists the shelved tasks of its day, with the shelf icon ([[decisions#Shelved tasks stay in Schedule]]). Its line at the current minute and that of the timeline share one style: in front of the tasks and half transparent, so it is seen across a task without hiding its title.

The timed tasks of "Schedule" act like the events of the timeline: task menu on right-click, long-press and their `⋯` button, a mark on the selected one, and ↑ / ↓ step through the untimed rows and then the events (`navigableTasks` in [[packages/plugin/src/view/keyboard.ts]]).

- defines:: [[openspec:planning-boards#Tasks on a day]]
- defines:: [[openspec:planning-boards#My day]]
- defines:: [[openspec:planning-boards#Shelved tasks card]]
- defines:: [[openspec:planning-boards#My week]]
- defines:: [[openspec:planning-boards#Shown day of each board]]
- defines:: [[openspec:planning-boards#Day cards]]
- defines:: [[openspec:planning-boards#Scrolling to today]]
- defines:: [[openspec:planning-boards#My month heatmap]]
- defines:: [[openspec:planning-boards#Schedule timeline]]
- defines:: [[openspec:planning-boards#Shelved tasks in the schedule]]
- defines:: [[openspec:planning-boards#Current time in the schedule]]
- defines:: [[openspec:planning-boards#Schedule interactions]]
- defines:: [[openspec:planning-boards#Task menu of a schedule event]]
- defines:: [[openspec:planning-boards#Group headers in a day card]]
- defines:: [[openspec:planning-boards#Completed tasks of a day]]

#### Fit my day

The button in the head of "Schedule"'s "All day / no time" proposes times for the shown day's open tasks without a time (and those with a [[data-model#Task dates#Proposed time]], as "Re-fit") and opens a preview; nothing is written until "Apply".

The placement is first fit in the board's sort order ([[decisions#The sort mode steers the timetable]], [[decisions#First fit for the timetable]]): [[packages/plugin/src/features/planning/planning.ts#placeTasks]] takes the tasks with their lengths, the busy time of the fixed tasks, the working periods, the break and the earliest start, and returns a start per task and the tasks that did not fit. It is pure, so events from a feed would only change what is passed in. A block is as long as its task still needs, and a fixed task is busy for its whole planned length ([[decisions#Timetable lengths from the estimate]]). The settings come from [[packages/plugin/src/features/planning/planning.ts#planningOptions]] ([[settings#Settings#Day planning]]).

Shelved, blocked and waiting tasks are left out ([[decisions#Blocked and waiting tasks are not planned]]).

The preview is view state (`ctx.timetable`: the day, the earliest start and the user's moves and removals), not a saved plan. `packages/plugin/src/view/boards/timetable.ts` computes the proposal from the current lists every time they change, so a file edited meanwhile is planned again with the user's moves kept ([[constraints#Vault files change outside the plugin]]). Another day or section closes it. Blocks are dashed, in the row of their start hour, with their range as text; a menu on each block ("Earlier", "Later", "Morning", "Afternoon", "Not today") does everything dragging does, and a tap opens it on touch devices ([[constraints#Touch devices and small screens]]). Outside a preview, events with a proposed time get the same dashed outline.

- defines:: [[openspec:planning-boards#Fit my day button]]
- defines:: [[openspec:planning-boards#Timetable placement rule]]
- defines:: [[openspec:planning-boards#Timetable preview]]
- defines:: [[openspec:planning-boards#Adjusting the timetable preview]]
- defines:: [[openspec:planning-boards#Tasks that did not fit]]
- defines:: [[openspec:planning-boards#Events with a proposed time]]

#### Calendar events on the boards

While a feed exists and the events button is on, the planning boards show the [[data-model#Calendar feed#Calendar event]]s of their days next to the tasks, read-only, in the feed's color with a calendar icon and no checkbox.

"Schedule" puts all-day events at the top of "All day / no time" and a timed event in the row of its start hour ([[decisions#An event sits in the row of its start hour]]); the day cards of "My day" and "My week" and the stream cards of "My month" show one line under the header ("3 events · 09:30 Standup · …") that expands to a row per event; the timeline layout of "My day" and "My week" shows them in its hour cells and all-day strip. Days with events only get a stream card in "My month", whose calendar stays tasks-only.

A click opens a details panel (`packages/plugin/src/view/calendar/EventDetails.svelte`) with "Create task", which opens "New task" with "Prepare for …", the event's day and its start time. The panel is `position: fixed`, so it measures where its containing block starts and subtracts that ([[constraints#Fixed overlays are not placed against the window]]). Events cannot be dragged, selected or dropped on. Boards read them through [[packages/plugin/src/view/calendar/events.ts#boardEvents]], which also applies the search ([[decisions#The search filters events, tag and list filters do not]]).

- defines:: [[openspec:calendar-events#Event appearance]]
- defines:: [[openspec:calendar-events#Events in Schedule]]
- defines:: [[openspec:calendar-events#Events in day cards]]
- defines:: [[openspec:calendar-events#Events in My month]]
- defines:: [[openspec:calendar-events#Event details]]
- defines:: [[openspec:calendar-events#Task from an event]]
- defines:: [[openspec:calendar-events#Searching events]]
- defines:: [[openspec:planning-boards#My month day stream]]

### Matrix

The Eisenhower board: top-level tasks of all lists in four quadrants by their important and urgent flags, with its own filter bar (list, tag, date) and a zoom into one quadrant.

- defines:: [[openspec:matrix-board#Quadrants]]
- defines:: [[openspec:matrix-board#Matrix filters]]
- defines:: [[openspec:matrix-board#Zooming a quadrant]]
- defines:: [[openspec:matrix-board#Dated and undated filter]]

Alt+↑ and Alt+↓ move the selected task to the next or previous quadrant here, one quadrant per key press ([[decisions#Alt+↑/↓ change the quadrant in the matrix]]). Each quadrant header has a `⋯` button whose menu offers "New task", "Paste tasks from clipboard" and "Select all".

Quadrant titles stay on one line and end in "…" when the header is too narrow, so the count and buttons stay visible. In batch mode the "select all" checkbox takes the place of the number Ⅰ–Ⅳ, grayed out and disabled in an empty quadrant.

### Unscheduled

The board for triage: top-level tasks with neither a date, a start date nor a deadline, grouped by list.

A group has the same heading as a list's section in "All" (`ListSectionHead.svelte`): it collapses, its icon opens "Edit list", `+` adds a task to the list, here without a date. The collapsed groups are kept per board.

The header's toggle "Show deadline-only tasks" (calendar-clock icon, also in the phone's ⋯ menu) adds the tasks with only a deadline to their lists' groups, with their deadline mark. It is off by default, saved as a view preference, and leaves the sidebar count alone ([[decisions#Deadline-only tasks sit on their deadline]]).

- defines:: [[openspec:unscheduled-board#Unscheduled board]]
- defines:: [[openspec:unscheduled-board#Dragging in Unscheduled]]

### Recurring

The board of repeating tasks, in columns by their rule: every day, weekday, week, month, year, and "Custom" for everything else.

- defines:: [[openspec:recurring-board#Recurring board]]
- defines:: [[openspec:recurring-board#Dragging in Recurring]]

### Waiting for

The board of tasks that wait for people: one card per person, "Alice · 3 tasks · oldest 9 days", the longest waiting first; a card lists its tasks as rows in the current sort mode.

A task waiting for two people is in both cards. Waiting subtasks are listed too, with their task's title in the meta, and counted in the sidebar ([[decisions#Waiting for counts subtasks]]). The heading of a person with a note links to it. The chosen context and the list and tag filters apply through the top-level task, the search to the waiting task itself, with `is:(…)` on its top-level task. On phones the cards stack in one column like the other single-column boards.

With "Hide completed" off, completed tasks that still name the person follow in a "Completed (n)" group ([[decisions#Waiting for follows the sort mode]]); the rows are a task group like those of the list boards.

In batch mode each heading has the "select all" checkbox and the count of selected tasks, like every other card.

- defines:: [[openspec:waiting-for#Waiting for board]]
- defines:: [[openspec:waiting-for#Order and completed tasks in Waiting for]]
- defines:: [[openspec:waiting-for#Waiting for board on phones]]
- defines:: [[openspec:waiting-for#Dragging in Waiting for]]

### Memos

The section that edits memos: a category column, a memo list and an editor that saves 600 ms after typing stops, with a read-only preview.

- defines:: [[openspec:memos#Memo list]]
- defines:: [[openspec:memos#Editing memos]]
- defines:: [[openspec:memos#Preview]]
- defines:: [[openspec:memos#Memo menu]]

A memo's menu (right-click, `⋯` on hover or focus, long press) and the editor's controls share their actions in `packages/plugin/src/view/boards/memo.ts`; each saves the open memo first.

### Statistics

A read-only dashboard: KPI cards and open tasks per quadrant for the present, then one chosen period with its summary, a chart or year heatmap, "Completed by" and the completed log.

The period is a week, month, quarter, year or custom range, the current month until another is chosen ([[decisions#Calendar periods in statistics]]). The chart has a bar per day, week or month; a year is a heatmap with a "Months" and a "Weeks" layout. "Completed by" has the tabs "Lists", "Tags", "Contexts" (while there are contexts) and "Weekdays". The tag, list and goal filters of the task boards apply to every figure ([[decisions#Shared filters apply to statistics]]); list and tag rows set them, context rows choose the context ([[decisions#Context rows choose the context]]), bars, heatmap days and weekday rows narrow the log ([[decisions#Chart selections narrow the log only]]), and a task in the log opens in the detail drawer. All figures count top-level tasks only, each completed task on its [[decisions#One completion day for every figure|completion day]].

- defines:: [[openspec:statistics-and-reports#KPI cards]]
- defines:: [[openspec:statistics-and-reports#Trend chart]]

### Recently deleted

The kept tasks of the [[data-model#Deleted tasks file]], grouped by day of deletion, newest first, each row with "Restore" and "Delete forever".

A row shows the title, its date, its list in the list's color (plain when the list is gone), its number of subtasks, a subtask's parent and the days left.

Rows are read-only: no checkbox, no drag and drop, no drawer. Their menu (`⋯` button, right-click or long-press) adds "Restore to list". The search box filters by title, and an empty section names the retention period. The view reads the file when "Activity" is shown and after every store update ([[decisions#History files read on demand]]). Code: `DeletedBoard.svelte`, [[packages/plugin/src/view/history.ts]].

- defines:: [[openspec:recently-deleted#Recently deleted section]]

### Activity

The [[data-model#Activity log]], grouped by day, newest first: each entry's time, a translated sentence ("Completed "Send invoice"", "Moved 12 tasks to Work") and its list. Batch entries are collapsed and expand to their tasks with their values before and after.

The log is the view "Changes"; the switch at the start of the header changes to [[view#Section#Recently deleted]]. Inside, the two stay sections of their own (`activity` and `deleted`), so each keeps its command, buttons and search; [[packages/plugin/src/view/sections.ts#sectionEntry]] gives both the title and sidebar button of "Activity". [[packages/plugin/src/view/context.svelte.ts#QxViewContext#loadHistory]] reads both files, so switching shows no empty view first. Each button's tooltip comes from [[packages/plugin/src/view/history.ts#historyViewTooltip]]; the one of "Recently deleted" names the period of "Keep deleted tasks". See [[decisions#Recently deleted as a view of Activity]].

Clicking a title opens the task in the detail drawer if its list still holds a task with that title; a deleted task's entry opens "Recently deleted". Date, status and list changes offer "Revert". The search box finds entries by their text and by their tasks' titles. Code: `ActivityBoard.svelte`, [[packages/shared/task-store/src/history/describe.ts#describeEntry]].

- defines:: [[openspec:activity-log#Activity section]]
- defines:: [[openspec:activity-log#Views of Activity]]
- defines:: [[openspec:activity-log#Opening a task from the log]]
- defines:: [[openspec:statistics-and-reports#Statistics period]]
- defines:: [[openspec:statistics-and-reports#Period summary]]
- defines:: [[openspec:statistics-and-reports#Year heatmap]]
- defines:: [[openspec:statistics-and-reports#Completed by tags and weekdays]]
- defines:: [[openspec:statistics-and-reports#Completed by contexts]]
- defines:: [[openspec:statistics-and-reports#Completed log]]
- defines:: [[openspec:statistics-and-reports#Statistics filters]]
- defines:: [[openspec:statistics-and-reports#Log selection]]
- defines:: [[openspec:statistics-and-reports#Opening a task from the completed log]]
- defines:: [[openspec:statistics-and-reports#Streak and open tasks cards]]
- defines:: [[openspec:statistics-and-reports#Rest in the streak]]
- defines:: [[openspec:statistics-and-reports#Personal records]]
- defines:: [[openspec:statistics-and-reports#Goal streak]]

The streak skips rest days, days off and, if allowed, one missed day a week, with no limit in days ([[decisions#Streak rest as a rule over days]]). Its card names a resting day or this week's bridged day, or the goal streak while a daily goal is set. Below the cards, "Longest streak: N days · Best day: M" gives the personal records by the same rules. [[packages/shared/task-views/src/stats.ts#computeStats]] works them out with [[packages/shared/task-views/src/stats.ts#streakFrom]] and [[packages/shared/task-views/src/stats.ts#longestStreak]].

## Sidebar

The left column of the view: the sections with their open-task counts, then "My contexts", "My favorites", "My lists" and "Tags", each collapsible; lists and tags are searchable. Lists and tags can be shown as trees by `/`.

The last row stays visible while the sidebar scrolls. It holds two icon buttons: "Activity", which is marked while either of its views is shown, and the gear, which opens the settings. A section whose `group` is null in [[packages/plugin/src/view/sections.ts#SECTIONS]] gets its button there instead of an entry under a heading; see [[decisions#Activity beside the gear]].

In tree display a parent path that no task uses as a tag is a group row with the number of open tasks below it, each counted once: a click anywhere on it collapses or expands the group, as on a folder row in "My lists". A click on a tag entry filters by that tag.

"Tags" and the tag chips of task rows leave out the tags hidden in the settings; both go through [[packages/plugin/src/view/host.svelte.ts#TaskHost#withoutHiddenTags]]. See [[settings#Settings#Hidden tags]].

Lists in the sidebar are drop targets for tasks and, in the manual order, can be dragged to reorder. Tags and "My day" take tasks too, and the entries of "My favorites" have an order of their own, changed by dragging them (`packages/plugin/src/view/rail/railDrag.ts`). A dropped list takes the place of the one under the pointer, so it lands after it when moved down; [[packages/plugin/src/view/task/dragDrop.ts#listDropSide]] tells which side the line goes on, for the entries here and for the sections and columns of "All". On phones the sidebar becomes a drawer.

A drag held over the heading of a group expands or collapses the group, if an entry of it could take the drag. One listener on the sidebar does this for all groups ([[packages/plugin/src/view/rail/holdToggle.ts#holdToggle]]); see [[decisions#Holding a drag toggles a sidebar group once]].

"My lists" and "Tags" each have a sort button after the tree display button (`packages/plugin/src/view/rail/RailSortButton.svelte`, shared with "My contexts"). "My lists" cycles manual, by name and by open task count, like the contexts; "Tags" has no manual order and switches between by name and by count. All three go through [[packages/shared/task-views/src/sidebarSort.ts#sortItems]]: ties keep the manual order, or go by name for tags. In tree display lists stay before folders and tags before groups, and each part is sorted: folders and groups by their own name, or by the open tasks below them. A folder simply adds up its lists, since a task is in one list only; a tag group counts the distinct tasks with any tag below it ([[packages/shared/task-store/src/store.ts#TaskStore#openTasksByTag]]), so a task tagged `#area/x #area/y` counts once for `area`.

A right-click or long press on the heading of "My contexts", "My lists" or "Tags" opens a menu ([[packages/plugin/src/view/rail/menus.ts#openRailGroupMenu]]) with "New context" or "New list", all sort orders below the header "Sort mode", and "View as tree". Buttons and menu share [[packages/plugin/src/view/rail/rail.ts#setRailSort]] and [[packages/plugin/src/view/rail/rail.ts#toggleRailTree]]. See [[decisions#Heading menus beside the heading buttons]].

A folder of "My lists" has a menu of its own ([[packages/plugin/src/view/rail/menus.ts#openFolderMenu]]) with "Add list", "Move folder", "Rename folder" and "Delete folder". The folder rows only exist because of the names of the lists in them, but the entries change the folder in the vault; see [[decisions#Folders are renamed in the vault]] and [[decisions#Deleting a folder spares other files]].

In the desktop layout the command "Toggle sidebar" hides the sidebar (saved as `sidebarHidden`) and gives its width to the board; a 12px handle at the view's left edge, "Show sidebar", brings it back, and the header fits itself to the width without the sidebar. In the phone layout the command opens and closes the drawer instead and the saved state has no effect, so a hidden sidebar can never leave a phone without navigation. The view context's `railDrawer`, set by the header's layout fit, tells the two layouts apart. See [[decisions#Sidebar hidden only by command]].

Every entry takes the keyboard focus. One listener on the sidebar ([[packages/plugin/src/view/rail/keys.ts#railKeys]]) moves the focus with `↑` and `↓`, opens with Enter and expands with Space by clicking the row or its arrow; the rows only carry `tabindex`, `role` and `aria-expanded`. See [[decisions#Sidebar entries are focusable rows]].

A list opened from outside the sidebar, such as with "Open list" in the menu of a list name, is scrolled into sight there ([[packages/plugin/src/view/rail/rail.ts#revealRailList]], called by the context's `showList()`). A click on an entry sets the list without `showList()`, so the sidebar never moves under the pointer. If neither "My favorites" nor "My lists" shows the list, "My lists" and the folders around it are expanded first (asked for by the user); the search is left alone.

Every row puts its icon in a slot of the list icons' width (17px), whether a section icon, a colored list or context icon, a folder or a tag's `#`, so all labels of the sidebar start at the same position. A name that is cut off is shown in full in a tooltip ([[packages/shared/ui-controls/src/attach.ts#cutOffTooltip]], measured when the pointer enters the row).

- defines:: [[openspec:sidebar#Section entries and counts]]
- defines:: [[openspec:sidebar#Section counts]]
- defines:: [[openspec:sidebar#Activity button]]
- defines:: [[openspec:sidebar#My lists]]
- defines:: [[openspec:sidebar#Reordering favorites]]
- defines:: [[openspec:sidebar#Dropping tasks on tags and My day]]
- defines:: [[openspec:sidebar#List tree display]]
- defines:: [[openspec:sidebar#Hidden tags]]
- defines:: [[openspec:sidebar#Tag tree display]]
- defines:: [[openspec:sidebar#List and tag sort order]]
- defines:: [[openspec:sidebar#Group heading menus]]
- defines:: [[openspec:sidebar#Folder menu]]
- defines:: [[openspec:sidebar#Collapsible groups]]
- defines:: [[openspec:sidebar#Expanding groups while dragging]]
- defines:: [[openspec:sidebar#Hiding the sidebar]]
- defines:: [[openspec:sidebar#Opened list in sight]]
- defines:: [[openspec:sidebar#Sidebar by keyboard]]
- defines:: [[openspec:sidebar#Names cut off in the sidebar]]

## Contexts

A context ("Work", "Home") is a named set of tags, listed under "My contexts" in the sidebar. Choosing one narrows every board, the sidebar counts and the statistics to the tasks in it.

A top-level task is in a context when it or a subtask has one of its tags, case ignored; a tag with "Include sub-tags" also covers the tags nested below it ([[packages/shared/task-query/src/contextTags.ts#inContext]], a module without imports that the search shares). The search reaches them with `context:Work` (a task, or a task with a subtask in it), whether or not a context is chosen; `-context:Work` hides the tasks in it themselves, and `-context-any:Work` also those with a subtask in it. A click on an entry chooses only that context, a second click or the `×` in the group heading clears the choice; Shift+click adds a context and Ctrl/Cmd+click hides one. The choice is kept in the settings: a task must be in one of the shown contexts and must not have a tag of a hidden one itself ([[packages/shared/task-views/src/contexts.ts#matchesChoice]]). The chosen context is checked first in [[packages/plugin/src/view/filters.ts#matchesFilters]], so it applies wherever the tag and list filters do, and by [[packages/plugin/src/view/searchMatches.svelte.ts#otherMatches]]; it is not one of `ctx.filters`, so "Remove all filters" and a click on a tag in a row leave it alone. Counts go through [[packages/plugin/src/view/host.svelte.ts#TaskHost#inActiveContext]] and [[packages/plugin/src/view/context.svelte.ts#QxViewContext#allTags]]; each context entry counts its own tasks, whichever is chosen.

While contexts exist, the group ends with "Unassigned", chosen like a context, for the top-level tasks in no context ([[packages/shared/task-views/src/contexts.ts#inNoContext]]). The choice is a set of [[packages/shared/task-views/src/contexts.ts#ContextFilter]], so a context may itself be called "Unassigned"; deleting the last context clears it.

The filter bar of "All" repeats the choice: after its tag pills come a pill per context and one for "Unassigned" (`packages/plugin/src/view/header/FilterBar.svelte`), so the context can be switched without the sidebar, which phones hide in a drawer.

Every other filter bar shows the choice as removable pills (`Work ×`, `-Home ×`) before the filter pills, so a board narrowed by contexts says so; clicking one takes that context out of the choice. "Memos", "Goals" and "Activity" are not narrowed and show none.

An entry's tooltip lists the context's tags, marking those that include their sub-tags ([[packages/shared/task-views/src/contexts.ts#contextTagsLabel]]); "Unassigned" explains itself in its tooltip. Its `inbox` icon is drawn like a context icon, in the neutral slate color, but opens nothing.

A sort button before the heading's `+` cycles the order between manual, by name and by open task count ([[packages/shared/task-views/src/contexts.ts#sortContexts]], saved as `contextSort`); the sidebar and the pills of "All" both use [[packages/plugin/src/view/context.svelte.ts#QxViewContext#orderedContexts]]. In the manual order, contexts are reordered by dragging their entries; a dropped context takes the place of the one it lands on ([[packages/shared/task-views/src/contexts.ts#moveContext]]), as a dragged list does, and the line marking the spot is drawn on the side it will land on. "Move up" and "Move down" in the entry's menu do the same, also on touch devices. "Unassigned" stays last.

Each context has a color and an icon chosen like a list's (`packages/plugin/src/view/modals/AppearancePicker.svelte`, shared with "Edit list"); a new one takes the first theme color no other context has ([[packages/shared/task-views/src/contexts.ts#nextContextColor]]) and the `layers` icon, and clicking the icon of an entry opens "Edit context".

Contexts are created and edited in a dialog (`packages/plugin/src/view/modals/ContextEditor.svelte`) with a name, the live preview of "Edit list" (`packages/plugin/src/view/modals/AppearancePreview.svelte`, shared by both dialogs), the color and icon picker and the tags as badges, with tag suggestions that include parent paths (see [[decisions#Context tags as badges]]); the entry's menu has "New task", then "Edit context", in the manual order "Move up" and "Move down", and "Delete context". Below the tags the dialog has the context's default list, a [[packages/plugin/src/view/suggest/list.ts#ListSuggest]] that may stay empty.

"New task" in the menu opens the dialog with that list, or the usual one when the context has none or its file is gone, and with the context's first tag, unless the active tag or a default tag of that list already puts the task in the context ([[packages/shared/task-views/src/contexts.ts#contextTagToAdd]]).

Tasks dropped on a context get its first tag, unless they have one of its tags themselves ([[packages/plugin/src/view/rail/railDrag.ts#contextDrop]]), and so does every subtask that is dragged or selected itself; only "Undo" takes a task out again. It is a second drop zone on the entry, next to the one for reordering: the drags have different data types, and tasks are taken in every sort order. See [[decisions#A task dropped on a context gets its first tag]].

- defines:: [[openspec:contexts#My contexts group]]
- defines:: [[openspec:contexts#Context dialog]]
- defines:: [[openspec:contexts#Context color and icon]]
- defines:: [[openspec:contexts#Tasks in a context]]
- defines:: [[openspec:contexts#Default list of a context]]
- defines:: [[openspec:contexts#New task in a context]]
- defines:: [[openspec:contexts#Choosing a context]]
- defines:: [[openspec:contexts#Several and excluded contexts]]
- defines:: [[openspec:contexts#Chosen context narrows every board]]
- defines:: [[openspec:contexts#Counts in a chosen context]]
- defines:: [[openspec:contexts#Context menu]]
- defines:: [[openspec:contexts#Unassigned tasks]]
- defines:: [[openspec:contexts#Context pills in All]]
- defines:: [[openspec:contexts#Pill of the chosen context]]
- defines:: [[openspec:contexts#Reorder contexts]]
- defines:: [[openspec:contexts#Dropping tasks on a context]]
- defines:: [[openspec:contexts#Context sort order]]

See [[decisions#Chosen context as a saved filter]], [[decisions#Several contexts in one saved choice]], [[decisions#Counts follow the chosen context]] and [[decisions#Contexts stored in the settings]].

## Header

The bar above the board: the section title and the controls that apply to it, such as date navigation, layout, reports, sort, batch, undo, search, the view toggles and `+` for a new task.

- defines:: [[openspec:main-view#Header]]
- defines:: [[openspec:main-view#Header search and toggles]]
- defines:: [[openspec:main-view#Header stays on one line]]

The search box is `packages/plugin/src/view/header/SearchBox.svelte`; its problem line and operator list hang below it, so the header keeps its height ([[packages/plugin/src/view/header/searchQuery.ts#shownProblem]]).

"Recently deleted" and "Activity" show only the switch between them, "Empty" or "Clear log" (while there is something to remove), "Undo" and their own search box; on phones the `⋯` menu holds the same, the two views as entries with a check mark under the heading "View mode".

The section's own buttons come first, then sort, "Groups", "Undo" and last "Batch" ([[decisions#Batch button wherever rows have checkboxes]]). The "What now?" button (`sparkles`, see [[view#What now]]) is in every section: right before `+` in the sections with tasks, right before "New goal" in "Goals", and last elsewhere, also in "Statistics". "All", single lists, "My day" and "My week" have the layout switch, and the List and Board layouts of "All" and of a list add the grouping button ([[decisions#One layout control for every section]]). The layout, grouping and sort buttons show their current mode, cycle on a click and offer their modes in a menu when held, long-pressed or right-clicked ([[packages/shared/ui-controls/src/attach.ts#holdMenu]]; [[decisions#Hold a mode button for its menu]], [[openspec:main-view#Header mode menus]]). The other icon buttons open a menu on the same gestures ([[view#Header#Button menus]]); in the board layout of "My day" and "My week" the header shows neither "Batch" nor "Groups", and switching to it ends batch mode. "Undo" shows its icon (`undo-2`) and label like the buttons around it and collapses to its icon with them; its tooltip "Undo (Ctrl+Z)", above the button because the list of recent actions opens below it ([[task-lifecycle#Undo#List of recent actions]]), is also its accessible name (see [[view#Tooltips]]); the step it undoes is named in the notice after undoing and, where the header shows `⋯`, in that menu's "Undo: …" item.

### View toggles

Four icon buttons next to the search box, in `.qx-view-toggles`: "Hide completed" (not in "My month"), tags, lists and dates (lists only on the boards whose rows name their list; [[packages/plugin/src/view/context.svelte.ts#QxViewContext#rowsNameLists]]).

"Hide completed" shows a checked box (`square-check-big`) while completed tasks are shown and an empty box (`square`) while they are hidden. The tags, lists and dates buttons show `tag`, `folder` and `calendar`, crossed out (`tag-off-alt`, `folder-open-off-alt`, `calendar-off-alt`) while hidden, here and in the `⋯` menu, and stay gray: the icon alone shows the state. The icons of the other buttons are blue (`.is-on`) while what the button controls is shown. Unlike "Groups" and "Batch" (`.is-active-btn`), the border and background don't change, and hovering changes only the background, never the icon's color, so the state stays readable under the pointer. Each tooltip names the action a click takes, and the `⋯` menu offers the same four. See [[decisions#Row visibility toggles as icon buttons]].

- defines:: [[openspec:main-view#Header search and toggles]]
- defines:: [[openspec:task-rows#Tag and list visibility]]
- defines:: [[openspec:task-rows#Date visibility]]

A fifth button, events (`calendar`), follows the dates button in "My day", "My week", "My month" and "Schedule" while a calendar feed exists; it shows or hides all events at once (`showEvents`) and carries a warning dot while a feed could not be refreshed ([[packages/plugin/src/view/calendar/events.ts#hasEventsButton]]).

- defines:: [[openspec:calendar-events#Events button]]
- defines:: [[openspec:calendar-events#Feed errors]]

### Button menus

Every icon button of the header that isn't a plain step (date navigation, `+`) or a menu itself opens a menu when held, long-pressed or right-clicked: its two states, or related actions. A click does what it did before.

- defines:: [[openspec:main-view#Header button menus]]

The show/hide buttons share [[packages/plugin/src/view/header/actions.ts#TOGGLE_MENUS]]; "Report", "Batch" and "What now?" have [[packages/plugin/src/view/header/actions.ts#addReportItems]], [[packages/plugin/src/view/header/actions.ts#addBatchItems]] and [[packages/plugin/src/view/header/actions.ts#addWhatNowItems]]. "Undo" opens its list of recent actions. See [[decisions#Menus on the other header buttons]].

### Collapsing to one line

The header never wraps: it collapses controls step by step at breakpoints, the widths it needs on one line with each step, which [[packages/plugin/src/view/header/fit.ts#measureHeader]] measures whenever its content changes; [[packages/plugin/src/view/header/fit.ts#headerLevel]] picks the step on every resize. See [[decisions#Header steps at measured breakpoints]].

The steps, in order: "Report", sort, "Groups", "Undo", "Batch" and "What now?" show only their icon; the day span buttons read "1", "3", "7"; in batch mode "Exit batch", labelled until then, shows only its icon ([[decisions#Exit batch keeps its label longest]]); `⋯` appears with the full overflow menu while everything but the search box, date navigation, day spans, layout switch, the "What now?" icon and `+` leaves the header; the header becomes the phone header (see [[view#Phone layout]]). Each step is a class on `.qx-header`, so the breakpoints are measured synchronously, with `.qx-header-measure` laying the header out on one line at its natural width; the short day span labels come from `data-short` in CSS so the buttons' text stays the full label.

The breakpoints leave out that the search box gets wider while it is focused. When the chosen step has no room for that, `fitLayout` sets `qx-search-tight` on the header, and the focused box then takes the place of the row toggles instead of wrapping the header, see [[decisions#Focused search box replaces the row toggles]].

- defines:: [[openspec:main-view#Header stays on one line]]
- defines:: [[openspec:main-view#Focused search box]]

## Task row

How a task appears on every board: a completion circle in its list's color, the title with wikilinks, a subtask count and meta information (tags, repeat, date, deadline, postponed). Rows open the detail drawer, have a menu and can be dragged.

The deadline mark follows the date, see [[data-model#Task dates#Deadline]].

On the boards that mix the tasks of all lists (the planning boards, "Matrix", "Recurring" and "Waiting for") the list name follows a small folder icon, drawn as a CSS mask so rows need no `setIcon()` call ([[decisions#Cheap setup per task row]]).

The header's tags, lists and dates buttons hide the tag chips, the list names, and the dates, deadlines and postponed days of open tasks in all rows ([[settings#Settings#View preferences]]).

Rows take a row host rather than the whole view context, so the Today panel and the details dialog show the same rows; see [[decisions#Row host instead of the view context]] and [[packages/plugin/src/view/host.svelte.ts#TaskHost]].

Rows at most 480 pixels wide, such as in Kanban columns, and all rows on phones put the meta information on a second line below the title, as does a wider row whose meta information would squeeze the title; see [[decisions#Two-row task rows by row width]].

A click on a row opens the task's details, a double-click on its title edits the title in the row. With a mouse or pen a click on the title therefore waits 300 ms before it opens the details; see [[decisions#Title clicks wait for a double-click]].

With "Open task details by double-click" a click only selects the task, and a double-click beside the title or Enter opens the details; see [[decisions#Selecting without opening the details]].

A task with subtasks shows its `done/total` count and a chevron right after its title, as one button (`0/2 ›`) highlighted as a whole on hover; it toggles the subtasks without opening the drawer (see [[decisions#Subtask chevron next to the title]]).

In the menu of a completed or failed task "Move to today" and "Move to yesterday" set the completion date and "Postpone one week" is disabled; see [[decisions#Date moves of completed tasks change the completion date]].

On hover or focus a `⋯` button over the row's right end opens the task menu, as right-click and long-press do (on touch devices a left swipe reveals it, see [[view#Phone layout#Row swipes]]); see [[decisions#Menu button for every context menu]]. The menu of a single task has no clipboard or move entries ([[decisions#Task menu without a second way to do things]]); after "Move to list" it offers "Duplicate", also when there is only one list ([[task-lifecycle#Duplicating a task]]).

A right-click or long press on the list name opens a menu about the list instead ([[packages/plugin/src/view/task/listNameMenu.ts#openListNameMenu]]): a new task beside the row's, filters that show or hide the list, and the list's details, page and file. See [[decisions#A menu of its own for the list name]].

A tag has such a menu too ([[packages/plugin/src/view/task/tagMenu.ts#openTagChipMenu]]), with the same two filter entries and "Remove tag", which takes the tag off this task and is left out in batch mode.

A cut row is dimmed with a dashed frame (class `is-cut`, from `ctx.cutIds`) until the cut ends; the class costs no listener ([[decisions#Cheap setup per task row]]).

A blocked task shows a lock at the start of its meta, with "Blocked by" and the titles of its open blockers as tooltip; a waiting task shows an hourglass with the people and the days waited ("Alice · 9 d"). Both come from the index of blocked tasks, computed once per update rather than per row.

- defines:: [[openspec:task-dependencies#Lock mark on blocked rows]]
- defines:: [[openspec:task-links#Link icon on rows]]
- defines:: [[openspec:waiting-for#Waiting mark on rows]]

- defines:: [[openspec:task-rows#Row content]]
- defines:: [[openspec:task-rows#Row meta information]]
- defines:: [[openspec:task-rows#Tag and list visibility]]
- defines:: [[openspec:task-rows#Row actions]]
- defines:: [[openspec:task-rows#List name menu]]
- defines:: [[openspec:task-rows#Tag menu]]
- defines:: [[openspec:task-rows#Editing a title by double-click]]
- defines:: [[openspec:task-rows#Opening details by double-click]]
- defines:: [[openspec:task-rows#Quick add in a row's title field]]
- defines:: [[openspec:task-rows#Task menu]]
- defines:: [[openspec:task-rows#Completion date from the task menu]]
- defines:: [[openspec:task-rows#Row frame]]

### Status menu

The circle shows the symbol of the task's status in its list's color: an icon name of Obsidian's icon set or sanitized SVG, nothing for To do, `✓` and `✕` for the defaults of Completed and Failed, and the character itself for a box no status defines.

Holding the mouse button on the circle for half a second, a long press on it and a right-click open the status menu ([[packages/plugin/src/view/task/statusMenu.ts#openStatusMenu]]); the click that ends a hold doesn't toggle the task. The touch long press on the circle stops there, so the row's own long press, which opens the task menu, doesn't start ([[decisions#Status menu on the circle]]). The task menu and the menu of a selection have the same statuses under "Status", the drawer shows the status as a button after the list pill, and the batch bar has a "Status" button.

The menu starts with the heading "Task status": Obsidian's own label item (`MenuItem.setIsLabel`, grayed out and not clickable, as Obsidian uses it for "N files selected"), made smaller with the class `qx-menu-heading` on the item's undocumented element, since Obsidian draws labels at the medium UI size. The class also hides the item's empty icon slot, so the heading starts at the left edge of the status icons. It lists the statuses in the order of the settings page, with statuses of the type Other after a separator and without Non-task ones, and marks the current status. Picking one is one undo step for all the tasks it applies to ([[packages/shared/task-store/src/store.ts#TaskStore#batchSetStatus]]).

- defines:: [[openspec:task-statuses#Status menu]]
- defines:: [[openspec:task-statuses#Status symbols]]

### Modify tags

"Modify tags…" in the task menu, above "Move to list…", opens a small dialog ([[packages/plugin/src/view/modals/modifyTags.ts#ModifyTagsModal]]) with the tags of the task, or of all tasks of a batch selection, and an input that adds one with suggestions.

The dialog and the batch details share the tag field (`task/BatchTags.svelte`) and the store's `batchEdit`, so "Apply" is one undo step for one task and for many. See [[decisions#Tags dialog in the task menu]].

- defines:: [[openspec:task-detail#Modify tags dialog]]

### Edit a tag in its chip

A double-click on a tag's name in the task details, the batch details, "Modify tags" and the context dialog edits it in place. All four show the same field, `packages/plugin/src/view/controls/TagEdit.svelte`, which only reports the new name.

The details save it at once through [[packages/shared/task-store/src/batchEdit.ts#editTags]]; the batch fields keep it as a `replace` change until "Apply". See [[decisions#Tags edited in their chips]].

- defines:: [[openspec:task-detail#Editing a tag in its chip]]

### Move to list

"Move to list…" in the task menu opens the list picker ([[packages/plugin/src/view/modals/listPicker.ts#MoveToListModal]]) with the other lists, or for a batch selection with the lists that don't hold every selected task; without such a list the entry is missing.

A line below the lists, in the markup of Obsidian's own instructions, names the task or tells how many are moved. Shift+Enter creates a list named like the typed text and moves there; with nothing typed it asks for the name. See [[decisions#List picker instead of a submenu]].

- defines:: [[openspec:commands#New list from the list picker]]

### Move to new task

The menu of a subtask offers "Move to new task" below "Postpone one week": the subtask moves into a new task right below its task, whose title then becomes an empty field with the parent's title as placeholder.

Enter or leaving the field keeps the new task, with the typed title (read with quick add, previewed below the field) or else the parent's; Escape cancels the whole move. The view holds the field's state in `ctx.newTaskDraft` and runs it through [[packages/plugin/src/view/host.svelte.ts#TaskHost#moveToNewTask]] and [[packages/plugin/src/view/host.svelte.ts#TaskHost#finishNewTaskDraft]]; the field is in `packages/plugin/src/view/task/TaskRow.svelte`. See [[decisions#Move to new task writes at once]].

- defines:: [[openspec:task-rows#Moving a subtask to a new task]]

A row's frame counts as the row: clicks on its border, on the space around its subtasks and on the glow of a selected row act like clicks on its line. The glow lies outside the row's box, so a hollow `::after` ring (`clip-path` with an `evenodd` polygon) in `packages/plugin/src/styles/_tasks.scss` covers it for hit testing without covering the row's content.

Clicking the circle of an open task completes and saves it at once, fills the circle with a ✓ and plays a short pop, then the row slides out to the right of its list section and the rows below move up; the view shows the task as open until then, so the row doesn't vanish unseen. See [[decisions#Completing at the start of the checking animation]].

- defines:: [[openspec:task-rows#Checking animation]]

In batch mode a checkbox takes the circle's exact place, so rows don't move when batch mode is toggled. It is drawn in the list color the circle has (gray for a failed task): its border while unchecked, and its fill while checked (see [[decisions#Removed settings keep their default]]). The plugin's rules for it outweigh Obsidian's own checkbox rule, which adds a margin. A card header's "select all" checkbox gets a left margin per header kind that lines it up with the row checkboxes below, and a right margin that leaves the same space after it as a row leaves before its title. Negative vertical margins keep the taller checkbox from making the header, and so the rows below it, grow.

## Add task line

A muted "Add task" line after the open tasks of list sections, the single list, kanban list columns (pinned below the tasks) and the day cards of "My day" and "My week"; a click or Shift+`N` turns it into a field.

Enter adds a task with the card's defaults and keeps the field open for the next one; Shift+Enter or Ctrl/Cmd+Enter goes on to the task's subtasks, Ctrl/Cmd+Shift+Enter adds it as done, Alt+Enter or the expand button hands the text to the "New task" dialog, Escape discards it. On day cards a chip shows the list the task goes to. The line is `packages/plugin/src/view/AddRow.svelte`; opening it goes through [[packages/plugin/src/view/host.svelte.ts#TaskHost#openAddRow]], which keeps one field open at a time. While empty and focused, the field names its keys ([[decisions#Keys named in the add field]]). See [[decisions#Inline add row after the open tasks]], [[decisions#Add task line always shown, muted]] and [[decisions#Keys of the add field]].

In a card without tasks the line takes the place of "No tasks"; `TaskGroup` and `DayRows` show "No tasks" only when no line is passed to them (or, in kanban columns, pinned below them). See [[decisions#Add task line instead of No tasks]].

It is not shown in collapsed cards, in batch mode, in the kanban "All" column or on the other boards (see the open change `inline-add-row-more-boards`).

- defines:: [[openspec:inline-add-row#Add task line]]
- defines:: [[openspec:inline-add-row#Opening the field]]
- defines:: [[openspec:inline-add-row#Adding a task]]
- defines:: [[openspec:inline-add-row#Adding a task as done]]
- defines:: [[openspec:inline-add-row#Keys in the placeholder]]
- defines:: [[openspec:inline-add-row#Defaults from the card]]
- defines:: [[openspec:inline-add-row#List chip]]
- defines:: [[openspec:inline-add-row#Live preview in the field]]
- defines:: [[openspec:inline-add-row#Handing over to the dialog]]
- defines:: [[openspec:inline-add-row#Leaving the field]]
- defines:: [[openspec:inline-add-row#Focus and scroll after adding]]
- defines:: [[openspec:inline-add-row#Input method editors in the field]]
- defines:: [[openspec:inline-add-row#Add task line on phones]]

### Add subtask line

A task's expanded subtasks end, before the completed ones, with a muted "Add subtask" line; it turns into a field that adds to the end of the task's subtasks.

It is the same `AddRow.svelte`, given the parent's id by `packages/plugin/src/view/task/TaskRow.svelte`. Its key in `ctx.addRowKey` also holds a component id, because a task can be shown in several cards at once; the draft is kept per task. Shift+`N` skips these lines ([[packages/plugin/src/view/keyboard.ts#openAddRowForSelection]]). See [[decisions#Add subtask line works like the drawer's input]].

Ctrl/Cmd+Enter switches between the levels: [[packages/plugin/src/view/host.svelte.ts#TaskHost#openSubtaskRow]] goes from a new task to its subtasks, [[packages/plugin/src/view/host.svelte.ts#TaskHost#openTaskRow]] goes back. A new task has no subtasks yet, so its row shows the line only while `ctx.addRowKey` is one of its own or a draft exists. See [[decisions#Ctrl+Enter switches between tasks and subtasks]].

A new task the board doesn't show is kept in `ctx.newTasks`: `AddRow.svelte` shows it above its line through `packages/plugin/src/view/NewTaskRow.svelte`, which ends it. [[packages/plugin/src/view/newTaskNotice.ts#showNewTaskNotice]] then leads to [[packages/plugin/src/view/context.svelte.ts#QxViewContext#revealInList]]. See [[decisions#A new task stays until its subtasks are entered]].

- defines:: [[openspec:inline-add-row#Add subtask line]]
- defines:: [[openspec:inline-add-row#Switching between tasks and subtasks]]
- defines:: [[openspec:inline-add-row#New task the board does not show]]
- defines:: [[openspec:inline-add-row#Notice for a task the board does not show]]

## Menu button

The `⋯` button that opens an item's context menu: on sidebar entries, task rows and memos it appears on hover or focus, on list section, column, day card, "My month" day and quadrant headers it is always shown.

On touch devices, where hover doesn't exist, a task row's `⋯` sits in the tray a left swipe reveals ([[decisions#The tray holds the menu button]]).

Anything with a right-click menu gets one unless every entry of that menu is already a visible button next to it; see [[decisions#Menu button for every context menu]].

- defines:: [[openspec:main-view#Menu buttons for context menus]]
- defines:: [[openspec:main-view#Card menus]]

Card headers share [[packages/plugin/src/view/widgets.ts#openCardMenu]], which groups the entries it is given; lists use [[packages/plugin/src/view/rail/menus.ts#openListMenu]]. See [[decisions#Select all in the menus of cards]] for the order.

## Detail drawer

The panel that edits one selected task: list, title, note, subtasks, dates, time, repeat, priority and tags, with "Complete", "Failed", "Open file" and "Delete" in its footer.

It overlays the board without narrowing it and saves pending edits whenever it closes. On phones it covers the board below the header, which stays visible. It has no shelve button, see [[decisions#No shelve button in the task details]].

The list pill fills the header's width beside the buttons, whatever the length of the list's name, so it is an easy target and long names stay readable. A name that still doesn't fit is cut in the middle while the pill has no focus, so lists whose names differ only at the end can be told apart; [[packages/shared/ui-controls/src/middleEllipsis.ts#fitInputText]] measures it and the result lies over the input, which always holds the full name. The pill's tooltip is the full name too; "Change list" is the input's description (`aria-describedby`), so screen readers still say what it does.

The "Subtasks & Links" heading collapses its section from a chevron after the label, and the number of links and the `done/total` count stay beside it; the toggle spans the heading's full width, so a click anywhere on the row toggles it, and hovering it darkens the label and chevron slightly; the section opens collapsed for a task without subtasks and links (see [[decisions#Subtasks collapsed until needed]]). Typing on the focused heading expands it and sends the text to the subtask input (see [[decisions#Typing on the subtasks heading]]).

Right-clicking "Complete" of an open task opens a menu with "Completed yesterday", "Completed on planned date" (for a task dated today or earlier) and "Completed on…" and, after a separator, "Complete with note". "Completed on…" opens a small popover above the button with a date field, see [[decisions#Completion date from the Complete button's menu]]; "Complete with note" opens one with a text field and pills for the date, see [[decisions#Completion note in the title or the note]]. Each popover is a sibling of the drawer, positioned absolutely in the board body, because the drawer's backdrop filter would make a fixed position relative to the drawer. "Failed" has the same menu and popovers for failing the task, see [[decisions#Failed has the menu of Complete]].

Below the start date and date, a "Deadline" input sets or removes the deadline and changes nothing else. "Clear" removes the start date and date and keeps the deadline.

For a completed or failed task, "Completed on" or "Failed on" beside "Deadline" edits its completion date, see [[decisions#Completion date input for closed tasks]].

- defines:: [[openspec:task-detail#Deadline input]]
- defines:: [[openspec:task-detail#Completion date in the drawer]]

The "Time" row holds "Estimate" and "Spent", saved when their input is left, the total with subtasks beside its heading, and the focus controls: "Start focus" for an open task, or the running time with "Pause" or "Resume" and "Stop" while the shown task is the focused one.

Subtasks are reordered by the grip at the start of their row or with Alt+↑/↓; open and completed subtasks each keep their own order, and a move rewrites the file through [[packages/shared/task-store/src/store.ts#TaskStore#reorderItem]]. Right-clicking a subtask opens its task menu.

- defines:: [[openspec:task-detail#Opening and closing]]
- defines:: [[openspec:task-detail#Drawer footer]]
- defines:: [[openspec:task-detail#Completing on another day]]
- defines:: [[openspec:task-detail#Completing with a note]]
- defines:: [[openspec:task-detail#Failing on another day or with a note]]
- defines:: [[openspec:task-detail#Reordering subtasks]]
- defines:: [[openspec:task-detail#Menu of a subtask row]]
- defines:: [[openspec:task-detail#Collapsible subtasks section]]
- defines:: [[openspec:task-detail#Focus controls in the drawer]]
- defines:: [[openspec:mobile#Detail drawer on phones]]
- defines:: [[openspec:task-detail#Tab stays in the details]]

Below the tags, "Blocked by" lists the task's blockers as chips (struck through when done, "Not found" or "Circular" where that applies) with a blocker input, "Blocks" the tasks it blocks, and "Waiting for" the people with a person input, the since date, "Follow up" and "Answer received". Chips open what they name: a task in the drawer, a task in another note at its line, a person's note.

- defines:: [[openspec:task-dependencies#Blockers in the detail drawer]]
- defines:: [[openspec:waiting-for#Waiting in the detail drawer]]

### Links in the drawer

The task's [[data-model#Link]] entries stand among its open subtasks as compact rows with the icon of their type, a label that opens them and an `x` that shows on hover.

The icon of the section's input switches between adding subtasks and adding links; the typed text stays. [[packages/plugin/src/view/suggest/link.ts#LinkSuggest]] suggests notes, the typed web address, or a note that doesn't exist yet. "Convert to link" in a subtask's menu and "Convert to subtask" in a link's menu keep the entry's place. The "New task" dialog has no links.

- defines:: [[openspec:task-links#Links in the drawer]]
- defines:: [[openspec:task-links#Adding links in the drawer]]
- defines:: [[openspec:task-links#Converting between subtasks and links]]

### Details dialog

Outside the Quiet Tasks view, from the Today panel, the same detail component opens in an Obsidian modal with a row host of its own, so the view's selection and drawer stay as they are.

The modal's scope claims Escape, Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter, closing saves pending edits first, and "Open file" closes the dialog before opening the file. The dialog closes once its task is gone; on phones it is full screen. See [[decisions#Details open in a dialog from the panel]] and [[packages/plugin/src/view/modals/taskDetail.ts#TaskDetailModal]].

- defines:: [[openspec:task-detail#Details dialog]]

## What now

A layer over the whole view that shows one task to do now, the reasons it was picked and a few big buttons, so starting needs no choice among many rows. It opens from the header, the key `W` and a command.

The layer is `packages/plugin/src/view/whatnow/WhatNow.svelte`, drawn by `QxApp.svelte` over the sidebar, the header and the board while `ctx.whatNow` holds its state ([[packages/plugin/src/view/whatnow/screen.ts#WhatNowScreen]]); the board keeps its section, filters, selection and scroll below it. See [[decisions#What now as a layer of the view]].

Today's open top-level tasks, and those whose deadline is today or past, are the candidates ([[packages/shared/task-views/src/whatNow.ts#candidates]]); [[packages/shared/task-views/src/whatNow.ts#orderSuggestions]] orders them by fixed rules, and [[packages/shared/task-views/src/whatNow.ts#reasons]] names up to three that decided, as the why line ([[decisions#Suggestions ordered by rules, not scores]]). The shown task stays until it stops being a candidate or the user moves on ([[packages/plugin/src/view/whatnow/screen.ts#keepShown]]).

"Done" completes the task like its circle, then pauses on "Done. Another?" with "Undo" ([[decisions#A pause after Done]]). "Not now" and "Later today" save a skip in the settings and change no task ([[decisions#Skipping never changes the task]], [[data-model#Skip]]). The time chips read each task's length from its estimate ([[decisions#Length only from the estimate]]), and the context chips are the sidebar's choice ([[decisions#Context chips are the sidebar's choice]]).

"Open" shows the detail drawer inside the layer; Escape closes that drawer first, then the screen. While the screen is shown, the board's keys, the clipboard keys and the batch menu are off, and the screen's own keys apply (see [[view#Keyboard]]).

- defines:: [[openspec:what-now#Opening What now]]
- defines:: [[openspec:what-now#What now screen]]
- defines:: [[openspec:what-now#Candidate tasks]]
- defines:: [[openspec:what-now#Suggested task]]
- defines:: [[openspec:what-now#Why line]]
- defines:: [[openspec:what-now#Done]]
- defines:: [[openspec:what-now#Not now]]
- defines:: [[openspec:what-now#Later today]]
- defines:: [[openspec:what-now#Skips are remembered]]
- defines:: [[openspec:what-now#Subtasks on the screen]]
- defines:: [[openspec:what-now#Focus from the screen]]
- defines:: [[openspec:what-now#Time hint]]
- defines:: [[openspec:what-now#Context chips]]
- defines:: [[openspec:what-now#Nothing to suggest]]
- defines:: [[openspec:what-now#Suggestions from Unscheduled]]
- defines:: [[openspec:what-now#Opening the task from the screen]]
- defines:: [[openspec:what-now#Keys on the screen]]
- defines:: [[openspec:what-now#Leaving the screen]]
- defines:: [[openspec:what-now#What now on phones]]

## List input

A task's list is typed, in the "New task" dialog, the detail drawer's list pill and the chip of an "Add task" field. Existing lists are suggested while the input has focus, followed by "New list" with a plus icon.

The input shows the chosen list's name and selects it on focus, so typing replaces it. Until the user types, all lists are suggested; then those matching the text word by word, ranked by [[packages/shared/ui-obsidian/src/suggest/match.ts#rankByWords]] (see [[decisions#Word-by-word ranking of list suggestions]]). Picking a suggestion, or leaving the input or pressing Enter with an existing list's name typed (case ignored), chooses that list; in the drawer this moves the task. Other text is reverted. "New list" creates a list named like the typed text right away, or asks for the name when nothing was typed (see [[decisions#New lists from the list input right away]]). Like the tag suggestions, the open list takes Enter and Escape for itself, and Arrow down opens it again. Code: [[packages/plugin/src/view/suggest/list.ts#ListSuggest]].

The list chip of an "Add task" field on a day card is the same input; after any pick, the current list included, the focus goes back to the field.

- defines:: [[openspec:task-detail#List selector]]
- defines:: [[openspec:new-task-dialog#List input]]
- defines:: [[openspec:task-lists#Word-by-word list matching]]

## Tag input

Inputs that add tags suggest existing ones while typing, followed by "Add tag" with a plus icon and the typed tag when no tag has that name yet.

They are in the "New task" dialog, the detail drawer, the batch details, "Modify tags", the context dialog and the list dialog. A lone `#` lists all tags. Fields of the settings only name a tag to look for, so they leave "Add tag" out, as does [[view#Task row#Edit a tag in its chip]], which replaces a tag. Code: [[packages/plugin/src/view/suggest/tag.ts#TagSuggest]].

- defines:: [[openspec:task-detail#Tag suggestions]]

## Suggestion popups

The suggestions of the list, tag and folder inputs open in Obsidian's popup, below the input if they fit, else above, else on the side with more room.

While the popup is open, it keeps its side and horizontal offset from the input as the suggestions change, and moves only when it has grown too large for its place (see [[decisions#Suggestion popups keep their place]]). The setting "Keep suggestion popups in place" under "Quirks & workarounds" turns this off on all or some devices. Code: [[packages/shared/ui-obsidian/src/suggest/placement.ts#StableInputSuggest]], [[packages/shared/ui-obsidian/src/suggest/placement.ts#layoutSuggest]].

- defines:: [[openspec:main-view#Stable suggestion popups]]

## Template pickers

Templates are offered in four places: suggestions below a title or "Add task" text that starts with `/`, the "Template" button in "New task", the template choice of "New list", and the commands "New task from template…" and "Open template…".

The button is an icon at the right end of the title field, like a search box's clear button. The `/` suggestions use the same popup as the other inputs ([[packages/plugin/src/view/suggest/template.ts#TemplateSuggest]]); while they are open, Enter and Escape act on them, not on the input. "New list" offers "None" and the list templates, with a "Start" date for templates with date placeholders ([[packages/plugin/src/view/modals/newList.ts#NewListModal]]). "Save as template…" is in the task menu (single task only) and the list menu. See [[decisions#A slash opens the template suggestions]].

- defines:: [[openspec:templates#Template suggestions]]
- defines:: [[openspec:templates#New list from a template]]
- defines:: [[openspec:templates#Saving a task as a template]]
- defines:: [[openspec:templates#Saving a list as a template]]
- defines:: [[openspec:templates#Opening a template]]

## Filters

Ways to narrow the shown tasks. The chosen context (see [[view#Contexts]]), search and the tag and list filters apply to every board; the list boards add quick filters, the matrix its own filter bar; "Hide completed" hides closed tasks.

The search box takes a query (see [[architecture#Parsers#Query language]]): several words must all match, and operators such as `tag:`, `context:`, `status:`, `is:` or `date:` combine with the filter controls, which stay separate (see [[decisions#Query and filter controls stay separate]]). The view context keeps the query's tree, the tree without its problems and the compiled query, compiled again when the text or the day changes; [[packages/plugin/src/view/filters.ts#matchesQuery]] tests it, on every board against the same places ([[decisions#Words match list names on every board]]).

A term that cannot be read marks the box and is named in a line below it, while the rest of the query still filters; a missing value at the end with the cursor behind it is not shown yet. The empty focused box lists the operators with a description each and "Syntax help"; Escape closes that list before it leaves the box. "Goals" and "Memos" have search texts of their own ([[decisions#Goals have a search text of their own]]). In "Memos" only the name-related terms filter, and a note says operators do not apply.

A search for text also reaches completed tasks, so the full history stays findable; a query of operators only follows "Hide completed" unless it asks for closed tasks ([[packages/shared/task-query/src/match.ts#queryShowsClosed]]). Terms inside `is:(…)` and `has:(…)` count for this like any other. A task matches a search or tag if one of its subtasks does. During a search, the matches the board does not show are listed after its cards, grayed out, so a task filed elsewhere is one click away; a long list ends in a link that lists more of them, 5 at a time while 10 or more are left, and the list's header runs the search in "All". These matches have the same task menu as rows, minus shelving, since My day and My week don't show them.

Below these matches, "Matching lists" shows the lists the search finds by themselves, whether or not the board shows them ([[packages/plugin/src/view/searchMatches.svelte.ts#matchingLists]]). [[packages/shared/task-query/src/match.ts#compileListQuery]] decides which, also for the search box of "My lists", so the section's header can open that box with the same text and result ([[packages/plugin/src/view/rail/rail.ts#openRailSearch]]). Both sections are a `MatchSection.svelte`; boards render them through `MatchesElsewhere.svelte`. See [[decisions#Matching lists ignore task operators]] and [[decisions#A matching list opens without the search]].

Several tag and list filters can be active at once, kept in `ctx.filters` (`activeTag` is the first tag among them). A task needs every filtered tag but only one of the filtered lists, since it is in exactly one list. A click on a tag or list in a task row replaces the filters, a Shift+click adds or removes one. A negative filter (`-#tag`, `-List`, from a Ctrl/Cmd+click) hides the tasks tagged with the tag themselves, so a project with one tagged subtask stays visible. They are checked by [[packages/plugin/src/view/filters.ts#matchesFilters]].

The whole filter can be written as one search text and read back, for features that store or share a filter: [[packages/plugin/src/view/filterQuery.ts#filterToQuery]] and [[packages/plugin/src/view/filterQuery.ts#applyFilterQuery]]. Nothing in the interface uses them yet. A term becomes a pill or a chosen context only if it shows exactly the same tasks ([[decisions#A filter becomes a query only where both mean the same]]).

Lists and tags in the sidebar take the same clicks ([[packages/plugin/src/view/rail/filterClicks.ts#toggleRailFilter]]), except that Ctrl/Cmd+click adds the negative filter to the active ones ([[decisions#Ctrl+click in the sidebar adds]]) and a plain click on a list opens its page, which turns into a list filter in "All" when another list is added ([[decisions#A list page turns into a list filter]]). On phones and tablets the menus of the entries offer "Show tasks …" and "Hide tasks …" instead (`addShowHideItems` in `packages/plugin/src/view/rail/menus.ts`).

Goal filters (`◎ Goal`, `-◎ Goal`) come from clicks on goal chips and work like tag filters: a task needs every filtered goal, named by itself or a subtask or inherited from its list, and a negative one hides the tasks that name the goal themselves. "New task" opened while goal filters are active has their goals chosen ([[goals#Goal filter]]).

List filters follow the list: renaming or deleting it in the view renames or drops them ([[packages/plugin/src/view/filters.ts#followListInFilters]]), and a filter on a list the store doesn't hold is ignored. The matrix's own list selector does the same; its bar adds pills for the filters its selectors don't show.

An icon in each pill shows what it filters by: `hash` (instead of the `#`), `folder-open` for a list, `shapes` for a context or "Unassigned" and `search` for the search. Tooltips and notices keep the text form of [[packages/plugin/src/view/filters.ts#filterLabel]]; goal pills keep their `◎`. Active pills are colored by type too, see [[decisions#Filter pills colored by type]].

A right-click or long press on a list's pill opens the menu of the list name in task rows ([[packages/plugin/src/view/task/listNameMenu.ts#openListNameMenu]]); without a row, "Add task" presets what "New task" does on the board. Tag pills, those of the most used tags included, open the menu of a tag ([[packages/plugin/src/view/task/tagMenu.ts#openTagChipMenu]]) without "Remove tag", which needs a task. See [[decisions#A menu of its own for the list name]].

A board, column, quadrant or card left without tasks by any of these says "No matches" rather than its usual empty text ([[packages/plugin/src/view/filters.ts#emptyState]]); "My month" does so only for days that have tasks which are filtered out.

The filter bar lies over the top of the board, which pads its content by the bar's height, so a filter clicked in a scrolled board doesn't move the rows under the pointer; [[packages/plugin/src/view/header/overlay.ts#applyFilterBarHeight]] scrolls the board along when the bar changes height.

- defines:: [[openspec:main-view#Search]]
- defines:: [[openspec:main-view#Search problems]]
- defines:: [[openspec:main-view#Filter as a search text]]
- defines:: [[openspec:main-view#Filter from a search text]]
- defines:: [[openspec:main-view#Search operator list]]
- defines:: [[openspec:main-view#Matches in other views]]
- defines:: [[openspec:main-view#Matching lists]]
- defines:: [[openspec:main-view#Nothing matches the search or filters]]
- defines:: [[openspec:main-view#Notice when a change hides a task]]
- defines:: [[openspec:main-view#Tag filter]]
- defines:: [[openspec:main-view#List filter]]
- defines:: [[openspec:main-view#Filtering from a task row]]
- defines:: [[openspec:sidebar#Filtering from the sidebar]]
- defines:: [[openspec:sidebar#Show and hide in the menus on phones and tablets]]
- defines:: [[openspec:main-view#Filter pills]]
- defines:: [[openspec:main-view#List pill menu]]
- defines:: [[openspec:main-view#Tag pill menu]]
- defines:: [[openspec:main-view#Goal filter]]
- defines:: [[openspec:main-view#Goal filter presets new tasks]]
- defines:: [[openspec:main-view#Removing all filters]]
- defines:: [[openspec:main-view#Filter bar overlay]]
- defines:: [[openspec:main-view#Hide completed tasks]]
- defines:: [[openspec:main-view#Completed only in My month]]

The list boards and the matrix both offer "Today" and "Overdue" ([[decisions#Today and Overdue are separate filters]]). A quick filter stays highlighted while a tag, list or goal filter narrows it further.

The quick filter "Actionable" of the list boards and the toggle "Actionable" after the matrix's date pills hide blocked and waiting tasks; the toggle counts as a matrix filter that "Reset" turns off ([[decisions#One rule for actionable tasks]]).

- defines:: [[openspec:matrix-board#Actionable filter in the matrix]]

The quick filters "In progress" and "Waiting" show the tasks whose status has that type; "Waiting" also shows tasks with a waiting field. "Actionable" leaves out tasks with a Waiting status as well.

- defines:: [[openspec:list-boards#Quick filters]]

## Sort mode

The order of tasks on every board: "Priority first", "Date first" or "Manual". Open tasks always come first. The mode is shared by all boards and saved.

The "What now?" screen has an order of its own, which the sort mode does not change; see [[decisions#Suggestions ordered by rules, not scores]].

"Priority first" puts open tasks in progress before the other open tasks and waiting ones after them; within these groups the order is as before ([[packages/shared/task-parser/src/statuses.ts#smartStatusRank]]).

- defines:: [[openspec:task-statuses#Status types in Priority first]]

- defines:: [[openspec:main-view#Sort mode]]

## Keyboard

The view handles its own keys while it has focus: `N` new task, Shift+`N` the "Add task" field, `/` or Ctrl+F search, `↑`/`↓` select, with Alt move, Space complete, `F` focus, Ctrl/Cmd+X, C and V clipboard, Ctrl/Cmd+Z undo, and a layered Escape.

`W` opens the [[view#What now]] screen. `F` starts focus on the selected open task, or pauses and resumes the session if that task is the focused one; the focus buttons name it in their tooltips.

While the "What now?" screen is shown, its own keys replace the board's: Space "Done" (or "Do today"), → "Not now", `L` "Later today", Enter "Open", `F` focus, and after "Done" Enter or → "Next"; Ctrl/Cmd+Z still undoes. Escape first closes the drawer opened from the screen, then the screen, before any level below.

Escape cancels a pending cut before it leaves batch mode. Cut, copy and paste come as clipboard events, not keys ([[decisions#Clipboard events instead of key handlers]]).

An Escape that closes a menu does nothing else: Obsidian's menus are gone before the view sees the key, so [[packages/plugin/src/view/menuWatch.ts#watchMenus]] notes menus leaving the document. In "Memos", "Recently deleted" and "Activity" Escape clears the section's own search.

A task shown on several cards is one step for `↑`/`↓`, and Space is left to a focused button or progress bar.

When no element has the focus (after opening the view by a command, or when the focused checkbox of a task that completing it hid goes away), keys reach only the document; while the view is the active tab, a document listener hands them to the same shortcuts.

Obsidian handles some keys before the plugin sees them; see [[constraints#Obsidian keymap runs first]]. The view's Scope claims Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter for the detail drawer and the "Add task" field, Alt+Enter ("Follow link" in Obsidian) for the field, and Alt+↑/↓ (often bound to "Move line up/down") for keyboard moves, which a focused text field keeps, except the title field of a row and the "Add task" fields ([[task-lifecycle#Moving and reordering#Moving while typing]]).

It also claims Ctrl/Cmd+F ("Search current file" in Obsidian) for the search box of the header, from a text field too ([[packages/plugin/src/view/keyboard.ts#onSearchKey]]). While a field's suggestion list is open, its own Scope is active instead and hands the key on as an event ([[packages/shared/ui-obsidian/src/suggest/picker.ts#SEARCH_KEY_EVENT]]); see [[decisions#Ctrl+F focuses the view's search]].

The control with the keyboard focus has a 2px outline in the accent color, from one `:focus-visible` rule in `_utilities.scss` for all views and dialogs: Obsidian marks focus with a box shadow, which most of the plugin's controls replace. Fields and the details have a focus glow instead.

Keys an input method editor sends while it composes text are left to it and trigger no shortcut; see [[constraints#Input method editors]].

These fixed keys stay next to the [[view#Commands]], to which users bind their own hotkeys: a bound hotkey reaches Obsidian's keymap first and runs the command instead, so no action runs twice. See [[decisions#Fixed keys stay next to commands]].

- defines:: [[openspec:main-view#Keyboard shortcuts]]
- defines:: [[openspec:main-view#Focusing the search with Ctrl+F]]
- defines:: [[openspec:main-view#Escape key]]
- defines:: [[openspec:main-view#Visible keyboard focus]]

### Shortcut tooltips

A control with a keyboard shortcut names it in its tooltip, as "Label (Shortcut)": "New task (N)", "Create task (Ctrl+Enter)", "Close (Esc)", "Add task (Shift+N)", "Cut (Ctrl+X)".

The batch bar's "Cut" and "Copy" buttons name their keys, and so do the menu entries "Cut", "Copy" and "Paste tasks from clipboard" in the desktop app ([[packages/shared/ui-obsidian/src/menu.ts#menuShortcut]]); on phones and tablets the entries have no key names.

The key names come from `withShortcut()` in [[packages/shared/ui-obsidian/src/shortcuts.ts#withShortcut]], which writes Cmd instead of Ctrl on macOS. Pill groups name their number keys on every pill, and dialogs name Esc on "Cancel" and Enter on the button that has the focus; see [[decisions#Shortcuts named in tooltips]].

Header controls whose action is also one of the [[view#Commands]] name the first hotkey the user bound to it after the fixed key, or alone: "New task (N, Alt+N)", "Batch (Alt+B)". See [[decisions#User hotkeys named after the fixed key]].

| Control | Fixed key | Command |
| --- | --- | --- |
| `+` button | `N` | `view-new-task` |
| search box, phone search button | `/`, Ctrl+F | `search-tasks`; not in "Memos", "Goals", "Recently deleted" and "Activity", which the command leaves for "All" |
| "Undo" | Ctrl+Z | `view-undo` |
| "Batch" / "Exit batch" | – / Esc | `view-toggle-batch-mode` |
| "Hide completed" toggle | – | `view-toggle-hide-completed` |
| layout switch | – | `view-switch-layout` |
| "Report" of "My day" | – | `copy-daily-report` |
| "What now?" | `W` | `open-what-now` |

[[packages/shared/ui-obsidian/src/shortcuts.ts#commandHotkey]] reads the hotkey from Obsidian's hotkey manager, which is not public API; without it the tooltips name the fixed keys only ([[constraints#User hotkeys are not in Obsidian's public API]]). [[packages/shared/ui-obsidian/src/shortcuts.ts#hotkeyText]] writes it with the modifiers Ctrl, Alt, Shift (Cmd first on macOS). The view looks the hotkeys up again when its tab becomes active and when the pointer or focus enters the header ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#refreshHotkeys]]); tooltips are redrawn only if one changed.

- defines:: [[openspec:main-view#Shortcuts in tooltips]]
- defines:: [[openspec:new-task-dialog#Shortcuts in tooltips]]
- defines:: [[openspec:task-detail#Shortcuts in tooltips]]

## Tooltips

Tooltips and accessible names of the view's controls come from `aria-label`, never from `title`: Obsidian shows its own styled tooltip for any element with an `aria-label`.

The same text serves both, so screen readers hear what the tooltip shows, shortcuts included. Svelte components write `{@attach tooltip(text, options)}` ([[packages/shared/ui-controls/src/attach.ts#tooltip]]); the imperative dialogs pass `attr: { "aria-label": ... }`. See [[decisions#Tooltips from aria-label]].

The sections "Matches in other views" and "Matching lists" have an `aria-label` only to name the region for screen readers, so they show no tooltip; see [[decisions#Tooltips turned off with --no-tooltip]].

Each tooltip opens where it hides no directly adjacent control, set through Obsidian's `TooltipOptions` (written as `data-tooltip-*` attributes, as `setTooltip()` does). Controls in a row (toolbars, the header, filter bars, task rows, group heads of the sidebar) get their tooltip above or below; items in a column (the sidebar's sections, lists, tags and folders, menu items) get it to the right:

- **Right** of the sidebar's sections, lists, tags, folders and contexts (including "Unassigned"), of the `⋯` button at the end of a sidebar row, of the sidebar's resize handle, and of the "no manually ordered tasks" hint in the section `+` menu.
- **Top** of the buttons in the sidebar's group heads, of the header's "Undo" button, whose list opens below it, of the icon and pin button inside a sidebar row, of the settings button at the foot of the sidebar, of the buttons at the bottom of dialogs and the detail drawer, of subtask rows' grips and delete buttons, of the inline add row and its buttons, of list fields with suggestions, of the buttons in tag badges and of date and time inputs, whose popups open below, and of the bars of the statistics trend chart.
- **Bottom** (Obsidian's default) everywhere else, such as the header, the filter bars and the controls of task rows.

See [[decisions#Tooltip placement by position]].

## Saving indicator

An Obsidian notice "Saving changes to tasks…" with a spinner, shown while writes to list or memo files have been running for over a second, also when the view is closed.

The task store counts its writes in a [[packages/shared/task-store/src/writeActivity.ts#WriteActivity]], which also covers memo actions (create, rename, move, delete) through `ctx.store.writes`. Memo auto-save while typing and settings saves are not counted, since nobody waits for them. The web app does count memo auto-saves, as a save there can wait for a file in use. The plugin turns the store's `"writing"` event into the notice with [[packages/plugin/src/savingNotice.ts#savingNotice]]: created with no timeout and closed when the writes are done, as a status region. See [[decisions#Saving indicator after one second]] and [[decisions#Saving indicator as an Obsidian notice]].

- defines:: [[openspec:main-view#Progress indicator for slow saves]]

## Usage hints

Small cards that point to a faster way of doing what the user just did the slow way. Each shows only when its pattern happens, most never to those who know it.

They are about batch mode, selecting a card with a click on its header, "Keep open" in the "New task" dialog, pinning to "My favorites", row swipes, the keys that move a task being typed and moving overdue tasks to today automatically.

Feature code only reports what happened: `plugin.hints.events.trigger(name, data)`, or [[packages/plugin/src/features/hints/index.ts#hintEvents]] where there is no reference to the plugin. The events and their data are typed in [[packages/plugin/src/features/hints/events.ts#HintEventMap]]: `task.changed` (one task changed from its menu, the drawer, a drag, a key, its circle or a swipe, with the change and its target; reported by [[packages/plugin/src/view/hints/report.ts#reportChange]] and its siblings right before the change), `undo.done` (the store's undo, which ends a series of changes since the task it restores can get a new id, see [[decisions#Task identity from content]]), `batch.entered` and `batch.action` ([[packages/plugin/src/view/task/batchSelect.ts#setBatchMode]], [[packages/plugin/src/view/task/batchSelect.ts#runBatchOn]]; also for a dragged selection dropped on a list or a day), `card.allSelected` (all rows of a card selected with its checkbox, its menu or a click on its header; [[packages/plugin/src/view/task/batchSelect.ts#toggleAll]] and [[packages/plugin/src/view/task/batchSelect.ts#batchHead]]), `newTask.opened`, `newTask.created`, `newTask.closed` and `newTask.keepOpenToggled` ([[packages/plugin/src/view/modals/addTask.ts#AddTaskModal]] and `AddTask.svelte`), `nav.selected` for lists and tags chosen in the sidebar, its search, "My favorites" or the filter bar of "All" ([[packages/plugin/src/view/hints/report.ts#reportNav]]), `favorites.pinned` and `favorites.loaded` (the store's pin methods and the plugin on load), and `row.circleCompleted` and `row.swiped` (a row's circle with whether swipes apply to the row, and [[packages/plugin/src/view/task/swipe.ts#rowSwipes]]), `addRow.subtaskAdded` (an "Add subtask" field) and `keys.tabIndents` (its setting, on load and when changed), `overdue.movedToToday` (each overdue task the user moved to today, alone or in a batch; [[packages/plugin/src/view/hints/report.ts#reportOverdueToToday]]) and `autoPostpone.changed`. See [[decisions#Features report events, hints interpret them]].

A hint ([[packages/plugin/src/features/hints/definitions.ts#HintDefinition]]) names a detector for its trigger and, except for the batch actions hint (see [[decisions#The batch hint doesn't retire when batch mode is used]]), one for "known", built from [[packages/plugin/src/features/hints/detectors.ts#once]], [[packages/plugin/src/features/hints/detectors.ts#streak]], [[packages/plugin/src/features/hints/detectors.ts#sequence]], [[packages/plugin/src/features/hints/detectors.ts#frequentSet]], [[packages/plugin/src/features/hints/detectors.ts#countWithin]] and [[packages/plugin/src/features/hints/detectors.ts#times]]; the hints are in [[packages/plugin/src/features/hints/definitions.ts#HINTS]]. The swipe hint is available only on touch devices and has no "Show me" ([[decisions#The hint follows taps on circles]]). The [[packages/plugin/src/features/hints/manager.ts#HintManager]] feeds every event to them, keeps the statuses and decides when a triggered hint shows: one card at a time, each hint once per session, three minutes after the last card closed, not while "Usage hints" is off, and only in an open place of its kind (a host). See [[decisions#The manager decides when a match becomes a card]] and [[decisions#Hint statuses from two saved facts and one session fact]].

The hosts are `HintHost.svelte`, mounted at the bottom of the view's main column (above the batch bar) and at the top of the "New task" dialog, above the title; they render `HintCard.svelte` and highlight the elements with the hint's `data-hint-target` for "Show me": the "Batch" button and the `⋯` button, or the "Keep open" toggle. A card in the view floats over the board from a host row of zero height, so it takes no space. The view's host shows nothing while a dialog covers the view. The batch hint names "Batch edit" in the `⋯` menu when the header has collapsed far enough to move "Batch" there.

The card puts each text into the locale string `hints.tip` ("Tip: {{text}}", "提示：{{text}}") and shows the part before the text in bold; the hint texts themselves stay plain, since locale strings outside settings carry no markup.

The card header hint counts "Select all" in card menus and the header checkbox together, but the checkbox only once per time batch mode is turned on: the click it teaches selects a card only outside batch mode. "Select all" of a list page's title reports no event, as the title has no such click.

A hint can bring buttons of its own (`actions`): the manager hands a click to the plugin, whose `runHintAction` in `main.ts` turns the setting on; the event of that change retires the hint, which closes the card. An action can have a `confirmation` instead: the card then shows a second step in the same place, with "Revert", which goes back to the first (`back`), and "Got it" ([[decisions#The auto-postpone hint confirms in its card]]).

- defines:: [[openspec:usage-hints#Hint card]]
- defines:: [[openspec:usage-hints#Hint statuses]]
- defines:: [[openspec:usage-hints#Hint pacing]]
- defines:: [[openspec:usage-hints#Known features retire hints]]
- defines:: [[openspec:usage-hints#Batch actions hint]]
- defines:: [[openspec:usage-hints#Keep open hint]]
- defines:: [[openspec:usage-hints#Pin to favorites hint]]
- defines:: [[openspec:usage-hints#Swipe hint]]
- defines:: [[openspec:usage-hints#Keys while typing hint]]
- defines:: [[openspec:usage-hints#Auto-postpone hint]]
- defines:: [[openspec:usage-hints#Card header hint]]

## Phone layout

Windows up to 760 pixels wide get a single-row header with a menu, search and `⋯` button; the sidebar becomes a drawer and secondary actions move into the `⋯` menu.

In wider windows the header and the sidebar switch separately: the header becomes the phone header when none of its breakpoints fits in the width beside the sidebar (the view's width less its padding and the sidebar's), and the sidebar becomes a drawer only if the view is also at most 760 pixels wide. In such a view a board that would get less than 360 pixels beside the sidebar switches both as well, however short the header; see [[decisions#Header and sidebar switch separately]]. [[packages/plugin/src/view/header/fit.ts#fitLayout]] decides both and sets `.qx-cmp-phone` on the header and `.qx-rail-drawer` on the root; the styles apply under the media query or these classes (mixins in `_breakpoints.scss`). The boards, their filter bar, task groups and the detail drawer also take their phone layout in any view at most 760 pixels wide, through `.qx-narrow-view` on the view's container set by [[packages/plugin/src/view/header/fit.ts#markNarrowView]] and the `view-phone` mixin; dialogs keep following the window width. See [[decisions#Phone rules follow a class on the view]].

The search box opens from the header's search button and spans the row below the header; its problem line and operator list span it too, and an operator is chosen by a tap. The header's backdrop filter makes it a stacking context, so it has a z-index between the detail drawer and the sidebar drawer (the [[view#What now]] screen lies above both); without it, what opens below the search box would lie under the board, also on desktop.

The day span, the views of "Activity" and "Completed only" are checked entries of the `⋯` menu, and so are the layouts and the groupings of "All" and of a list.

On touch devices long-press opens the task menu, swipes close drawers, and dragging tasks, lists, kanban columns, contexts and memos is off. Task rows can be swiped instead (see [[view#Phone layout#Row swipes]]). The clipboard is used there with "Cut" and "Copy" in batch mode and "Paste" in the menus of lists, days and quadrants and in the `⋯` menu ([[constraints#Touch devices and small screens]]). Tasks can be reordered there only with the commands "Move selected task up" and "down", until a touch gesture for it exists ([[decisions#Task menu without a second way to do things]]).

The `⋯` menu starts with "What now?" in every section. On the screen "‹ Back" replaces "Close", the buttons sit above the mobile toolbar, and a long press on the title opens the task menu.

The focus chip becomes a bar of its own below the header, and the `⋯` menu gets "Pause focus" or "Resume focus" and "Stop focus" while a session exists. Phones get no status bar item and no system notification; see [[constraints#No background execution on phones]].
In "Schedule" the `⋯` menu offers "Fit my day" (or "Re-fit", "Re-fit from now") with the board button's label and disabled state, both from `fitButtonState` in `packages/plugin/src/view/boards/timetable.ts`.

In "All", "My day" and "My week" the `⋯` menu offers "Board layout" or "List layout"; in the timeline it offers neither batch mode nor groups. The timeline keeps its layout on phones and scrolls sideways with the hour labels in place.

The "Add task" line is shown on phones too; its field gets a send button, since there is no Shift or Alt key to rely on, and is scrolled above the on-screen keyboard when it gets the focus. The view's containers clip their overflow instead of hiding it, so the keyboard can't scroll them out of sight; see [[constraints#On-screen keyboard scrolls clipped containers]].

- defines:: [[openspec:mobile#Phone layout]]
- defines:: [[openspec:mobile#Mobile overflow menu]]
- defines:: [[openspec:mobile#Recently deleted on phones]]
- defines:: [[openspec:activity-log#Clearing the log]]
- defines:: [[openspec:mobile#Touch gestures]]
- defines:: [[openspec:mobile#Focus timer on phones]]

On phones and in the rail drawer the event details panel spans the screen's width at the bottom, with a close button; a long-press on an event starts no batch mode.

- defines:: [[openspec:calendar-events#Events on phones]]

### Row swipes

On touch devices a task or subtask row swiped right uncovers a green "✓ Complete" strip ("Reopen" on a closed task) and completes it past 72 pixels; swiped left it reveals a tray with `⋯` for the task menu.

Touch devices means a coarse pointer, so tablets in the wide layout get swipes too.

The recognizer is [[packages/plugin/src/view/task/swipe.ts#rowSwipes]], one per board, attached in `Body.svelte` while [[packages/plugin/src/view/context.svelte.ts#QxViewContext#swipesOn]] holds ("Swipe actions" on, not in batch mode) and the board is neither "My month" nor a timeline. A touch becomes a swipe at 10 pixels if it moved 1.5 times further sideways than vertically ([[packages/plugin/src/view/mobile.ts#decideSwipe]]), never within 24 pixels of the screen's edges ([[packages/plugin/src/view/mobile.ts#nearScreenEdge]]), and never on rows edited in place or inside a container that scrolls sideways ([[packages/plugin/src/view/task/swipe.ts#lineSwipeable]]). A recognized swipe cancels the row's long press, keeps its touch events from scrolling the board and from Obsidian, and swallows the click after it, so a swipe that starts on a chip or a link only swipes.

The strip and the tray are built behind the row's line when needed and removed afterwards; the line gets an opaque background while it moves, since row tints are translucent. The tray is 56 pixels wide and stays open after a left swipe of 40 pixels; it closes on a tap anywhere (which does nothing else), on scrolling, on a swipe of another row, on a swipe back and when batch mode starts. Released rows snap back with a short transition, or at once with reduced motion. The thresholds are named constants in `packages/plugin/src/view/mobile.ts`.

See [[decisions#One gesture recognizer per board]] and [[decisions#Swipes follow the pointer, not the width]]. After an undoable action from a row, its menu or the batch bar, touch devices show the undo notice ([[task-lifecycle#Undo#Undo notice on touch devices]]).

- defines:: [[openspec:mobile#Swipe to complete]]
- defines:: [[openspec:mobile#Swipe tray]]
- defines:: [[openspec:mobile#Swipe recognition]]
- defines:: [[openspec:mobile#Where swipes apply]]

## Today panel

A second, compact view named "Today" that docks in the right sidebar and shows the day cards of "My day" from today on, so today's tasks stay in sight while writing a note.

Its header chooses "Today only", "3 days" or "7 days" (its own setting) and has "Open My day". The cards hold the same tasks in the same order as "My day", narrowed by the chosen context but not by the view's search and filters, with only open tasks; today's card has the progress bar and its own done list. Rows have no batch mode, dragging or tag filters, a click opens the [[view#Detail drawer#Details dialog]], and each card has the "Add task" line. It opens by the command "Open Today panel" or the ribbon icon's menu, and Obsidian's workspace keeps its place.

See [[decisions#Today panel as a second view type]] and [[decisions#The panel shows the day cards of My day]]; code in [[packages/plugin/src/view/panel/view.ts#TodayPanelView]], [[packages/plugin/src/view/panel/context.svelte.ts#TodayPanelContext]] and `packages/plugin/src/view/panel/TodayPanel.svelte`, with the day helpers in [[packages/shared/task-views/src/today.ts#rowsOnDay]] and [[packages/shared/task-views/src/today.ts#dayProgress]].

- defines:: [[openspec:today-panel#Opening the Today panel]]
- defines:: [[openspec:today-panel#Today panel content]]
- defines:: [[openspec:today-panel#Today panel progress]]
- defines:: [[openspec:today-panel#Task rows in the Today panel]]
- defines:: [[openspec:today-panel#Task details from the panel]]
- defines:: [[openspec:today-panel#Adding tasks in the Today panel]]
- defines:: [[openspec:today-panel#Today panel stays up to date]]
- defines:: [[openspec:today-panel#Today panel on phones]]

## Status bar item

On the desktop the plugin shows today's progress in Obsidian's status bar, such as `3/8 today · 14:30 Call Anna · 2 overdue`, or `8/8 ✓` once every task of today is done. A `0/0` count is left out, and the item is hidden when no other part is left.

It counts as the progress bar of "My day" does, in the chosen context, names the next open timed task whose time has not passed (title cut to 24 characters) and the open tasks dated before today. The plugin redraws it on every store update, a new day, saved settings and every minute. A click, Enter or Space opens the Today panel or "My day", as a setting chooses. See [[decisions#Status bar item with a chosen click action]], [[packages/shared/task-views/src/today.ts#todaySummary]], [[packages/shared/task-views/src/today.ts#statusBarText]] and [[packages/plugin/src/main.ts#QxPlugin#updateStatusBar]].

While a focus session or break exists and "Show timer in status bar" is on, the same item shows the timer instead (`18:42 · Write report`, `Break 04:12`): a click opens the focused task, or the "While you were away" dialog, and its context menu pauses, stops or skips the break. Today's progress comes back when the session ends; see [[decisions#One status bar item for Quiet Tasks]].

- defines:: [[openspec:status-bar#Today's progress in the status bar]]
- defines:: [[openspec:status-bar#Next timed task in the status bar]]
- defines:: [[openspec:status-bar#Overdue tasks in the status bar]]
- defines:: [[openspec:status-bar#Status bar item stays up to date]]
- defines:: [[openspec:status-bar#Clicking the status bar item]]
- defines:: [[openspec:focus-timer#Status bar item]]

## Report

A Markdown summary of completed and planned tasks, copied to the clipboard: daily, weekly, monthly or a year in review. Reports are meant to be pasted into a note.

The year in review summarizes a year shown in "Statistics" (totals, streak, best day and month, counts per month, list, tag and weekday) and lists no single tasks. Reports are never filtered.

The header's and the statistics board's buttons copy them, and so do the commands "Copy daily report", "Copy weekly report" and "Copy monthly report" from anywhere in Obsidian, loading the lists first if needed. The weekly and monthly commands copy the current week and month, "Report" in "My week" and "My month" the week or month shown.

The daily and weekly reports list open tasks in progress under "Working on" and waiting ones under "Waiting" before the other open tasks, each written with its own box; the counts are unchanged.

- defines:: [[openspec:statistics-and-reports#Working on and waiting in reports]]

When the focus log holds sessions in the report's period, its summary line ends with the focused time, and completed tasks with spent time show it in parentheses.

- defines:: [[openspec:statistics-and-reports#Daily report]]
- defines:: [[openspec:statistics-and-reports#Weekly report]]
- defines:: [[openspec:planning-boards#Week report]]
- defines:: [[openspec:statistics-and-reports#Monthly report]]
- defines:: [[openspec:statistics-and-reports#Year in review]]
- defines:: [[openspec:statistics-and-reports#Clipboard failure]]
- defines:: [[openspec:statistics-and-reports#Focused time in reports]]
- defines:: [[openspec:statistics-and-reports#Focused time in statistics]]

## Commands

The plugin's entries in Obsidian's command palette, to which users bind hotkeys. Each has a stable id with a prefix: `open-*`, `view-*`, `task-*`, `report-*`.

Commands that open the view, "Quick add task", "Search tasks" and the report commands work anywhere. `view-*` commands work only while the Quiet Tasks view is the active tab, and only where the shown section has the control they repeat ("Toggle batch mode" not in "My month"); `task-*` commands also need a selected task, the one in the detail drawer, or in batch mode at least one ticked task. An unavailable command is missing from the palette and its hotkey does nothing in the plugin. See [[decisions#Commands are available only where they act]].

The task commands do what the task menu's entries of the same name do, through the shared actions in [[packages/plugin/src/view/task/actions.ts]], after saving the drawer's pending edits; in batch mode those with a batch form act on all ticked tasks like the batch bar ([[decisions#Task commands act on the batch selection]]). "Move selected task to list…" opens a fuzzy list picker ([[packages/plugin/src/view/modals/listPicker.ts#MoveToListModal]]). "Move selected task up/down", "Cut selected tasks", "Copy selected tasks" and "Paste tasks" call the keyboard moves and the clipboard actions of [[packages/plugin/src/view/task/keyMove.ts#moveSelection]], [[packages/plugin/src/view/task/clipboard.ts#copyToClipboard]] and [[packages/plugin/src/view/task/clipboard.ts#pasteFromClipboard]]: the moves are available where Alt+↑/↓ move the task ([[packages/plugin/src/view/task/keyMove.ts#keyMoveApplies]]), "Paste tasks" wherever tasks can be pasted, also with nothing selected. They read and write the clipboard like the menu entries, since a command runs outside a clipboard event. None has a default hotkey, and ids never change; see [[decisions#Stable command ids with prefixes]] and [[constraints#Hotkeys are stored per command id]].

The focus timer's commands follow the same rules: "Start focus on selected task" (`task-start-focus`) is a task command for an open task that is not the focused one, while "Pause or resume focus", "Stop focus" and "Start focus on last task" (`focus-*`) work anywhere, the view closed included, but only while there is something for them to act on.

"What now?" (`open-what-now`) works anywhere: it makes the view the active tab, opening it if needed, and shows the [[view#What now]] screen.

Every section has an `open-*` command. Sections without tasks to act on ("Goals", "Recently deleted", "Activity") offer neither batch mode nor "Hide completed" nor "Paste tasks", and "Search tasks" switches from them to "All", since their own search boxes look through something else.

"Add to Quiet Tasks" (`capture-selection`) is available in a note's editor outside the reading view, and "Add task about this note" (`capture-note`) for any note shown; both are missing for list files ([[decisions#Capture not offered in list files]], [[task-lifecycle#Task lifecycle#Creating a task#Capture from notes]]).

"Next section" and "Previous section" skip "Recently deleted" and "Activity", which are not in the cycle the spec lists; from them, the cycle starts over as from a list ([[packages/plugin/src/view/sections.ts#adjacentSection]]).

Code: the table [[packages/plugin/src/commands.ts#COMMANDS]], its availability check [[packages/plugin/src/commands.ts#commandAvailable]] and the target of the task commands [[packages/plugin/src/commands.ts#taskTarget]].

- defines:: [[openspec:commands#Commands and their ids]]
- defines:: [[openspec:commands#Command availability]]
- defines:: [[openspec:commands#Search tasks command]]
- defines:: [[openspec:commands#Report commands]]
- defines:: [[openspec:commands#View commands]]
- defines:: [[openspec:commands#Section cycling]]
- defines:: [[openspec:commands#Selected task commands]]
- defines:: [[openspec:commands#Task commands in batch mode]]
- defines:: [[openspec:commands#List picker]]
- defines:: [[openspec:commands#Clipboard and keyboard move commands]]
