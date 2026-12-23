## MODIFIED Requirements

### Requirement: Section counts

Entries
SHALL show a count badge (hidden when zero) of open top-level tasks: "All" — all open tasks;
"Matrix" — open important or urgent tasks; "Schedule" — open tasks on today or overdue with a time; "Unscheduled"
— open tasks with neither date, start date nor deadline; "My day" — open tasks on today or overdue, blocked and waiting ones included, shelved and day-off tasks not, the same number as in the heading of today's card;
"Recurring" — open repeating tasks; "Waiting for" — open waiting tasks, subtasks included (see `waiting-for`); "Memos" — the number of memos; "Goals" — the number of active
goals. "My week", "My month" and "Statistics" SHALL show no count.

#### Scenario: Count of My day
- **GIVEN** two open tasks dated today, one overdue open task and one completed task dated today
- **THEN** "My day" shows the badge 3

#### Scenario: Counts of the task sections
- **GIVEN** today is 2026-12-18 and the open top-level tasks `A` (important, no date), `B` (dated today at `⏰ 09:00`), `C` (`🔁 every week`, dated 2026-12-20) and `D` (start date 2026-12-22 only), and a completed task `E` without a date
- **THEN** "All" shows 4, "Matrix" 1, "Schedule" 1, "Unscheduled" 1 and "Recurring" 1

#### Scenario: Subtasks are not counted
- **GIVEN** an open task with two open subtasks
- **THEN** "All" counts it as 1

#### Scenario: Memo count
- **GIVEN** the memo folder holds 5 memos
- **THEN** "Memos" shows 5

#### Scenario: Zero hidden
- **GIVEN** no open task is recurring
- **THEN** "Recurring" shows no badge

#### Scenario: Sections without a count
- **THEN** "My week", "My month" and "Statistics" never show a badge

#### Scenario: Overdue tasks in the count of Schedule
- **GIVEN** automatic postponing is off, today is 2026-12-18 and the open tasks are `- [ ] late 📅 2026-12-16 ⏰ 09:00`, `- [ ] now 📅 2026-12-18 ⏰ 11:00` and `- [ ] untimed 📅 2026-12-16`
- **THEN** "Schedule" shows the badge 2

#### Scenario: My day counts blocked and waiting tasks
- **GIVEN** today is 2026-12-05, the list `Work` with the open tasks `- [ ] a 📅 2026-12-05 ^a1`, `- [ ] b 📅 2026-12-05 [blockedBy::[[Work#^a1]]]` and `- [ ] c 📅 2026-12-05 [waiting::[[Alice]]]`
- **THEN** "My day" shows the badge 3, also when a shelved and a day-off task are on today

#### Scenario: Count of Waiting for
- **GIVEN** the open task `- [ ] a [waiting::[[Alice]]]`, an open task `p` with the open subtask `  - [ ] s [waiting::Bob]` and the completed task `- [x] d [waiting::[[Alice]]] ✅ 2026-12-05`
- **THEN** "Waiting for" shows the badge 2

#### Scenario: Goal count
- **GIVEN** the goal folder holds 3 active goals, 1 reached goal and 1 dropped goal
- **THEN** "Goals" shows 3

#### Scenario: No active goal
- **GIVEN** every goal is reached or dropped
- **THEN** "Goals" shows no badge

#### Scenario: Deadline-only tasks in the counts
- **GIVEN** today is 2026-12-18 and the open top-level tasks `- [ ] a 🗓️ 2026-12-18`, `- [ ] b 🗓️ 2026-12-15` and `- [ ] c 🗓️ 2026-12-31`
- **THEN** "My day" shows 2 and "Unscheduled" shows no badge

### Requirement: Tag tree display

With tree display on, tags SHALL be nested by `/`; parent paths that are not used as
tags themselves SHALL be shown as collapsible group rows with the number of open tasks with any tag below them, each task
counted once (hidden when zero), and in each level tags without children
SHALL come before groups. The tags without children and the groups SHALL each follow the chosen
order of "Tags": by name, or by the open tasks of the tag or group, a group counting the open tasks
with any tag below it, each task once (then by name).

#### Scenario: Nested tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is on
- **THEN** a group row `project` is shown with `a` and `b` below it

#### Scenario: Number of a tag group
- **GIVEN** the open tasks `- [ ] one #project/a #project/b`, `- [ ] two #project/b` and `- [ ] three #home #home/garden`, and the completed task `- [x] four #project/a`
- **WHEN** tree display is on
- **THEN** the group `project`, which is not a tag itself, shows 2, `a` shows 1 and `b` shows 2, and `home`, which is a tag, keeps its own number 1

#### Scenario: Tags before groups
- **GIVEN** the tags `project/a`, `home` and `area/x`
- **WHEN** tree display is on
- **THEN** `home` is shown first, then the groups `area` and `project`

#### Scenario: Group order
- **GIVEN** `#area/x` has one open task, `#project/a` has two, and the order is "Task count"
- **WHEN** tree display is on
- **THEN** the group `project` is shown before the group `area`

#### Scenario: Collapse a tag group
- **GIVEN** tree display is on and the tags `project/a` and `project/b`
- **WHEN** the user clicks the group row `project`
- **THEN** `a` and `b` are hidden, and clicking again shows them

#### Scenario: Flat tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is off
- **THEN** `project/a` and `project/b` are listed without a group row
