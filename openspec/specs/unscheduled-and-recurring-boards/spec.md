# unscheduled-and-recurring-boards Specification

## Purpose

Defines the "Unscheduled" section (tasks without a date, for triage) and the "Recurring" section
(repeating tasks grouped by their rule).

## Requirements

### Requirement: Unscheduled board

"Unscheduled" SHALL show the top-level tasks without a date (`📅`/`⏳`), grouped by list, each group
with the list's icon, name, number of open tasks and the list menu on right-click. Lists without such
tasks SHALL be hidden; with none at all, "No unscheduled tasks" SHALL be shown. The search applies.

#### Scenario: Task gets a date
- **GIVEN** an undated task is shown in "Unscheduled"
- **WHEN** the user chooses "Move to today" in its menu
- **THEN** it disappears from "Unscheduled"

#### Scenario: Grouped by list
- **GIVEN** undated tasks in the lists `Inbox` and `Work`, and only dated tasks in `Home`
- **THEN** "Unscheduled" shows a group for `Inbox` and one for `Work`, each with the list's icon, name and number of open tasks, and no group for `Home`

#### Scenario: Group menu
- **WHEN** the user right-clicks the heading of the `Work` group
- **THEN** the list menu of `Work` opens

#### Scenario: Scheduled emoji counts as a date
- **GIVEN** the task `- [ ] a ⏳ 2026-12-10`
- **THEN** it is not shown in "Unscheduled"

#### Scenario: Subtasks are not shown on their own
- **GIVEN** a dated task with an undated subtask
- **THEN** neither is shown in "Unscheduled"

#### Scenario: Nothing unscheduled
- **GIVEN** every top-level task has a date
- **THEN** "Unscheduled" shows "No unscheduled tasks"

#### Scenario: Search in Unscheduled
- **GIVEN** the undated tasks `Call bank` and `Buy paint`
- **WHEN** the user searches for `bank`
- **THEN** only `Call bank` is shown

### Requirement: Recurring board

"Recurring" SHALL show the top-level repeating tasks in columns "Every day", "Every weekday", "Every
week", "Every month", "Every year" (only when it has tasks) and "Custom" (every other rule, including
intervals such as `every 2 weeks`). Each column SHALL show its number of open tasks; all but "Custom"
SHALL have a `+` button that opens "New task" with today's date and that rule. The search and "Hide
completed" apply; a search does not show tasks that "Hide completed" hides.

#### Scenario: Interval rule
- **WHEN** a task repeats `every 2 weeks`
- **THEN** it is shown in the "Custom" column

#### Scenario: Add a daily task
- **WHEN** the user clicks `+` in "Every day"
- **THEN** "New task" opens with today's date and the repeat "Every day"

#### Scenario: Columns by rule
- **GIVEN** tasks repeating `every day`, `every weekday`, `every week`, `every month` and `每天`
- **THEN** each is shown in the column "Every day", "Every weekday", "Every week", "Every month" or "Custom", respectively

#### Scenario: Every year only with tasks
- **GIVEN** no task repeats `every year`
- **THEN** there is no "Every year" column
- **WHEN** a task gets `🔁 every year`
- **THEN** the "Every year" column is shown with it

#### Scenario: Interval of one in its column
- **WHEN** a task repeats `every 1 week`
- **THEN** it is shown in the "Every week" column

#### Scenario: Column counts
- **GIVEN** "Hide completed" is off and the "Every week" column has two open tasks and one completed task
- **THEN** its count is 2

#### Scenario: No plus in Custom
- **THEN** the "Custom" column has no `+` button

#### Scenario: Add a monthly task
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks `+` in "Every month"
- **THEN** "New task" opens with the date 2026-12-18 and the repeat "Every month"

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
