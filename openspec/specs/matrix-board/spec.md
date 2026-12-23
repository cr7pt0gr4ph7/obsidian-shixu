# matrix-board Specification

## Purpose

Defines the "Matrix" section: the four Eisenhower quadrants, their filters, zooming into one
quadrant, and changing a task's priority by dragging it between quadrants.

## Requirements

### Requirement: Quadrants

"Matrix" SHALL show the top-level tasks of all lists in four quadrants: Ⅰ "Important & urgent", Ⅱ
"Important, not urgent", Ⅲ "Urgent, not important" and Ⅳ "Neither important nor urgent", each with its number of open
tasks, a `+` button and a zoom button, sorted by the current sort mode. An empty quadrant SHALL show
"No tasks" (while filtering see main-view "Nothing matches the search or filters"). A quadrant title that doesn't fit its header SHALL stay on one line and end in "…", with the
full title as its tooltip, so the count and the buttons stay visible. In batch mode each quadrant's
"select all" checkbox (see task-rows) SHALL take the place of its number Ⅰ–Ⅳ; in an empty quadrant it
SHALL be shown grayed out and disabled.

#### Scenario: Task placement
- **WHEN** a task is `[urgent::yes]` but not important
- **THEN** it is shown in quadrant Ⅲ

#### Scenario: Four quadrants
- **WHEN** "Matrix" is shown
- **THEN** it shows the quadrants Ⅰ "Important & urgent", Ⅱ "Important, not urgent", Ⅲ "Urgent, not important" and Ⅳ "Neither important nor urgent", each with its number of open tasks, a `+` button and a zoom button

#### Scenario: Long titles in narrow quadrants
- **GIVEN** a quadrant too narrow for "Neither important nor urgent" next to its count and buttons
- **THEN** the title is shortened to one line ending in "…", shows the full title as its tooltip, and the count, `+` and zoom buttons stay fully visible

#### Scenario: Checkboxes instead of numbers in batch mode
- **GIVEN** quadrant Ⅰ has a task and quadrant Ⅱ is empty
- **WHEN** the user turns batch mode on
- **THEN** no quadrant shows its number; quadrant Ⅰ shows an enabled checkbox and quadrant Ⅱ a grayed out, disabled one
- **WHEN** the user turns batch mode off
- **THEN** the numbers Ⅰ–Ⅳ are back and no checkbox is shown

#### Scenario: Tasks of all lists
- **GIVEN** an important and urgent task in `Work` and one in `Home`
- **THEN** both are shown in quadrant Ⅰ

#### Scenario: Subtasks are not placed
- **GIVEN** a task that is neither important nor urgent with an important and urgent subtask
- **THEN** the task is shown in quadrant Ⅳ and the subtask is not shown as a task of its own in quadrant Ⅰ

#### Scenario: Sorted by the sort mode
- **GIVEN** the sort mode is "Date first" and two tasks in quadrant Ⅳ dated 2026-12-20 and 2026-12-10
- **THEN** the task dated 2026-12-10 is listed first

#### Scenario: Empty quadrant
- **GIVEN** no task is important and urgent
- **THEN** quadrant Ⅰ shows "No tasks"

### Requirement: Changing priority by drag and drop

