## MODIFIED Requirements

### Requirement: Dragging in Recurring

The rows of "Recurring" SHALL be draggable to the sidebar, onto other columns, and onto other rows, whose right half
takes them as subtasks (see task-operations "Manual order of subtasks" and "Making a task a subtask by drag and drop").
A task dropped on a column (its heading, its body or the left half of a row's line) SHALL get the column's repeat
rule, without a notice, and a subtask SHALL become a top-level task (see task-operations "Drops that set what a card
stands for"). A finer rule that belongs to the column already, such as "every month on the 15th" in "Monthly", SHALL
stay. The hint over a row SHALL say when another repeat rule is replaced (see task-rows "Drop area hints"). The
columns have no order of their own, so the task gets no place in them. The column "Custom" stands for no single rule
and SHALL refuse a dragged task, without a mark; its rules are set in the detail drawer.

#### Scenario: Drop on another column
- **GIVEN** the daily task `a` and the weekly task `b`
- **WHEN** the user drags `a` over the column "Weekly" and drops it there
- **THEN** the column is highlighted, then `a` repeats every week and keeps its date, and one undo makes it a daily task again

#### Scenario: Finer rule of the same column
- **GIVEN** the task `a 🔁 every month on the 15th`
- **WHEN** the user drops it on the column "Monthly"
- **THEN** nothing changes

#### Scenario: Custom
- **GIVEN** the daily task `a` and the task `b 🔁 every 2 weeks`
- **WHEN** the user drags `a` over the heading of "Custom" and the left half of the line of `b`
- **THEN** nothing is marked, and dropping it there changes nothing

#### Scenario: Subtask on a column
- **GIVEN** the subtask `s` of the daily task `a`
- **WHEN** the user drops `s` on the column "Weekly"
- **THEN** `s` is a top-level task right after `a` and repeats every week

#### Scenario: Drop on a sidebar list
- **GIVEN** the daily task `a` in `Home`
- **WHEN** the user drags it onto the list `Work` in the sidebar
- **THEN** it is moved to `Work` and stays in the column "Daily"
