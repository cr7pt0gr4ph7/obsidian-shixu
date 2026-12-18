## MODIFIED Requirements

### Requirement: Unscheduled board

"Unscheduled" SHALL show the top-level tasks with neither a date (`📅`/`⏳`) nor a start date (`🛫`),
by the same rule as its sidebar count (see sidebar "Section counts") and the matrix's "No date"
filter, grouped by list, each group with the list's icon, name,
number of open tasks and the list menu on right-click. Lists without such tasks SHALL be hidden;
with none at all, "No unscheduled tasks" SHALL be shown. The search applies.

#### Scenario: Task gets a date
- **GIVEN** an undated task is shown in "Unscheduled"
- **WHEN** the user chooses "Move to today" in its menu
- **THEN** it disappears from "Unscheduled"

#### Scenario: Task with only a start date
- **WHEN** a task has `🛫 2026-12-08` but no date
- **THEN** it is not shown in "Unscheduled" and not counted in its sidebar badge
