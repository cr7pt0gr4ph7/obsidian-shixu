## ADDED Requirements

### Requirement: Activity button

An icon button (`history`) at the bottom of the sidebar, left of the gear button and always visible like it, SHALL show
the section "Activity". Its tooltip SHALL read "Activity", and it SHALL be marked active while the section is shown.
As with the entries, a click SHALL close the sidebar drawer and leave the focus on the view.

#### Scenario: Left of the gear
- **WHEN** the sidebar is shown
- **THEN** its last row holds the "Activity" button followed by the gear button, both without a label

#### Scenario: Open Activity
- **WHEN** the user clicks the "Activity" button
- **THEN** "Activity" is shown, the button is marked active and no entry of the sidebar is

#### Scenario: Open Activity from the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps the "Activity" button
- **THEN** the drawer closes and "Activity" is shown

## MODIFIED Requirements

### Requirement: Section entries and counts

The sidebar SHALL list the sections under their group headings and mark the shown section.

#### Scenario: Switch section
- **WHEN** the user clicks "Matrix"
- **THEN** the matrix is shown and its entry is marked active

#### Scenario: Group headings
- **WHEN** the sidebar is shown
- **THEN** "All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for" and "Recently deleted" are listed under Tasks, "Memos" under Notes, "My day", "My week" and "My month" under Planning, and "Statistics" and "Goals" under Insights

#### Scenario: Open Goals
- **WHEN** the user clicks "Goals"
- **THEN** the goals are shown and the entry "Goals" is marked active

### Requirement: Section counts

Entries
SHALL show a count badge (hidden when zero) of open top-level tasks: "All" — all open tasks;
"Matrix" — open important or urgent tasks; "Schedule" — open tasks on today with a time; "Unscheduled"
— open tasks with neither date, start date nor deadline; "My day" — open actionable tasks (see "Actionable tasks" in `task-dependencies`) on today or overdue;
"Recurring" — open repeating tasks; "Waiting for" — open waiting tasks, subtasks included (see `waiting-for`); "Memos" — the number of memos; "Goals" — the number of active
goals; "Recently deleted" — the number of deleted tasks it shows, whatever their status. "My week", "My month",
"Statistics" and the "Activity" button SHALL show no count.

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
- **THEN** "My week", "My month", "Statistics" and the "Activity" button never show a badge

#### Scenario: My day counts actionable tasks only
- **GIVEN** today is 2026-12-05, the list `Work` with the open tasks `- [ ] a 📅 2026-12-05 ^a1`, `- [ ] b 📅 2026-12-05 [blockedBy::[[Work#^a1]]]` and `- [ ] c 📅 2026-12-05 [waiting::[[Alice]]]`
- **THEN** "My day" shows the badge 1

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

#### Scenario: Count of Recently deleted
- **GIVEN** today is 2026-12-20, "Keep deleted tasks" is "30 days" and the deleted tasks file holds two tasks deleted on 2026-12-19 and one deleted on 2026-11-01
- **THEN** "Recently deleted" shows the badge 2

#### Scenario: Recently deleted without a badge
- **GIVEN** no deleted task is kept
- **THEN** "Recently deleted" is listed without a badge
