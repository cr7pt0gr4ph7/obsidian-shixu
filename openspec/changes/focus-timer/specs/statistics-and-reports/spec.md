## ADDED Requirements

### Requirement: Focused time in statistics

Once the focus log holds a session, "Statistics" SHALL show a card "Focused time" with the time
focused today, the time focused this week (Monday to today) compared with last week, and the time
focused in the last 30 days per list and per tag, longest first. Days are taken from the focus log
(see focus-timer "Focus log"). A session SHALL count for its list and for each of its tags; sessions
without tags SHALL be listed as "No tag". Without any session the card SHALL NOT be shown.

#### Scenario: Today and this week
- **GIVEN** today is Saturday 2026-12-19 and the focus log has sessions of 25m and 50m on 2026-12-19, 2h on 2026-12-15 and 1h on 2026-12-10
- **THEN** the card shows 1h15m for today, 3h15m for this week and 1h for last week

#### Scenario: Per list and tag
- **GIVEN** the focus log has, in the last 30 days, `25m [[Work]] Write report [tags::client, deep]` and `1h [[Home]] Taxes`
- **THEN** the card lists `Home` 1h before `Work` 25m, and the tags "No tag" 1h, `#client` 25m and `#deep` 25m

#### Scenario: No sessions yet
- **GIVEN** the focus log does not exist
- **THEN** "Statistics" shows no "Focused time" card

#### Scenario: Subtask sessions count for the list
- **GIVEN** the focus log has `25m [[Work]] Write report › Outline` today
- **THEN** today's 25m count for `Work`, and the number of completed tasks is unchanged

### Requirement: Focused time in reports

When the period of a report has focus sessions, its summary line SHALL end with
` | **Focused**: <time>` (daily: today; weekly: Monday to Sunday; monthly: the month). In all three
reports a completed task with spent time SHALL be followed by that time in parentheses, the task's
own plus its subtasks'. Without sessions and spent time the reports SHALL be unchanged.

#### Scenario: Daily report with focused time
- **GIVEN** the interface is English, today is Saturday 2026-12-19, `Pay rent [spent::45m]` in `Home` was completed today, nothing else is dated today, earlier or tomorrow, and the focus log has 1h10m of sessions today
- **THEN** the daily report has the line `- **Done today**: 1 | **To follow up**: 0 | **Focused**: 1h10m` and lists `- [x] [Home] Pay rent (45m)`

#### Scenario: Weekly report with focused time
- **GIVEN** today is Saturday 2026-12-19 and the focus log has 5h20m of sessions from 2026-12-14 to 2026-12-20
- **THEN** the summary line of the weekly report ends with ` | **Focused**: 5h20m`

#### Scenario: Monthly report with spent time
- **GIVEN** `A [spent::2h]` in `Work` was completed on 2026-11-03
- **WHEN** the report for November 2026 is generated
- **THEN** it lists `  - [x] A (2026-11-03) (2h)`

#### Scenario: Report without focus
- **GIVEN** the focus log has no session today and no task completed today has spent time
- **THEN** the daily report has no `**Focused**` and no times in parentheses