Dropping a task on a quadrant SHALL set its important and urgent flags to that quadrant's and show a
notice, also when it is dropped on the left half of a row in the quadrant: the task gets no place before that row and
the sort mode stays. A subtask SHALL become a top-level task (see task-operations "Drops that set what a card stands
for").

#### Scenario: Drag to quadrant Ⅰ
- **WHEN** the user drops a quadrant Ⅳ task on quadrant Ⅰ
- **THEN** the task is saved with both the important and the urgent field

#### Scenario: Drag to quadrant Ⅳ
- **GIVEN** the task `- [ ] a [important::yes] [urgent::yes]`
- **WHEN** the user drops it on quadrant Ⅳ
- **THEN** the line is saved as `- [ ] a` and a notice is shown

#### Scenario: Drag to quadrant Ⅱ
- **WHEN** the user drops a quadrant Ⅲ task on quadrant Ⅱ
- **THEN** the task is saved as important and no longer urgent

#### Scenario: Drop on a row
- **GIVEN** the matrix sorted by priority with a quadrant Ⅳ task and the quadrant Ⅱ task `q`
- **WHEN** the user drops the former on the left half of the line of `q`
- **THEN** it is important and not urgent, the notice "Moved to "Important, not urgent"" is shown, and the matrix is still sorted by priority

### Requirement: Zooming a quadrant

The zoom button ("Focus this quadrant") SHALL show only that quadrant over the whole board; the
button ("Back to 2×2", with the tooltip "Back to 2×2 (Esc)") or Escape SHALL return to the four quadrants.

#### Scenario: Leave with Escape
- **GIVEN** quadrant Ⅱ is zoomed
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown again

#### Scenario: Zoom in
- **WHEN** the user clicks the zoom button "Focus this quadrant" of quadrant Ⅱ
- **THEN** only quadrant Ⅱ is shown, over the whole board

#### Scenario: Back to 2×2
- **GIVEN** quadrant Ⅱ is zoomed
- **WHEN** the user clicks "Back to 2×2"
- **THEN** all four quadrants are shown again

### Requirement: Matrix filters

The matrix SHALL have its own filter bar with: a list selector ("All lists" or one list), a tag
selector ("All tags" or a tag with its open count; shared with the tag filter), date pills "All",
"Today" (on today, including multi-day tasks covering it; an overdue task is not on today), "Overdue"
(open tasks whose date or deadline is before today), "This week" (overlapping the current Monday–Sunday week, or
overdue and open), "This month" (overlapping the current month), "Postponed" (open and postponed or
overdue), "Dated" and "No date", and a date input that shows the tasks on a chosen day. While one of them is
active, the bar SHALL show how many tasks the quadrants show.

#### Scenario: Only one list
- **WHEN** the user picks the list `Work`
- **THEN** the quadrants only show tasks of `Work`

#### Scenario: Number of matching tasks
- **GIVEN** the list `Work` has the tasks `work plan` and `Report`, and the list selector is on `Work`
- **WHEN** the user searches for `work`
- **THEN** the quadrants show both tasks, `Report` by its list's name, and the filter bar says that 2 tasks match
- **WHEN** the user searches for `plan`
- **THEN** the quadrants show `work plan` only and the filter bar says that 1 task matches

#### Scenario: Tag selector
- **GIVEN** three open tasks tagged `#work`
- **WHEN** the user opens the tag selector
- **THEN** it offers "All tags" and `#work (3)`
- **WHEN** the user picks `#work (3)`
- **THEN** the quadrants show only tasks tagged `#work`, and the tag filter of the other boards is `#work` too

#### Scenario: Today pill
- **GIVEN** today is 2026-12-18, an open task dated 2026-12-18, an open task dated 2026-12-15, a completed task dated 2026-12-15 and an open task dated 2026-12-19
- **WHEN** the user picks "Today"
- **THEN** only the task dated 2026-12-18 is shown

#### Scenario: Overdue pill
- **GIVEN** today is 2026-12-18, the open tasks `a 📅 2026-12-18`, `b 📅 2026-12-15`, `c 📅 2026-12-20 🗓️ 2026-12-16` and `d 📅 2026-12-20 [postponed::2]`, and a completed task dated 2026-12-15
- **WHEN** the user picks "Overdue"
- **THEN** only `b` and `c` are shown

#### Scenario: This week pill
- **GIVEN** today is Friday 2026-12-18, open tasks dated 2026-12-14, 2026-12-20, 2026-12-21 and 2026-12-10, and a completed task dated 2026-12-10
- **WHEN** the user picks "This week"
- **THEN** the tasks dated 2026-12-14, 2026-12-20 and the open task dated 2026-12-10 are shown

#### Scenario: This month pill
- **GIVEN** today is 2026-12-18, a task dated 2026-12-02, a task `🛫 2026-11-28 📅 2026-12-03` and a task dated 2026-11-20
- **WHEN** the user picks "This month"
- **THEN** only the first two tasks are shown

#### Scenario: Postponed pill
- **WHEN** the user picks "Postponed"
- **THEN** only open tasks that were postponed or are overdue are shown

#### Scenario: Dated and No date pills
- **GIVEN** a task with a date and a task without a date
- **WHEN** the user picks "Dated"
- **THEN** only the task with a date is shown
- **WHEN** the user picks "No date"
- **THEN** only the task without a date is shown

#### Scenario: All pill
- **GIVEN** the date pill "Today" is active
- **WHEN** the user picks "All"
- **THEN** the tasks are no longer filtered by date

### Requirement: Dated and undated filter

The matrix's "Dated" date pill SHALL show the tasks with a date (`📅`/`⏳`), a start date (`🛫`) or a
deadline (`🗓️`), and "No date" the tasks with none of them, by the same rule as the sidebar count
of "Unscheduled".

#### Scenario: Task with only a start date
- **GIVEN** a task has `🛫 2026-12-08` but no date
- **WHEN** the user picks "Dated"
- **THEN** the task is shown, and it is not shown with "No date"

#### Scenario: Deadline-only task
- **GIVEN** the task `- [ ] Tax return 🗓️ 2026-12-31 [important::yes]`
- **WHEN** the user picks "Dated"
- **THEN** the task is shown, and it is not shown with "No date"

### Requirement: Resetting matrix filters

While any matrix filter is set, a "Reset" button and the number of matching tasks SHALL be shown;
"Reset" SHALL clear the list, tag and date filters.

#### Scenario: Filter by a day
- **WHEN** the user picks 2026-12-20 in the date input
- **THEN** only tasks on that day are shown and "Reset" clears the filter

#### Scenario: Match count
- **GIVEN** five tasks in the list `Work`
- **WHEN** the user picks the list `Work`
- **THEN** "Reset" is shown with the number of matching tasks, 5

#### Scenario: Reset clears all filters
- **GIVEN** the list `Work`, the tag `#billing` and the date pill "This week" are selected
- **WHEN** the user clicks "Reset"
- **THEN** "All lists", "All tags" and the date pill "All" are selected and "Reset" is no longer shown

#### Scenario: No filter
- **GIVEN** no matrix filter is set
- **THEN** neither "Reset" nor a number of matching tasks is shown

### Requirement: New task in a quadrant

The `+` button of a quadrant SHALL open "New task" with that quadrant's priority pill selected (Ⅰ
"Important & urgent", Ⅱ "Important", Ⅲ "Urgent", Ⅳ "Normal", which means no priority), the filtered
list and, when the date filter is "Today" or a chosen day, that date.

