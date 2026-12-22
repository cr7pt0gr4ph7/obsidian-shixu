## ADDED Requirements

### Requirement: Created date coverage

The "Flow" card of "Statistics" SHALL show each of its parts only while the figures have enough
data, and the card SHALL be hidden while it has no part to show. "Time to completion" and "Age of
open tasks" SHALL be shown only when at least 20 of the tasks they are about have a created date and
these are at least half of them, and SHALL state "based on n of m tasks". "Created and completed"
SHALL be shown only when the shown period starts on or after the earliest created date of any task.
All three parts SHALL count top-level tasks without a repeat rule only.

#### Scenario: No created dates
- **GIVEN** no task has a created date
- **THEN** "Statistics" shows no "Flow" card

#### Scenario: Too few tasks
- **GIVEN** 12 tasks were completed in the shown period and all have a created date
- **THEN** the card does not show "Time to completion"

#### Scenario: Less than half
- **GIVEN** 100 tasks were completed in the shown period and 30 of them have a created date
- **THEN** the card does not show "Time to completion"

#### Scenario: Basis is stated
- **GIVEN** the interface is English, 60 tasks without a repeat rule were completed in the shown period and 42 of them have a created date
- **THEN** "Time to completion" is shown with the line "based on 42 of 60 tasks"

#### Scenario: Repeating tasks are left out
- **GIVEN** in the shown period 30 completed copies of `Water plants 🔁 every day ➕ 2026-11-01` and 5 other completed tasks with a created date
- **THEN** the card does not show "Time to completion", since only 5 tasks count

### Requirement: Time to completion

"Time to completion" SHALL show the median number of days from the created date to the completion
day of the tasks completed in the shown period that have a created date, and the number of those
tasks completed on the same day, after 1–2 days, 3–7 days, 8–30 days and more than 30 days, as
labeled bars with counts. A created date after the completion day SHALL count as 0 days.

#### Scenario: Median
- **GIVEN** the interface is English and 21 counted tasks, of which 10 took 1 day, 1 took 3 days and 10 took 10 days
- **THEN** the part reads "Median: 3 days"

#### Scenario: Spread
- **GIVEN** 21 counted tasks, of which 10 took 1 day, 1 took 3 days and 10 took 10 days
- **THEN** the bars show 0 for "same day", 10 for "1–2 days", 1 for "3–7 days", 10 for "8–30 days" and 0 for "over 30 days"

#### Scenario: Days are counted between dates
- **GIVEN** the task `- [x] a ➕ 2026-12-01 ✅ 2026-12-04`
- **THEN** it counts with 3 days

#### Scenario: Created after completion
- **GIVEN** the task `- [x] a ➕ 2026-12-06 ✅ 2026-12-04`
- **THEN** it counts with 0 days, under "same day"

#### Scenario: Follows the period
- **GIVEN** enough counted tasks in November and in December 2026
- **WHEN** the user shows "Nov 2026"
- **THEN** the median is that of the tasks completed in November

### Requirement: Created and completed

"Created and completed" SHALL show the number of tasks whose created date lies in the shown period
and the number of tasks completed in it.

#### Scenario: Counts of a month
- **GIVEN** the interface is English, the earliest created date in the vault is 2026-09-01, 30 tasks have a created date in November 2026 and 24 tasks without a repeat rule were completed in November 2026
- **WHEN** the period "Nov 2026" is shown
- **THEN** the part reads "30 created · 24 completed"

#### Scenario: Period before the first created date
- **GIVEN** the earliest created date in the vault is 2026-09-15
- **WHEN** the period "Sep 2026" is shown
- **THEN** the card does not show "Created and completed"

#### Scenario: Deleted tasks
- **GIVEN** a task created in November 2026 was deleted
- **THEN** it does not count as created

### Requirement: Age of open tasks

"Age of open tasks" SHALL show the number of open tasks with a created date that were created less
than 1 week (0 to 6 days), 1 to 4 weeks (7 to 27 days), 1 to 3 months (28 to 90 days) and more
than 3 months (91 days or more) before today, as labeled bars with counts, marked as showing the
present. It SHALL NOT change with the shown period.

#### Scenario: Spread
- **GIVEN** today is 2026-12-18 and open tasks created on 2026-12-15, 2026-12-01, 2026-10-20 and 2026-06-01, among enough open tasks with a created date
- **THEN** they count under "under 1 week", "1–4 weeks", "1–3 months" and "over 3 months"

#### Scenario: Bucket limits
- **GIVEN** today is 2026-12-18
- **THEN** an open task created on 2026-12-11 counts under "1–4 weeks", one created on 2026-11-20 under "1–3 months" and one created on 2026-09-18 under "over 3 months"

#### Scenario: Not tied to the period
- **GIVEN** the part is shown
- **WHEN** the user shows the previous year
- **THEN** its counts do not change
