# recurring-board Specification

## Purpose

Defines the "Recurring" section: repeating tasks in columns by their rule.

## Requirements

### Requirement: Recurring board

"Recurring" SHALL show the top-level repeating tasks in columns "Daily", "Every weekday", "Weekly",
"Monthly", "Yearly" (only when it has tasks) and "Custom" (every other rule, including
intervals such as `every 2 weeks`). A rule with continuations (see task-file-format "Repeat rule
syntax") SHALL be in the column of the standard rule it starts with. Each column SHALL show its number of open tasks; all but "Custom"
SHALL have a `+` button that opens "New task" with today's date and that rule. The search, the tag,
list and goal filters and the chosen context apply as on every task board (see main-view "Search",
"Tag filter", "List filter" and "Goal filter", and contexts "Chosen context narrows every board"), and
so does "Hide completed"; a search does not show tasks that "Hide completed" hides.

#### Scenario: Interval rule
- **WHEN** a task repeats `every 2 weeks`
- **THEN** it is shown in the "Custom" column

#### Scenario: Add a daily task
- **WHEN** the user clicks `+` in "Daily"
- **THEN** "New task" opens with today's date and the repeat "Daily"

#### Scenario: Columns by rule
- **GIVEN** tasks repeating `every day`, `every weekday`, `every week`, `every month` and `每天`
- **THEN** each is shown in the column "Daily", "Every weekday", "Weekly", "Monthly" or "Custom", respectively

#### Scenario: Yearly column only with tasks
- **GIVEN** no task repeats `every year`
- **THEN** there is no "Yearly" column
- **WHEN** a task gets `🔁 every year`
- **THEN** the "Yearly" column is shown with it

#### Scenario: Interval of one in its column
- **WHEN** a task repeats `every 1 week`
- **THEN** it is shown in the "Weekly" column

#### Scenario: Rule with a continuation in its column
- **WHEN** a task repeats `every month on the 15th`
- **THEN** it is shown in the "Monthly" column

#### Scenario: Column counts
- **GIVEN** "Hide completed" is off and the "Weekly" column has two open tasks and one completed task
- **THEN** its count is 2

#### Scenario: No plus in Custom
- **THEN** the "Custom" column has no `+` button

#### Scenario: Add a monthly task
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks `+` in "Monthly"
- **THEN** "New task" opens with the date 2026-12-18 and the repeat "Monthly"

#### Scenario: Search keeps completed tasks hidden
- **GIVEN** "Hide completed" is on and a completed task `Weekly report 🔁 every week`
- **WHEN** the user searches for `report` in "Recurring"
- **THEN** the completed task is not shown

#### Scenario: Search in Recurring
- **GIVEN** the open repeating tasks `Water plants` and `Weekly report`
- **WHEN** the user searches for `plants`
- **THEN** only `Water plants` is shown

#### Scenario: Subtasks with repeat rules
- **GIVEN** a task without a repeat rule with the subtask `- [ ] b 🔁 every day`
- **THEN** `b` is not shown in "Recurring"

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
