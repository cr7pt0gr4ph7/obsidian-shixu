## MODIFIED Requirements

### Requirement: Recurring board

"Recurring" SHALL show the top-level repeating tasks in columns by the period of their rule, whatever
its interval, weekdays, day of the month, `when done` or end: "Daily" (days, and rules that repeat
within a day such as `every 3 hours`), "Every weekday" (`every [N] weekday(s)`), "Weekly" (also
`every tue, fri`), "Monthly", "Yearly" (also rules on months such as `every January on the 15th`;
only when it has tasks) and "Custom" (custom rules the plugin does not understand). Each column SHALL show its number of open tasks; all but "Custom"
SHALL have a `+` button that opens "New task" with today's date and that rule. The search and "Hide
completed" apply; a search does not show tasks that "Hide completed" hides.

#### Scenario: Interval rule
- **WHEN** a task repeats `every 2 weeks`
- **THEN** it is shown in the "Weekly" column

#### Scenario: Add a daily task
- **WHEN** the user clicks `+` in "Daily"
- **THEN** "New task" opens with today's date and the repeat "Daily"

#### Scenario: Columns by rule
- **GIVEN** tasks repeating `every day`, `every weekday`, `every week`, `every month` and `每天`
- **THEN** each is shown in the column "Daily", "Every weekday", "Weekly", "Monthly" or "Custom", respectively

#### Scenario: Yearly column only with tasks
- **GIVEN** no task repeats `every year`
- **THEN** there is no "Yearly" column
- **WHEN** a task gets `🔁 every year`
- **THEN** the "Yearly" column is shown with it

#### Scenario: Interval of one in its column
- **WHEN** a task repeats `every 1 week`
- **THEN** it is shown in the "Weekly" column

#### Scenario: Column counts
- **GIVEN** "Hide completed" is off and the "Weekly" column has two open tasks and one completed task
- **THEN** its count is 2

#### Scenario: No plus in Custom
- **THEN** the "Custom" column has no `+` button

#### Scenario: Add a monthly task
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks `+` in "Monthly"
- **THEN** "New task" opens with the date 2026-12-18 and the repeat "Monthly"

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

#### Scenario: New rules in their period's column
- **GIVEN** tasks repeating `every week on Monday, Thursday`, `every month on the 2nd last Friday`, `every 10 days when done`, `every April and December on the 1st and 24th` and `每月15号`
- **THEN** each is shown in the column "Weekly", "Monthly", "Daily", "Yearly" or "Custom", respectively

#### Scenario: Skipped occurrences are not counted
- **GIVEN** "Hide completed" is off and the "Weekly" column has one open task and one skipped occurrence
- **THEN** its count is 1