#### Scenario: Add in quadrant Ⅱ
- **WHEN** the user clicks `+` in quadrant Ⅱ
- **THEN** "New task" opens with the priority "Important" selected

#### Scenario: Add in quadrant Ⅰ with filters
- **GIVEN** the matrix is filtered to the list `Work` and the date pill "Today", and today is 2026-12-18
- **WHEN** the user clicks `+` in quadrant Ⅰ
- **THEN** "New task" opens with the priority "Important & urgent" selected, the list `Work` and the date 2026-12-18

#### Scenario: Add in quadrant Ⅳ with a chosen day
- **GIVEN** the matrix is filtered to the day 2026-12-20
- **WHEN** the user clicks `+` in quadrant Ⅳ
- **THEN** "New task" opens with the priority "Normal" (no priority) selected and the date 2026-12-20

#### Scenario: Other date pills set no date
- **GIVEN** the date pill "This week" is active
- **WHEN** the user clicks `+` in quadrant Ⅲ
- **THEN** "New task" opens with the priority "Urgent" selected and no date

### Requirement: Changing priority with the keyboard

In "Matrix", with a top-level task selected, a press of Alt+↓ SHALL move it to the next quadrant in
the order Ⅰ, Ⅱ, Ⅲ, Ⅳ and a press of Alt+↑ to the previous one, setting its important and urgent
flags and showing the notice of a drop on that quadrant (see "Changing priority by drag and drop").
The task SHALL stay selected. Nothing SHALL change in quadrant Ⅳ with Alt+↓ and in quadrant Ⅰ with
Alt+↑, and while the key is held down the task SHALL move one quadrant only. In batch mode the
selected tasks SHALL each move to the next or previous quadrant, as one undo step, with batch mode
and the selection kept. The sort mode SHALL NOT change. A selected subtask SHALL be moved among its
siblings instead (see task-operations "Keyboard moves of subtasks").

