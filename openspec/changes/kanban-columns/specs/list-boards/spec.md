## ADDED Requirements

### Requirement: Columns choice

In the kanban layout the header SHALL show a "Columns" control next to "Layout": in "All" with
"List", "Status" and "Quadrant", in a single list with "Status" and "Quadrant". "All" SHALL start
with "List", a single list with "Status". The mobile "⋯" menu SHALL offer the same choices. Columns
other than "List" SHALL have neither the "All" column nor the "New list" column. Every column SHALL
show its name, its number of open tasks and a `+` button, which opens "New task" with the column's
value preset. On phones the columns SHALL be stacked.

#### Scenario: Choices in All
- **GIVEN** "All" in the kanban layout
- **THEN** "Columns" offers "List", "Status" and "Quadrant", with "List" chosen

#### Scenario: Choices in a list
- **GIVEN** the list `Home` in the kanban layout
- **THEN** "Columns" offers "Status" and "Quadrant", with "Status" chosen

#### Scenario: Not in the list layout
- **GIVEN** "All" in the list layout
- **THEN** the header has no "Columns" control

#### Scenario: New task in a column
- **WHEN** the user clicks `+` in the column "In progress" of the list `Home`
- **THEN** "New task" opens with the list `Home`, and the task it creates is written as `- [/] …`

### Requirement: Status columns

With the columns "Status", the board SHALL show the columns "To do" (statuses of the types Open and
Unknown), "In progress", "Waiting" (type Waiting/Blocked) and "Done" (types Completed and Failed),
and a column "Other" (type Other) only while a task with such a status is shown. Dropping a task on
a column SHALL set the first status of the column's type ("Done": Completed; see task-statuses
"Setting a status"); a task already in the column SHALL keep its status. Dropping on the left half
of a row SHALL also place the task before that row if both are in the same list. The "Done" column
SHALL always show its tasks, newest completion first, 20 at a time with "Load more", and the header
SHALL NOT show "Hide completed" on a status board.

#### Scenario: Columns
- **GIVEN** the list `Home` with `- [ ] a`, `- [?] b`, `- [!] c`, `- [/] d`, `- [&] e`, `- [x] f ✅ 2026-12-05` and `- [-] g ❌ 2026-12-04`
- **THEN** "To do" holds `a`, `b` and `c`, "In progress" holds `d`, "Waiting" holds `e`, "Done" holds `f` and `g`, and there is no "Other" column

#### Scenario: Start by dropping
- **WHEN** the user drops `- [ ] a` on the column "In progress"
- **THEN** the line becomes `- [/] a`

#### Scenario: Complete by dropping
- **GIVEN** today is 2026-12-05
- **WHEN** the user drops `- [/] Review 📅 2026-12-05 🔁 every week` on the column "Done"
- **THEN** the task is completed with `✅ 2026-12-05` and an open copy dated 2026-12-12 is in "To do"

#### Scenario: Reopen by dropping
- **WHEN** the user drops `- [x] f ✅ 2026-12-05` on the column "To do"
- **THEN** the line becomes `- [ ] f`

#### Scenario: Drop within the column keeps the status
- **WHEN** the user drops `- [?] b` on the row of `- [ ] a` in "To do"
- **THEN** `b` is still `- [?] b` and is placed before `a`

#### Scenario: Other column
- **GIVEN** the user added the status "Idea" with the box `I` and the type Other
- **WHEN** the list holds `- [I] Podcast`
- **THEN** the board has a column "Other" with `Podcast`

#### Scenario: Done ignores Hide completed
- **GIVEN** "Hide completed" is on in the task boards
- **WHEN** a status board is shown
- **THEN** the "Done" column lists its completed tasks and the header has no "Hide completed" control

#### Scenario: No dragging on touch devices
- **GIVEN** a device with a coarse pointer only
- **THEN** cards cannot be dragged, and the status is set from the status menu

### Requirement: Quadrant columns

With the columns "Quadrant", the board SHALL show one column per quadrant of the matrix, with the
quadrant's name and the tasks the matrix puts there. Dropping a task on a column SHALL set its
important and urgent flags as dropping it on that quadrant of the matrix does (see matrix-board
"Changing priority by drag and drop").

#### Scenario: Drop on a quadrant column
- **WHEN** the user drops `- [ ] a` on the column of the important and urgent quadrant
- **THEN** `a` is important and urgent

### Requirement: Storing layout and columns

The layout and the columns of "All" SHALL be saved in the settings. Those of a list SHALL be saved
in the settings while "Store list appearance in frontmatter" is off, following the list when it is
renamed in the plugin, and in the list file's frontmatter while it is on (see task-lists "Layout and
columns in the frontmatter").

#### Scenario: In the settings
- **GIVEN** "Store list appearance in frontmatter" is off
- **WHEN** the user picks "Board" and "Quadrant" for the list `Work`
- **THEN** `Work.md` is unchanged and `Work` is shown as a quadrant board after a restart

## MODIFIED Requirements

### Requirement: Layout switch

"All" and every single list SHALL be shown in the list layout or the kanban layout. The header SHALL
have one "Layout" control for this, which every section with more than one layout uses for its own
layouts; in "All" and in a single list it SHALL offer "List" and "Board". The choice SHALL be saved
for "All" and for each list separately (see "Storing layout and columns").

#### Scenario: Switch to the board
- **WHEN** the user picks "Board" in the "Layout" control of "All"
- **THEN** the kanban layout is shown, also after a restart

#### Scenario: Switch back to the list
- **GIVEN** "All" is shown in the kanban layout
- **WHEN** the user picks "List"
- **THEN** the list layout is shown, also after a restart

#### Scenario: Per list
- **GIVEN** "All" and the list `Home` are shown in the list layout
- **WHEN** the user picks "Board" while the list `Work` is shown
- **THEN** `Work` is shown in the kanban layout, also after a restart, and "All" and `Home` stay in the list layout

### Requirement: Kanban layout

With the columns "List" (see "Columns choice"), the kanban layout SHALL show an "All" column with the tasks of all lists, one column per list (with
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
and icon in the header: in one column in the list layout, or in the columns chosen for the list in the
kanban layout (see "Columns choice"). If the list no longer exists, the first list SHALL be shown, with its name and
icon in the header.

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
- **GIVEN** the list `Home` with `- [ ] a` and `- [/] b`
- **WHEN** the user picks "Board" and the columns "Status" while `Home` is shown
- **THEN** the board shows `a` in "To do" and `b` in "In progress", and no task of another list
