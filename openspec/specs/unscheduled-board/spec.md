# unscheduled-board Specification

## Purpose

Defines the "Unscheduled" section: tasks with neither a date nor a start date, grouped by list for triage.

## Requirements

### Requirement: Unscheduled board

"Unscheduled" SHALL show the top-level tasks with neither a date (`📅`/`⏳`) nor a start date (`🛫`),
by the same rule as its sidebar count (see sidebar "Section counts") and the matrix's "No date"
filter, grouped by list, each group with the list's icon, name, number of open tasks and a `⋯`
button; the `⋯` button and a right-click on the heading SHALL open the list menu. Lists without such
tasks SHALL be hidden; with none at all, "No unscheduled tasks" SHALL be shown. The search applies.

#### Scenario: Task gets a date
- **GIVEN** an undated task is shown in "Unscheduled"
- **WHEN** the user chooses "Move to today" in its menu
- **THEN** it disappears from "Unscheduled"

#### Scenario: Grouped by list
- **GIVEN** undated tasks in the lists `Inbox` and `Work`, and only dated tasks in `Home`
- **THEN** "Unscheduled" shows a group for `Inbox` and one for `Work`, each with the list's icon, name, number of open tasks and a `⋯` button, and no group for `Home`

#### Scenario: Group menu
- **WHEN** the user right-clicks the heading of the `Work` group or clicks its `⋯` button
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

#### Scenario: Task with only a start date
- **WHEN** a task has `🛫 2026-12-08` but no date
- **THEN** it is not shown in "Unscheduled" and not counted in its sidebar badge
