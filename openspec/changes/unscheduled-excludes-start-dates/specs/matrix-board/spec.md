## ADDED Requirements

### Requirement: Dated and undated filter

The matrix's "Dated" date pill SHALL show the tasks with a date (`📅`/`⏳`) or a start date (`🛫`), and
"No date" the tasks with neither, by the same rule as "Unscheduled".

#### Scenario: Task with only a start date
- **GIVEN** a task has `🛫 2026-12-08` but no date
- **WHEN** the user picks "Dated"
- **THEN** the task is shown, and it is not shown with "No date"
