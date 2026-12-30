# list-boards Specification

## Purpose

Defines the "All" section (List, Board and Matrix layouts, grouped by list or by status), the single-list
section, their quick filters, and how a group of task rows shows its completed tasks.

## Requirements

### Requirement: Layout switch

"All" and every single list SHALL be shown in the List, the Board (kanban) or the Matrix layout. The
header SHALL have one layout button for this, which every section with more than one layout uses for
its own layouts. The button SHALL show the current layout. A click SHALL go to the next layout (List,
Board, Matrix, then List again), and a long press SHALL offer the layouts in a menu (see main-view
"Header mode menus"). The choice SHALL be saved for "All" and for each list separately (see "Storing
layout and grouping").

#### Scenario: Switch to the board
- **GIVEN** "All" is shown in the List layout
- **WHEN** the user clicks the layout button, which reads "List"
- **THEN** the kanban layout is shown and the button reads "Board", also after a restart

#### Scenario: Switch back to the list
- **GIVEN** "All" is shown in the kanban layout
- **WHEN** the user clicks the layout button twice
- **THEN** the Matrix layout is shown after the first click and the List layout after the second, also after a restart

#### Scenario: Cycle through the layouts
- **GIVEN** "All" is shown in the List layout
- **WHEN** the user clicks the layout button three times
- **THEN** it reads "Board", "Matrix" and "List" again

#### Scenario: Per list
- **GIVEN** "All" and the list `Home` are shown in the List layout
- **WHEN** the user switches to "Board" while the list `Work` is shown
- **THEN** `Work` is shown in the kanban layout, also after a restart, and "All" and `Home` stay in the List layout

### Requirement: List layout

The list layout SHALL show one collapsible section per list in list order, with the list's icon (opens
"Edit list"), name, number of open tasks, a `+` button (new task in this list), a `⋯` menu and
the list menu on right-click. Clicking the section header SHALL collapse or expand it for the session.
While a context (or "Unassigned") is chosen, or a search, tag or quick filter (other than "All" and
"Favorites") is active, lists without matching tasks SHALL be hidden, and "No matches" SHALL be shown when no list is left. Each section SHALL accept dropped tasks, which move to that list.

#### Scenario: Filter hides empty lists
- **GIVEN** only the list `Work` has important tasks
- **WHEN** the user picks the quick filter "Important"
- **THEN** only the `Work` section is shown

#### Scenario: One section per list
- **GIVEN** the lists `Inbox`, `Work` and `Home`, in this order
- **WHEN** "All" is shown in the list layout
- **THEN** there is one section per list in the order `Inbox`, `Work`, `Home`, each header showing the list's icon, name, number of open tasks, a `+` button and a `⋯` button

#### Scenario: Section icon opens Edit list
- **WHEN** the user clicks the icon in the header of the `Work` section
- **THEN** "Edit list" opens for `Work` and the section is not collapsed

#### Scenario: New task from a section
- **WHEN** the user clicks `+` in the header of the `Home` section
- **THEN** "New task" opens with the list `Home` preset

#### Scenario: Section menu
- **WHEN** the user clicks `⋯` in the header of the `Home` section, or right-clicks the header
- **THEN** the list menu of `Home` opens

#### Scenario: Collapse a section
- **WHEN** the user clicks the header of the `Work` section
- **THEN** the tasks of `Work` are hidden
- **WHEN** the user clicks the header again
- **THEN** the tasks of `Work` are shown again

#### Scenario: Collapsed state is not saved
- **GIVEN** the user collapsed the `Work` section
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** the `Work` section is expanded

#### Scenario: Search hides empty lists
- **GIVEN** only the list `Work` has a task mentioning "invoice"
- **WHEN** the user searches for `invoice`
- **THEN** only the `Work` section is shown

#### Scenario: Tag filter hides empty lists
- **GIVEN** only the list `Home` has tasks tagged `#errand`
- **WHEN** the user picks the tag `#errand`
- **THEN** only the `Home` section is shown

