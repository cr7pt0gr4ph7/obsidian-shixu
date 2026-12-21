## MODIFIED Requirements

### Requirement: Section counts

Entries
SHALL show a count badge (hidden when zero) of open top-level tasks: "All" — all open tasks;
"Matrix" — open important or urgent tasks; "Schedule" — open tasks on today with a time; "Unscheduled"
— open tasks with neither date nor start date; "My day" — open tasks on today or overdue;
"Recurring" — open repeating tasks; "Memos" — the number of memos; "Goals" — the number of active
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

#### Scenario: Goal count
- **GIVEN** the goal folder holds 3 active goals, 1 reached goal and 1 dropped goal
- **THEN** "Goals" shows 3

#### Scenario: No active goal
- **GIVEN** every goal is reached or dropped
- **THEN** "Goals" shows no badge