#### Scenario: To the next quadrant
- **GIVEN** the task `- [ ] a [important::yes] [urgent::yes]` is selected in "Matrix"
- **WHEN** the user presses Alt+↓
- **THEN** the line is saved as `- [ ] a [important::yes]`, a is shown in quadrant Ⅱ, still selected, and a notice is shown

#### Scenario: Through all quadrants
- **GIVEN** a task of quadrant Ⅱ is selected
- **WHEN** the user presses Alt+↓ twice, releasing the key in between
- **THEN** the task is urgent and not important after the first press, and has neither flag after the second

#### Scenario: Back up
- **GIVEN** the task `- [ ] a` is selected in quadrant Ⅳ
- **WHEN** the user presses Alt+↑
- **THEN** the line is saved as `- [ ] a [urgent::yes]`

#### Scenario: Last quadrant
- **GIVEN** a task of quadrant Ⅳ is selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

#### Scenario: Held key
- **GIVEN** a task of quadrant Ⅰ is selected
- **WHEN** the user holds Alt+↓ down
- **THEN** the task is in quadrant Ⅱ and stays there

#### Scenario: Sort mode kept
- **GIVEN** the sort mode is "Priority first"
- **WHEN** the user moves a task to another quadrant with Alt+↓
- **THEN** the sort mode is still "Priority first"

#### Scenario: Batch selection
- **GIVEN** batch mode is on with a task of quadrant Ⅰ and a task of quadrant Ⅲ selected
- **WHEN** the user presses Alt+↓ and then undoes once
- **THEN** after the key press the tasks are in quadrants Ⅱ and Ⅳ with batch mode on, and after the undo both have their previous flags

### Requirement: Actionable filter in the matrix

The filter bar of the matrix SHALL have a toggle pill "Actionable" after the date pills. While it is
on, the quadrants SHALL show only actionable tasks (see "Actionable tasks" in `task-dependencies`),
on top of the list, tag and date filters. It SHALL count as a set matrix filter: the "Reset" button
and the number of matching tasks are shown, and "Reset" SHALL turn it off.

#### Scenario: Hide blocked and waiting tasks
- **GIVEN** the list `Work` with the open important tasks `- [ ] a ⏫ ^a1`, `- [ ] b ⏫ [blockedBy::[[Work#^a1]]]` and `- [ ] c ⏫ [waiting::[[Alice]]]`
- **WHEN** the user turns "Actionable" on
- **THEN** the quadrant of important tasks shows only `a`

#### Scenario: Together with a date pill
- **GIVEN** "Actionable" is on
- **WHEN** the user picks "Today"
- **THEN** only actionable tasks on today or overdue are shown

#### Scenario: Reset turns it off
- **GIVEN** "Actionable" is on and no other matrix filter is set
- **THEN** "Reset" and the number of matching tasks are shown
- **WHEN** the user clicks "Reset"
- **THEN** "Actionable" is off and blocked and waiting tasks are shown again