#### Scenario: Chosen context hides empty lists
- **GIVEN** the context `Work` with the tag `work`, and only the list `Work` has tasks tagged `#work`
- **WHEN** the user chooses `Work`
- **THEN** only the `Work` section is shown

#### Scenario: All keeps empty lists
- **GIVEN** the list `Home` has no tasks to show
- **WHEN** the quick filter is "All", no context is chosen and no search or tag filter is active
- **THEN** the `Home` section is shown, with the line "Add task" and no task rows

#### Scenario: Drop on a section
- **GIVEN** a task in the list `Inbox`
- **WHEN** the user drops it on the `Work` section
- **THEN** the task is moved to the list `Work`

### Requirement: Kanban layout

Grouped by list (see "Grouping choice"), the kanban layout SHALL show an "All" column with the tasks of all lists, one column per list (with
icon, name, open count, `+` and `⋯`) and a "New list" column. Dragging a column header onto another
column SHALL reorder the lists; dropping a task on a column SHALL move it to that list. A task
dropped on the left half of a row's line in the "All" column SHALL be placed before that row in that row's list, as in
the column of that list, and the row SHALL show the line. Clicking `⋯`
or right-clicking a column header SHALL open the list menu.

#### Scenario: Reorder columns
- **WHEN** the user drags the header of column C onto column A
- **THEN** C is placed before A, in the board and in the sidebar

#### Scenario: Columns of the board
- **GIVEN** the lists `Inbox` and `Work`
- **WHEN** "All" is shown in the kanban layout
- **THEN** the board shows an "All" column with the tasks of both lists, a column for `Inbox` and one for `Work`, each with its icon, name, number of open tasks, `+` and `⋯`, and a "New list" column at the end

#### Scenario: Column menu
- **WHEN** the user right-clicks the header of the `Work` column or clicks its `⋯` button
- **THEN** the list menu of `Work` opens, starting with "New task"

#### Scenario: New list column
- **WHEN** the user clicks the "New list" column and enters `Garden`
- **THEN** the list `Garden` is created and shown as a new column

#### Scenario: Drop a task on a column
- **GIVEN** a task in the list `Inbox`
- **WHEN** the user drops it on the `Work` column
- **THEN** the task is moved to the list `Work`

#### Scenario: Drop on a row of the column All
- **GIVEN** the task `a` in `Home` and the tasks `x` and `y` in `Work`
- **WHEN** the user drags `a` onto the left half of the line of `y` in the "All" column
- **THEN** the hint reads "Insert as top-level task", a line is shown above `y`, and `Work` then holds `x`, `a`, `y`

### Requirement: Single list

Clicking a list in the sidebar SHALL show only that list's tasks, with the list's name
and icon in the header, in the layout and the grouping chosen for the list (see "Grouping choice"). Grouped by
list, its List layout SHALL show its tasks in one column, and its Board layout SHALL show the list's own column
only, without the columns "All" and "New list". If the list no longer exists, the first list SHALL be shown, with
its name and icon in the header.

#### Scenario: Show a list
- **WHEN** the user clicks the list `Home` in the sidebar
- **THEN** the board shows only the tasks of `Home`

#### Scenario: List header
- **WHEN** the user clicks the list `Home` in the sidebar
- **THEN** the header shows the icon and the name of `Home`

#### Scenario: List no longer exists
- **GIVEN** the list `Home` is shown
- **WHEN** the file of `Home` is deleted
- **THEN** the board shows the first list, and the header shows its icon and name

#### Scenario: A list as a status board
- **GIVEN** the list `Home` with `- [ ] a` and `- [/] b`, shown in the List layout
- **WHEN** the user switches `Home` to "Board"
- **THEN** the board is grouped by status and shows `a` in "To do" and `b` in "In progress", and no task of another list

#### Scenario: A list's board by list
- **GIVEN** the list `Home` in the Board layout, grouped by list
- **THEN** the board has the column of `Home` only, with only the tasks of `Home`, and no "All" or "New list" column

