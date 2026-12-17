# task-rows Specification

## Purpose

Defines how a task is shown as a row on every board and what the user can do with it there:
complete it, open it, rename it, expand its subtasks, use its menu, drag it, and select it in
batch mode.

## Requirements

### Requirement: Row content

A task row SHALL show a completion circle in its list's color (`✓` for completed, `✕` for failed),
the title with `[[wikilinks]]` rendered as clickable links (`[[target|alias]]` shows the alias), the
number of completed subtasks (`1/3`) if it has subtasks, and right-aligned meta information.

#### Scenario: Wikilink with alias
- **WHEN** a task is titled `Read [[Book notes|notes]]`
- **THEN** the row shows "Read notes" with "notes" as a link

### Requirement: Row meta information

For an
open task the meta SHALL be: a note icon (tooltip: the note), its tags as chips, the repeat rule
(`↻ Every week`), its date (relative, e.g. "Today", "Tomorrow", a weekday, `12/9 Wed`) with its time,
a multi-day range, or "From <date>" for a start date only, and "Postponed N days" if it was postponed
or is overdue. Overdue dates SHALL be highlighted.

#### Scenario: Overdue task
- **GIVEN** today is 2026-12-05 and auto-postpone is off
- **WHEN** the row of `- [ ] a 📅 2026-12-03` is shown
- **THEN** its date is highlighted as overdue and it shows "Postponed 2 days"

### Requirement: Meta of completed tasks

For a completed or failed task the meta SHALL be
"Completed <date> <weekday>" or "Failed <date> <weekday>". Open important and urgent tasks SHALL be
marked by priority color.

#### Scenario: Completed task
- **WHEN** a task completed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Completed 2026-12-05 Sat"

### Requirement: Row actions

Clicking the circle SHALL complete or reopen the task. Clicking the row SHALL open it in the detail
drawer. Clicking a wikilink SHALL open the linked note. Clicking a tag chip SHALL toggle that tag
filter. Double-clicking the title SHALL edit it in place: Enter or leaving the field saves a changed,
non-empty title, Escape cancels.

#### Scenario: Rename in place
- **WHEN** the user double-clicks a title, types `New title` and presses Enter
- **THEN** the task is saved with the title `New title`

### Requirement: Subtasks in rows

A task with subtasks SHALL show a chevron that expands or collapses its subtasks for the session.
Expanded subtasks SHALL be indented with open subtasks first and the completed ones behind a
"Completed subtasks (n)" toggle, which is open while a search is active.

#### Scenario: Expand subtasks
- **WHEN** the user clicks the chevron of a task with two open and one completed subtask
- **THEN** the two open subtasks and a "Completed subtasks (1)" toggle are shown

### Requirement: Task menu

Right-clicking a row or its circle, or long-pressing it for 500 ms on a touch device (cancelled if the
finger moves more than 10 pixels; the device vibrates briefly), SHALL open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Move to today", "Move to tomorrow", "Postpone one
week"; "Move to list" with a submenu of the other lists; "Edit details"; "Open file"; "Delete".

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

### Requirement: Dragging tasks

On devices with a fine pointer, task rows SHALL be draggable; drop targets are lists in the sidebar,
list sections and columns, rows and end zones of list boards, day cards and calendar days, schedule
hour slots and matrix quadrants. While a task is dragged over a target, the target SHALL be
highlighted. Dragging SHALL be disabled in batch mode and on touch devices.

#### Scenario: Touch device
- **GIVEN** a device with a coarse pointer
- **THEN** task rows are not draggable and long-press opens the menu

### Requirement: Batch mode

The header's "Batch" button (or the mobile menu) SHALL toggle batch mode. In batch mode top-level rows
SHALL show checkboxes instead of circles, clicking a row SHALL toggle its selection, the detail
drawer SHALL be closed, and a bar SHALL show "n selected" with the batch actions (see
task-operations). Leaving batch mode SHALL clear the selection.

#### Scenario: Select by clicking rows
- **GIVEN** batch mode is on
- **WHEN** the user clicks two rows
- **THEN** both are checked and the bar shows "2 selected"
