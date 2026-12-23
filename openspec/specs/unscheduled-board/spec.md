# unscheduled-board Specification

## Purpose

Defines the "Unscheduled" section: tasks with neither a date nor a start date, grouped by list for triage.

## Requirements

### Requirement: Unscheduled board

"Unscheduled" SHALL show the top-level tasks with neither a date (`📅`/`⏳`), a start date (`🛫`) nor
a deadline (`🗓️`), by the same rule as its sidebar count (see sidebar "Section counts") and the
matrix's "No date" filter, grouped by list, each group with the same heading as a section of "All" (see list-boards "List layout"): the list's icon
(opens "List appearance"), name, number of open tasks, a `+` for a new task and a `⋯` button. The `+` SHALL open "New task"
with the list chosen and no date; the `⋯` button and a right-click on the heading SHALL open the list
menu; clicking the heading SHALL collapse or expand the group for the session, apart from the section of the list in "All". Lists without such
tasks SHALL be hidden; with none at all, "No unscheduled tasks" SHALL be shown (while filtering see main-view "Nothing matches the search or filters"). The search, the tag,
list and goal filters and the chosen context apply as on every task board (see main-view "Search",
"Tag filter", "List filter" and "Goal filter", and contexts "Chosen context narrows every board").

The header (see main-view "Header search and toggles") SHALL have the toggle button "Show
deadline-only tasks", off by default. While
it is on, the board SHALL also show the open and completed top-level tasks that have a deadline but
neither a date nor a start date, in the groups of their lists, with their deadline mark. The toggle
SHALL be saved like the other view preferences and SHALL NOT change the sidebar count.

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

#### Scenario: Collapse a group
- **WHEN** the user clicks the heading of the `Work` group
- **THEN** its tasks are hidden while the heading keeps its number of open tasks, and the `Work` section of "All" stays expanded
- **WHEN** the user clicks it again
- **THEN** its tasks are shown

#### Scenario: Appearance from the icon of a group
- **WHEN** the user clicks the list icon in the heading of the `Work` group
- **THEN** "List appearance" opens for `Work` and the group is not collapsed

#### Scenario: New task in a group
- **WHEN** the user clicks `+` in the heading of the `Work` group and saves the task `Buy paint`
- **THEN** `Work` contains `- [ ] Buy paint` without a date, and the group lists it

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

#### Scenario: Deadline-only task hidden by default
- **GIVEN** a new installation and the tasks `- [ ] a` and `- [ ] Tax return 🗓️ 2026-12-31`
- **THEN** "Unscheduled" shows `a` only, and its sidebar badge shows 1

#### Scenario: Show deadline-only tasks
- **GIVEN** the tasks `- [ ] a` and `- [ ] Tax return 🗓️ 2026-12-31`
- **WHEN** the user turns "Show deadline-only tasks" on
- **THEN** "Unscheduled" shows `a` and `Tax return`, the latter with its deadline mark, and the sidebar badge still shows 1

#### Scenario: Task with a date and a deadline stays hidden
- **GIVEN** "Show deadline-only tasks" is on and the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** it is not shown in "Unscheduled"

#### Scenario: Toggle survives a restart
- **GIVEN** the user turned "Show deadline-only tasks" on
- **WHEN** Obsidian restarts
- **THEN** the toggle is still on

### Requirement: Dragging in Unscheduled

The groups of "Unscheduled" SHALL take dragged tasks as the list sections of "All" do: on the heading the
task is moved to that list, and on a row, between two rows or below the last one it is placed there in the
list (see task-rows "Drop indicators", list-boards "Drag and drop in list boards" and task-operations "Manual
order within lists"). A dragged list SHALL be placed next to the group's list. A task dropped on a group SHALL
stay unscheduled.

#### Scenario: Drop on a heading
- **GIVEN** the undated tasks `a` and `b` in `Home` and `w` in `Work`
- **WHEN** the user drags `a` over the heading of `Work`
- **THEN** the group `Work` is outlined
- **WHEN** the user drops it there
- **THEN** `Work.md` lists `w`, `a`

#### Scenario: Drop between rows
- **GIVEN** the undated tasks `a` in `Home` and `v`, `w` in `Work`
- **WHEN** the user drags `a` into the gap between `v` and `w`
- **THEN** a line is shown above `w`, and dropping `a` there places it between them in `Work.md`

#### Scenario: Subtask over a group
- **WHEN** the user drags a subtask over the heading of a group or between its rows
- **THEN** nothing is marked, and dropping it there changes nothing