### Requirement: Quick filters

The list boards SHALL show the quick filters "All", "Today" (tasks on today, including multi-day
tasks covering it; an overdue task is not on today), "Overdue" (open tasks whose date or deadline is
before today, see task-operations "Overdue by deadline"), "Postponed" (open tasks that were postponed or are overdue), "Important", "Urgent",
"Recurring", "In progress" (tasks whose status has the type In progress), "Waiting" (open tasks whose status has the type Waiting/Blocked or that wait for someone, see `waiting-for`), "Actionable" (open tasks that are neither blocked nor waiting, see "Actionable tasks" in `task-dependencies`) and — in "All" only — "Favorites" (only pinned lists; with none pinned an empty state is
shown). Quick filters SHALL apply to top-level tasks, and choosing one SHALL clear the tag filter.
The chosen quick filter SHALL stay highlighted for as long as it applies, also when a tag, list or goal
filter is added; "All" SHALL be highlighted only while neither a quick filter nor such a filter is active.

#### Scenario: Postponed filter
- **WHEN** the user picks "Postponed"
- **THEN** only open tasks that were postponed or are overdue are shown

#### Scenario: Favorites filter
- **GIVEN** the lists `Work` and `Home`, with `Work` pinned
- **WHEN** the user picks "Favorites" in "All"
- **THEN** only `Work` is shown

#### Scenario: Today filter includes multi-day tasks
- **GIVEN** today is 2026-12-18 and a task `- [ ] Trip 🛫 2026-12-17 📅 2026-12-19`
- **WHEN** the user picks "Today"
- **THEN** the task `Trip` is shown, along with the tasks dated 2026-12-18

#### Scenario: Today filter leaves out overdue tasks
- **GIVEN** today is 2026-12-18 and the open tasks `a 📅 2026-12-18` and `b 📅 2026-12-15`
- **WHEN** the user picks "Today"
- **THEN** only `a` is shown

#### Scenario: Overdue filter
- **GIVEN** today is 2026-12-18, the open tasks `a 📅 2026-12-18`, `b 📅 2026-12-15`, `c 📅 2026-12-20 🗓️ 2026-12-16` and `d 📅 2026-12-20 [postponed::2]`, and the completed task `e 📅 2026-12-15`
- **WHEN** the user picks "Overdue"
- **THEN** only `b` and `c` are shown

#### Scenario: Quick filter and tag are both highlighted
- **GIVEN** the quick filter "Today" is active
- **WHEN** the user clicks the pill `#work`
- **THEN** both "Today" and `#work` are highlighted, "All" is not, and only today's tasks tagged `#work` are shown

#### Scenario: Important, Urgent and Recurring filters
- **WHEN** the user picks "Important", "Urgent" or "Recurring"
- **THEN** only important tasks, only urgent tasks or only recurring tasks are shown, respectively

#### Scenario: All filter
- **GIVEN** the quick filter "Important" is active
- **WHEN** the user picks "All"
- **THEN** the tasks are no longer filtered by a quick filter

#### Scenario: Favorites only in All
- **WHEN** a single list is shown
- **THEN** the quick filters do not include "Favorites"

#### Scenario: Favorites with no pinned list
- **GIVEN** no list is pinned
- **WHEN** the user picks "Favorites" in "All"
- **THEN** an empty state asking to pin a list is shown instead of the lists

#### Scenario: Filters apply to top-level tasks
- **GIVEN** a task that is not important with an important subtask
- **WHEN** the user picks "Important"
- **THEN** the task is not shown

#### Scenario: Quick filter clears the tag filter
- **GIVEN** the tag filter `#work` is active
- **WHEN** the user picks "Urgent"
- **THEN** the tag filter is cleared and all urgent tasks are shown

#### Scenario: Actionable filter
- **GIVEN** the list `Work` with the open tasks `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]]` and `- [ ] c [waiting::[[Alice]]]`, and the completed task `- [x] d ✅ 2026-12-05`
- **WHEN** the user picks "Actionable"
- **THEN** only `a` is shown

