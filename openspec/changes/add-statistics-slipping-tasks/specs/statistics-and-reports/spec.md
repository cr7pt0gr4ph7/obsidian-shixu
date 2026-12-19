## ADDED Requirements

### Requirement: Slipping tasks

"Statistics" SHALL show a card "Slipping tasks" with the open top-level tasks that slipped the most
days, where the days slipped are the task's postponed count plus the days its date lies before
today. The card SHALL list at most 5 tasks with at least 1 day slipped, the most days first, then
the earlier date, then by title, each with a mark in its list's color, its title and "Slipped N
days". Shelved tasks SHALL be left out. The card SHALL NOT change with the shown period and SHALL be
hidden while no task qualifies. A click on a task SHALL open it in the detail drawer.

#### Scenario: Most days first
- **GIVEN** the interface is English, today is 2026-12-18, and the open tasks `a 📅 2026-12-18 [postponed::9]`, `b 📅 2026-12-20 [postponed::2]` and `c 📅 2026-12-18`
- **THEN** the card lists `a` with "Slipped 9 days", then `b` with "Slipped 2 days", and not `c`

#### Scenario: Overdue without auto-postpone
- **GIVEN** today is 2026-12-18, "Auto-postpone overdue tasks" is off, and the open task `a 📅 2026-12-11 [postponed::3]`
- **THEN** the card lists `a` with "Slipped 10 days"

#### Scenario: One day
- **GIVEN** the interface is English and an open task with `[postponed::1]` dated today
- **THEN** its row reads "Slipped 1 day"

#### Scenario: At most five
- **GIVEN** 8 open tasks with postponed counts from 1 to 8
- **THEN** the card lists the tasks with the counts 8, 7, 6, 5 and 4

#### Scenario: Shelved task
- **GIVEN** today is 2026-12-18 and the open task `a 📅 2026-12-03 [shelved::yes]`
- **THEN** the card does not list `a`

#### Scenario: Subtask
- **GIVEN** the open task `a` dated today with the open subtask `a1 [postponed::5]`
- **THEN** the card lists neither `a` nor `a1`

#### Scenario: Nothing slipped
- **GIVEN** no open task has a postponed count or a date before today
- **THEN** "Statistics" shows no "Slipping tasks" card

#### Scenario: Open a task
- **WHEN** the user clicks `a` in the card
- **THEN** `a` opens in the detail drawer and "Statistics" stays shown

#### Scenario: Not tied to the period
- **GIVEN** the card lists `a`
- **WHEN** the user shows the previous month
- **THEN** the card still lists `a`

### Requirement: Failed tasks in the period

The period summary SHALL also name the number of top-level tasks that failed in the shown period,
counted on their failure date, when there is at least one.

#### Scenario: Failed tasks
- **GIVEN** the interface is English, in November 2026 40 tasks were completed and the tasks `- [-] a ❌ 2026-11-05` and `- [-] b ❌ 2026-11-20` failed, and nothing was completed before November
- **WHEN** the period "Nov 2026" is shown
- **THEN** the summary reads "40 done · 2 failed"

#### Scenario: None failed
- **GIVEN** no task failed in the shown period
- **THEN** the summary does not mention failed tasks
