## ADDED Requirements

### Requirement: Drop area hints

While a task (or a batch selection) is dragged over the own line of a top-level task row that is split for
that drag (see task-operations "Making a task a subtask by drag and drop"), two hints SHALL be shown over
that line: "Insert as top-level task" over its left half and "Insert as sub-task" over its right half, the
one under the pointer highlighted. They SHALL be shown only while the pointer is on the line
(`.qx-task-line`), not over the rest of the row such as its shown subtasks, and not over a subtask's line,
the dragged task's own line, or a line where the setting does not apply. They SHALL NOT keep the row from
taking the drop, and SHALL go away when the pointer leaves the line, and when the task is dropped or the
drag is cancelled.

#### Scenario: Hints over the hovered line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** "Insert as top-level task" and "Insert as sub-task" are shown over the line, first the former highlighted, then the latter
- **WHEN** the user drops `q` there
- **THEN** the hints go away and `q` is the last subtask of `p`

#### Scenario: Only over the line
- **GIVEN** the expanded task `p` with the subtask `x`, and the task `q`
- **WHEN** the user drags `q` over the subtasks of `p`, over the line of `x`, or over its own line
- **THEN** no hints are shown

#### Scenario: Dragged subtask
- **WHEN** the user drags the subtask `x` over the line of the task `q`
- **THEN** both hints are shown, "Insert as top-level task" highlighted on the left half

#### Scenario: No hints where the setting is off
- **GIVEN** "Drop on the right half of a task to make it a subtask" is "Off"
- **WHEN** the user drags a task over another task's line
- **THEN** no hints are shown

## MODIFIED Requirements

### Requirement: Dragging tasks

On devices with a fine pointer, task rows SHALL be draggable; drop targets are lists in the sidebar,
list sections and columns, rows and end zones of list boards, day cards and calendar days, schedule
hour slots and matrix quadrants, and for subtasks every task row. A subtask SHALL NOT be dropped
where it would become a top-level task, except on the left half of a top-level task's line (see
task-operations "Making a task a subtask by drag and drop"). While a task is dragged over a
target, the target SHALL be highlighted (see "Drop indicators"). Dragging SHALL be disabled on touch devices.
In batch mode rows SHALL stay draggable; a selected row drags the whole selection (see "Dragging a batch
selection").

#### Scenario: Touch device
- **GIVEN** a device with a coarse pointer
- **THEN** task rows are not draggable and long-press opens the menu

#### Scenario: Drop target highlight
- **GIVEN** a device with a fine pointer
- **WHEN** the user drags a task over the list `Home` in the sidebar
- **THEN** the entry of `Home` is highlighted until the task leaves it or is dropped

#### Scenario: Dragging in batch mode
- **GIVEN** batch mode is on
- **THEN** task rows are draggable

#### Scenario: Drop targets
- **GIVEN** a device with a fine pointer
- **THEN** a dragged task can be dropped on a sidebar list, a list section or column, a row or end zone of a list board, a day card, a calendar day, a schedule hour slot or a matrix quadrant