#### Scenario: In progress filter
- **GIVEN** the tasks `- [ ] a`, `- [/] b` and `- [x] c ✅ 2026-12-05`
- **WHEN** the user picks "In progress"
- **THEN** only `b` is shown

#### Scenario: Waiting filter
- **GIVEN** the tasks `- [ ] a`, `- [&] b` and `- [ ] c [waiting::[[Alice]]]`
- **WHEN** the user picks "Waiting"
- **THEN** `b` and `c` are shown

### Requirement: Tag pills

After the quick filters, the list boards SHALL show pills for the 8 tags with the most open tasks, each
with the icon `hash` in place of the `#`; clicking a tag pill SHALL toggle the tag filter.

#### Scenario: Tag pill
- **WHEN** the user clicks the pill `#work` twice
- **THEN** the tag filter is set and cleared again

#### Scenario: Top eight tags
- **GIVEN** open tasks with ten different tags
- **WHEN** a list board is shown
- **THEN** pills for the 8 tags with the most open tasks follow the quick filters

### Requirement: Completed tasks in a group

In each list section or column, open tasks SHALL be listed first. Completed and failed tasks SHALL
never be mixed in with them: when they are shown ("Hide completed" off, or a search query entered;
see main-view "Hide completed tasks"), they SHALL follow in a "Completed (n)" group, newest completion
first and tasks without a completion date by their date, newest date first. The groups of "Unscheduled" and the columns
of "Recurring" SHALL do the same. With no tasks to show, "No tasks" SHALL be shown, unless the
section or column shows the "Add task" line instead (see inline-add-row "Add task line").

#### Scenario: Hidden by default
- **GIVEN** "Hide completed" is on and no search is entered
- **THEN** no "Completed (n)" group is shown, and a list whose tasks are all completed shows no task rows

#### Scenario: Shown with Hide completed off
- **GIVEN** a list with two open tasks and three completed tasks
- **WHEN** the user turns "Hide completed" off
- **THEN** the two open tasks are listed, followed by a collapsed "Completed (3)" group

#### Scenario: Order of the completed group
- **GIVEN** "Hide completed" is off and a list with tasks completed on 2026-12-10 and 2026-12-15 and a completed task without a completion date
- **WHEN** the user expands the "Completed (3)" group
- **THEN** the task completed on 2026-12-15 is listed first, then the one completed on 2026-12-10, then the one without a completion date

#### Scenario: Undated completed tasks by their date
- **GIVEN** "Hide completed" is off and two completed tasks without a completion date, dated 2026-12-12 and 2026-12-08
- **WHEN** the user expands the "Completed (2)" group
- **THEN** the task dated 2026-12-12 is listed first, then the one dated 2026-12-08

#### Scenario: Failed tasks in the group
- **GIVEN** "Hide completed" is off and a list with an open task and a failed task `- [-] Call back`
- **THEN** `Call back` is listed in the "Completed (1)" group, not among the open tasks

#### Scenario: Same grouping in Unscheduled and Recurring
- **GIVEN** "Hide completed" is off
- **WHEN** "Unscheduled" or "Recurring" is shown
- **THEN** each group or column lists its open tasks first, followed by a "Completed (n)" group

#### Scenario: Empty list
- **GIVEN** a list without tasks
- **WHEN** batch mode is on, so the section has no "Add task" line
- **THEN** its section shows "No tasks"

### Requirement: Expanding the completed group

The "Completed (n)" group SHALL be collapsed by default; clicking its heading SHALL expand or
collapse it. Each section or column SHALL keep its state and number of shown tasks until the view is
reopened. While a search query is entered the group SHALL hold only matching tasks, and SHALL also be
expanded when no open task of its section or column matches. Clicking its heading during a search SHALL
expand or collapse it until the search changes, without changing its state without a search.
An expanded group SHALL show 20 tasks and a "Load more (n left)" button that shows 30 more each time.

