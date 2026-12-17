# matrix-board Specification

## Purpose

Defines the "Matrix" section: the four Eisenhower quadrants, their filters, zooming into one
quadrant, and changing a task's priority by dragging it between quadrants.

## Requirements

### Requirement: Quadrants

"Matrix" SHALL show the top-level tasks of all lists in four quadrants: Ⅰ "Important & urgent", Ⅱ
"Important, not urgent", Ⅲ "Urgent, not important" and Ⅳ "Neither important nor urgent", each with its number of open
tasks, a `+` button and a zoom button, sorted by the current sort mode. An empty quadrant SHALL show
"No tasks".

#### Scenario: Task placement
- **WHEN** a task is `[urgent::yes]` but not important
- **THEN** it is shown in quadrant Ⅲ

### Requirement: Changing priority by drag and drop

Dropping a task on a quadrant SHALL set its important and urgent flags to that quadrant's and show a
notice.

#### Scenario: Drag to quadrant Ⅰ
- **WHEN** the user drops a quadrant Ⅳ task on quadrant Ⅰ
- **THEN** the task is saved with both the important and the urgent field

### Requirement: Zooming a quadrant

The zoom button ("Focus this quadrant") SHALL show only that quadrant over the whole board; the
button ("Back to 2×2") or Escape SHALL return to the four quadrants.

#### Scenario: Leave with Escape
- **GIVEN** quadrant Ⅱ is zoomed
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown again

### Requirement: Matrix filters

The matrix SHALL have its own filter bar with: a list selector ("All lists" or one list), a tag
selector ("All tags" or a tag with its open count; shared with the tag filter), date pills "All",
"Today" (on today or overdue and open), "This week" (overlapping the current Monday–Sunday week, or
overdue and open), "This month" (overlapping the current month), "Postponed" (open and postponed or
overdue), "Dated" and "No date", and a date input that shows the tasks on a chosen day.

#### Scenario: Only one list
- **WHEN** the user picks the list `Work`
- **THEN** the quadrants only show tasks of `Work`

### Requirement: Resetting matrix filters

While any matrix filter is set, a "Reset" button and the number of matching tasks SHALL be shown;
"Reset" SHALL clear the list, tag and date filters.

#### Scenario: Filter by a day
- **WHEN** the user picks 2026-12-20 in the date input
- **THEN** only tasks on that day are shown and "Reset" clears the filter

### Requirement: New task in a quadrant

The `+` button of a quadrant SHALL open "New task" with that quadrant's priority, the filtered list
and, when the date filter is "Today" or a chosen day, that date.

#### Scenario: Add in quadrant Ⅱ
- **WHEN** the user clicks `+` in quadrant Ⅱ
- **THEN** "New task" opens with the priority "Important" selected
