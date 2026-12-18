# list-boards Specification

## Purpose

Defines the "All" section (list layout and kanban layout), the single-list section, their quick
filters, and how a group of task rows shows its completed tasks.

## Requirements

### Requirement: Layout switch

"All" SHALL be shown in the list layout or the kanban layout; the header button ("Board" / "List")
SHALL switch between them and the choice SHALL be saved.

#### Scenario: Switch to the board
- **WHEN** the user clicks "Board" in "All"
- **THEN** the kanban layout is shown, also after a restart

### Requirement: List layout

The list layout SHALL show one collapsible section per list in list order, with the list's icon (opens
"List appearance"), name, number of open tasks, a `+` button (new task in this list), a `⋯` menu and
the list menu on right-click. Clicking the section header SHALL collapse or expand it for the session.
While a search, tag or quick filter (other than "All" and "Favorites") is active, lists without
matching tasks SHALL be hidden. Each section SHALL accept dropped tasks, which move to that list.

#### Scenario: Filter hides empty lists
- **GIVEN** only the list `Work` has important tasks
- **WHEN** the user picks the quick filter "Important"
- **THEN** only the `Work` section is shown

### Requirement: Kanban layout

The kanban layout SHALL show an "All" column with the tasks of all lists, one column per list (with
icon, name, open count, `+` and `⋯`) and a "New list" column. Dragging a column header onto another
column SHALL reorder the lists; dropping a task on a column SHALL move it to that list.

#### Scenario: Reorder columns
- **WHEN** the user drags the header of column C onto column A
- **THEN** C is placed before A, in the board and in the sidebar

### Requirement: Single list

Clicking a list in the sidebar SHALL show only that list's tasks in one column, with the list's name
and icon in the header. If the list no longer exists, the first list SHALL be shown.

#### Scenario: Show a list
- **WHEN** the user clicks the list `Home` in the sidebar
- **THEN** the board shows only the tasks of `Home`

### Requirement: Quick filters

The list boards SHALL show the quick filters "All", "Today" (tasks on today, including multi-day
tasks covering it), "Postponed" (open tasks that were postponed or are overdue), "Important", "Urgent",
"Recurring" and — in "All" only — "Favorites" (only pinned lists; with none pinned an empty state is
shown). Quick filters SHALL apply to top-level tasks, and choosing one SHALL clear the tag filter.

#### Scenario: Postponed filter
- **WHEN** the user picks "Postponed"
- **THEN** only open tasks that were postponed or are overdue are shown

#### Scenario: Favorites filter
- **GIVEN** the lists `Work` and `Home`, with `Work` pinned
- **WHEN** the user picks "Favorites" in "All"
- **THEN** only `Work` is shown

### Requirement: Tag pills

After the quick filters, the list boards SHALL show pills for the 8 tags with the most open tasks;
clicking a tag pill SHALL toggle the tag filter.

#### Scenario: Tag pill
- **WHEN** the user clicks the pill `#work` twice
- **THEN** the tag filter is set and cleared again

### Requirement: Completed tasks in a group

In each list section or column, open tasks SHALL be listed first. Completed and failed tasks SHALL
never be mixed in with them: when they are shown ("Hide completed" off, or a search query entered;
see main-view "Hide completed tasks"), they SHALL follow in a "Completed (n)" group, newest completion
first and tasks without a completion date by their date. The groups of "Unscheduled" and the columns
of "Recurring" SHALL do the same. With no tasks to show, "No tasks" SHALL be shown.

#### Scenario: Hidden by default
- **GIVEN** "Hide completed" is on and no search is entered
- **THEN** no "Completed (n)" group is shown, and a list whose tasks are all completed shows "No tasks"

#### Scenario: Shown with Hide completed off
- **GIVEN** a list with two open tasks and three completed tasks
- **WHEN** the user turns "Hide completed" off
- **THEN** the two open tasks are listed, followed by a collapsed "Completed (3)" group

### Requirement: Expanding the completed group

The "Completed (n)" group SHALL be collapsed by default; clicking its heading SHALL expand or
collapse it. Each section or column SHALL keep its state and number of shown tasks until the view is
reopened. While a search query is entered the group SHALL be expanded and hold only matching tasks.
An expanded group SHALL show 20 tasks and a "Load more (n left)" button that shows 30 more each time.

#### Scenario: Load more
- **GIVEN** a list with 45 completed tasks and its completed group expanded
- **WHEN** the user clicks "Load more"
- **THEN** 45 completed tasks are listed

#### Scenario: Search expands the group
- **WHEN** the user searches for `invoice`
- **THEN** the "Completed (n)" group is expanded and lists only completed tasks mentioning "invoice"

### Requirement: Drag and drop in list boards

On devices with a fine pointer, top-level task rows in the list boards SHALL accept dropped tasks
(placed before the row) and an end zone below the open tasks SHALL accept tasks (placed at the end of
the list); see task-operations "Manual order within lists".

#### Scenario: Drop at the end
- **WHEN** the user drops a task on the end zone of the list `Home`
- **THEN** the task becomes the last task of `Home` and the sort mode switches to "Manual"