#### Scenario: Load more
- **GIVEN** a list with 45 completed tasks and its completed group expanded
- **WHEN** the user clicks "Load more"
- **THEN** 45 completed tasks are listed

#### Scenario: Search expands the group
- **GIVEN** a list in which only completed tasks mention "invoice"
- **WHEN** the user searches for `invoice`
- **THEN** the "Completed (n)" group is expanded and lists only completed tasks mentioning "invoice"

#### Scenario: Open tasks match too
- **GIVEN** a list with a collapsed completed group, and an open and a completed task that mention "invoice"
- **WHEN** the user searches for `invoice`
- **THEN** the open task is listed and the "Completed (1)" group stays collapsed

#### Scenario: Click the heading during a search
- **GIVEN** a search has expanded a "Completed (n)" group that was collapsed before
- **WHEN** the user clicks the group's heading
- **THEN** the group is collapsed
- **WHEN** the user changes the search, and still only completed tasks of the list match
- **THEN** the group is expanded again
- **WHEN** the user clears the search
- **THEN** the group is collapsed, as before the search

#### Scenario: Collapsed by default
- **GIVEN** "Hide completed" is off and a list with completed tasks
- **THEN** its "Completed (n)" group is collapsed
- **WHEN** the user clicks the group's heading twice
- **THEN** the group is expanded and collapsed again

#### Scenario: First twenty tasks
- **GIVEN** a list with 45 completed tasks
- **WHEN** the user expands its completed group
- **THEN** 20 completed tasks are listed, followed by "Load more (25 left)"

#### Scenario: State kept until reopening
- **GIVEN** the list `Work` has 60 completed tasks, and the user expanded its completed group and clicked "Load more"
- **WHEN** the user switches to "Matrix" and back to "All"
- **THEN** the group is still expanded with 50 tasks shown
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** the group is collapsed

### Requirement: Drag and drop in list boards

On devices with a fine pointer, top-level task rows in the list boards SHALL accept dropped tasks
(placed before the row) and an end zone below the open tasks SHALL accept tasks (placed at the end of
the list), in a kanban column the foot with its "Add task" line; see task-operations "Manual order within lists". A task dropped elsewhere in a section's or
column's body SHALL be placed between two open tasks as task-rows "Drop indicators" describes.

#### Scenario: Drop at the end
- **WHEN** the user drops a task on the end zone of the list `Home`
- **THEN** the task becomes the last task of `Home` and the sort mode switches to "Manual"

#### Scenario: Drop on a task row
- **GIVEN** a device with a fine pointer and the tasks `A` and `B` in the list `Home`
- **WHEN** the user drops a task `C` on the row of `B`
- **THEN** `C` is placed before `B` in `Home`

#### Scenario: No dragging on touch devices
- **GIVEN** a device with a coarse pointer only
- **THEN** task rows in the list boards cannot be dragged

#### Scenario: End of a kanban column
- **WHEN** the user drags a task over the "Add task" line at the foot of the column `Work`
- **THEN** a line is shown there, and dropping the task makes it the last task of `Work`

### Requirement: Grouping rules

Grouping SHALL be defined by the `groupingRules` setting, a list of rules, each with `enabled`,
`header` and `match`. `match` is a search expression; the only supported form is `#tag`, which
SHALL match tasks with that tag or a tag nested below it (`#Projects` matches `#Projects/External`),
ignoring case. A task SHALL belong to the first enabled rule it matches. Disabled rules and rules
whose `match` is not supported SHALL be ignored. A rule with an empty header SHALL use its `match` as
header.

#### Scenario: First matching rule wins
- **GIVEN** the enabled rules "Work" (`#Work`) and "Urgent" (`#urgent`), in this order
- **WHEN** a task is tagged `#urgent #Work`
- **THEN** the task belongs to "Work"

#### Scenario: Nested tags
- **GIVEN** the enabled rule "Projects" (`#Projects`)
- **THEN** tasks tagged `#Projects/External` and `#projects` belong to "Projects", and a task tagged `#ProjectsOld` does not

