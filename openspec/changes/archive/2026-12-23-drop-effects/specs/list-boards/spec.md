## MODIFIED Requirements

### Requirement: Kanban layout

The kanban layout SHALL show an "All" column with the tasks of all lists, one column per list (with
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
