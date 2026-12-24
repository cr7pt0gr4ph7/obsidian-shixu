## ADDED Requirements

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

## MODIFIED Requirements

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