#### Scenario: Disabled and unsupported rules
- **GIVEN** the rule "Work" (`#Work`) is disabled and the rule "Words" has the match `Work`
- **THEN** no task belongs to either rule

### Requirement: Group headers in a task group

Unless the "Groups" button is set to "No grouping", a group of task rows (in "All", a single list, "Unscheduled" and
"Recurring") SHALL show a group header before every row whose group differs from the group of the row
before it, among the open tasks and among the shown completed tasks. Rows that match no grouping rule SHALL get
no header at the start, and an "Other" header after rows of a group. Grouping SHALL NOT change the
order of the tasks, so the same header can appear more than once.

#### Scenario: Headers between runs of tasks
- **GIVEN** the rules "Header 1" (`#one`) and "Header 2" (`#two`), "Group by grouping rules" chosen, and the list `Home` with the tasks `Task 1`, `Task 2`, `Task 3` tagged `#one` and `Task 4` tagged `#two`, in this order
- **THEN** the `Home` section shows "Header 1", `Task 1`, `Task 2`, `Task 3`, "Header 2", `Task 4`

#### Scenario: Moving a task does not regroup
- **GIVEN** the list from "Headers between runs of tasks" in manual order
- **WHEN** the user drops `Task 4` on the row of `Task 2`
- **THEN** the `Home` section shows "Header 1", `Task 1`, "Header 2", `Task 4`, "Header 1", `Task 2`, `Task 3`

#### Scenario: Ungrouped tasks
- **GIVEN** the rule "Work" (`#Work`) and the tasks `a`, `b` tagged `#Work` and `c`, in this order
- **THEN** the section shows "Work", `a`, `b`, "Other", `c`
- **GIVEN** instead the order `c`, `a`, `b`
- **THEN** the section shows `c`, "Work", `a`, `b`

#### Scenario: No headers without grouping
- **GIVEN** the rule "Work" (`#Work`) and "No grouping"
- **THEN** no group headers are shown

### Requirement: Grouping by context or list

With "Group by context", the group of a task SHALL be the first context it belongs to (see contexts), in the manual
order of "My contexts", with the context's name as header. Tasks in no context SHALL get no header at the start, and the
header "Unassigned" after rows of a context. Without contexts, no headers SHALL be shown. With "Group by list", the group
of a task SHALL be its list, with the list's name as header. Cards that hold the tasks of one list only (the list
sections and list columns of "All" and "Unscheduled", and the page of a list) SHALL then show no headers. The headers
SHALL be placed as described in "Group headers in a task group", without changing the order of the tasks.

#### Scenario: By context
- **GIVEN** the contexts "Job" (`#Work`) and "Private" (`#home`), in this order, "Group by context", and the list `Home` in manual order with `a` tagged `#home #Work`, `b`, `c` tagged `#home` and `d` with a subtask tagged `#Work`
- **THEN** the `Home` section shows "Job", `a`, "Unassigned", `b`, "Private", `c`, "Job", `d`

#### Scenario: By list
- **GIVEN** "Group by list", and `a1` and `a2` of the list `A` and `b1` of the list `B`, all repeated every day and planned for today, in this order
- **THEN** today's card in "My day" and the "Daily" column of "Recurring" show "A", `a1`, `a2`, "B", `b1`

#### Scenario: Cards of one list
- **GIVEN** "Group by list" and tasks in the lists `A` and `B`
- **THEN** the sections of "All" and the page of `A` show no group headers
- **WHEN** the user groups "All" by status
- **THEN** its "To do" section shows the headers "A" and "B"

### Requirement: Groups button

