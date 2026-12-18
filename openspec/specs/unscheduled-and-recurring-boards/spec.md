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
