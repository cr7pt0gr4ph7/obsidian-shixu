## MODIFIED Requirements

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