The header SHALL show a "Groups" button in "All", single lists, "Unscheduled" and "Recurring", and
in the planning boards "My day", "My week" and "My month" (see the planning-boards spec), with
Lucide's `group` icon in every mode. A click SHALL go to the next of the modes "No grouping", "Group by context", "Group
by list" and "Group by grouping rules", and from the last back to the first. The button SHALL be shown as active unless
"No grouping" is chosen, and its tooltip SHALL name the mode. After a click, a notice SHALL name the new mode, such as
"Switched to 'No grouping'", and replace the notice of the click before; choosing a mode in a menu SHALL show no notice. Its menu (see main-view "Header mode menus") and the mobile
"⋯" menu SHALL offer the four modes, each with an icon of its own and the current one ticked; the button's menu also has
"Edit rules". The choice SHALL apply to all
boards and be saved (`groupTasks`: `none`, `context`, `list` or `rules`); "No grouping" is the default. The on/off choice
saved by earlier versions SHALL be read as "Group by grouping rules" (on) or "No grouping" (off).

#### Scenario: Cycle through the groupings
- **GIVEN** the context "Job" (`#Work`), the rule "Work" (`#Work`), a task tagged `#Work` in "All", and "No grouping"
- **WHEN** the user clicks "Groups"
- **THEN** the header "Job" is shown above the task and the button is shown as active
- **WHEN** the user clicks "Groups" two more times
- **THEN** the header "Work" is shown above the task, also after a restart
- **WHEN** the user clicks "Groups" once more
- **THEN** no group headers are shown and the button is not shown as active

#### Scenario: Notice after a click
- **GIVEN** "Group by list" is chosen
- **WHEN** the user clicks "Groups" twice
- **THEN** the notice "Switched to 'Group by grouping rules'" is replaced by "Switched to 'No grouping'"

#### Scenario: No notice from the menu
- **WHEN** the user chooses "Group by list" in the menu of "Groups"
- **THEN** the grouping changes without a notice

#### Scenario: Choice of an earlier version
- **GIVEN** the settings saved by an earlier version hold `groupTasks: true`
- **THEN** "Group by grouping rules" is chosen

#### Scenario: In the planning boards
- **WHEN** "My day", "My week" or "My month" is shown
- **THEN** the header has a "Groups" button

#### Scenario: Not in the schedule
- **WHEN** "Schedule" is shown
- **THEN** the header has no "Groups" button

### Requirement: Grouping choice

In the List and the Board layout of "All" and of a single list, the header SHALL show a grouping button
next to the layout button, which shows the current grouping, "By status" or "By list". A click SHALL
switch to the other grouping, and a long press SHALL offer both in a menu. The Matrix layout SHALL
have no grouping button. Each layout SHALL keep its own grouping: grouped by list, "All" shows one
section (List) or one column (Board) per list; grouped by status, it shows the status groups (see
"Status groups"). The List layouts SHALL start grouped by list, the Board layout of "All" grouped by
list, and the Board layout of a list grouped by status. The mobile "⋯" menu SHALL offer the layouts
and the groupings. Grouped by status, a board SHALL have neither the "All" column nor the "New
list" column. Every group SHALL show its name, its number of open tasks and a `+` button, which
opens "New task" with the group's status preset. On phones the columns SHALL be stacked.

#### Scenario: Defaults
- **GIVEN** "All" and the list `Home` in the Board layout, with no grouping chosen
- **THEN** "All" is grouped by list, with the column "All", and `Home` is grouped by status

#### Scenario: Per layout
- **GIVEN** "All" in the List layout, grouped by list
- **WHEN** the user switches it to "By status", then to the Board layout
- **THEN** the Board layout is still grouped by list, and back in the List layout it is grouped by status, also after a restart

#### Scenario: Not in the Matrix layout
- **GIVEN** "All" in the Matrix layout
- **THEN** the header has no grouping button

#### Scenario: New task in a group
- **WHEN** the user clicks `+` in the group "In progress" of the list `Home`
- **THEN** "New task" opens with the list `Home`, and the task it creates is written as `- [/] …`

### Requirement: Status groups

Grouped by status, the board SHALL show the groups "To do" (statuses of the types Open and
Unknown), "In progress", "Waiting" (type Waiting/Blocked) and "Done" (types Completed and Failed),
and a group "Other" (type Other) only while a task with such a status is shown: as columns in the
Board layout, and as collapsible sections, one below the other, in the List layout. Each group's
count SHALL be its open tasks, and for "Done" the tasks it holds. Dropping a task on a group SHALL
set the first status of the group's type ("Done": Completed; see task-statuses "Setting a status");
a task already in the group SHALL keep its status. Dropping on the left half of a row SHALL also
place the task before that row if both are in the same list. The "Done" group SHALL always show its
tasks, newest completion first, 20 at a time with "Load more", and the header SHALL NOT show "Hide
completed" while the board is grouped by status.

#### Scenario: Groups
- **GIVEN** the list `Home` with `- [ ] a`, `- [?] b`, `- [!] c`, `- [/] d`, `- [&] e`, `- [x] f ✅ 2026-12-05` and `- [-] g ❌ 2026-12-04`
- **THEN** "To do" holds `a`, `b` and `c`, "In progress" holds `d`, "Waiting" holds `e`, "Done" holds `f` and `g`, and there is no "Other" group

#### Scenario: Sections in the List layout
- **GIVEN** the list `Home` in the List layout, grouped by status
- **THEN** the groups are sections one below the other, a click on a group's header collapses it, and dropping a task on a section sets its status

#### Scenario: Start by dropping
- **WHEN** the user drops `- [ ] a` on the group "In progress"
- **THEN** the line becomes `- [/] a`

#### Scenario: Complete by dropping
- **GIVEN** today is 2026-12-05
- **WHEN** the user drops `- [/] Review 📅 2026-12-05 🔁 every week` on the group "Done"
- **THEN** the task is completed with `✅ 2026-12-05` and an open copy dated 2026-12-12 is in "To do"

#### Scenario: Reopen by dropping
- **WHEN** the user drops `- [x] f ✅ 2026-12-05` on the group "To do"
- **THEN** the line becomes `- [ ] f`

#### Scenario: Drop within the group keeps the status
- **WHEN** the user drops `- [?] b` on the row of `- [ ] a` in "To do"
- **THEN** `b` is still `- [?] b` and is placed before `a`

#### Scenario: Other group
- **GIVEN** the user added the status "Idea" with the box `I` and the type Other
- **WHEN** the list holds `- [I] Podcast`
- **THEN** the board has a group "Other" with `Podcast`

#### Scenario: Done ignores Hide completed
- **GIVEN** "Hide completed" is on in the task boards
- **WHEN** a board grouped by status is shown
- **THEN** the "Done" group lists its completed tasks and the header has no "Hide completed" control

#### Scenario: No dragging on touch devices
- **GIVEN** a device with a coarse pointer only
- **THEN** cards cannot be dragged, and the status is set from the status menu

### Requirement: Matrix layout

The Matrix layout SHALL show the Eisenhower matrix as the "Matrix" section does (see matrix-board),
with its filters: in "All" with the tasks of all lists, in a single list with that list's tasks only
and without the list filter. Tasks added there SHALL go to the shown list.

#### Scenario: Matrix of All
- **GIVEN** "All" in the Matrix layout
- **THEN** the four quadrants show the tasks of all lists, as in the "Matrix" section

#### Scenario: Matrix of a list
- **GIVEN** the list `Home` in the Matrix layout
- **THEN** the quadrants show only the tasks of `Home`, and dropping `- [ ] a` on the important and urgent quadrant makes it important and urgent

### Requirement: Storing layout and grouping

The layout and the groupings of "All" SHALL be saved in the settings. Those of a list SHALL be saved
in the settings while "Store list appearance in frontmatter" is off, following the list when it is
renamed in the plugin, and in the list file's frontmatter while it is on (see task-lists "Layout and
grouping in the frontmatter").

#### Scenario: In the settings
- **GIVEN** "Store list appearance in frontmatter" is off
- **WHEN** the user switches the list `Work` to "Board" and "By list"
- **THEN** `Work.md` is unchanged and `Work` is shown as a board with its own column after a restart
