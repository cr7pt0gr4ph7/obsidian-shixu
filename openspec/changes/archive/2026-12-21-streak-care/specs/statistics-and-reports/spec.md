## MODIFIED Requirements

### Requirement: Streak and open tasks cards

"Statistics" SHALL also show a card with the streak: the number of days with at least one completion,
counted back from today until a day without a completion ends it, where today and the days named in
"Rest in the streak" do not end it. The streak SHALL NOT be limited to a number of days. Below the
number the card SHALL read "Complete a task today to start one" for a streak of 0; otherwise
"Resting today" when today is a rest day or a day off without a completion, else "1 day bridged this
week" when this week's missed day lies within the streak, else "Keep up the steady pace". "Statistics"
SHALL also show a card with the number of open tasks and the number of them postponed or overdue.

#### Scenario: Streak continues before today's first completion
- **GIVEN** tasks were completed on each of the last 4 days but none yet today
- **THEN** the streak card shows 4 days

#### Scenario: Streak including today
- **GIVEN** tasks were completed today and on each of the 2 days before, but not 3 days ago
- **THEN** the streak card shows 3 days

#### Scenario: No streak
- **GIVEN** nothing was completed today or yesterday
- **THEN** the streak card shows 0 days and "Complete a task today to start one"

#### Scenario: Open tasks card
- **GIVEN** 10 open top-level tasks, of which 2 were postponed and 1 is overdue
- **THEN** the open tasks card shows 10 and "3 postponed"

#### Scenario: No backlog
- **GIVEN** no open task is postponed or overdue
- **THEN** the open tasks card reads "On schedule, no backlog"

#### Scenario: Long streak
- **GIVEN** a task was completed on each of the last 400 days
- **THEN** the streak card shows 400 days

#### Scenario: Resting today
- **GIVEN** "Rest days" has Saturday and Sunday, today is Saturday 2026-12-19, tasks were completed on December 17 and 18 and none today
- **THEN** the streak card shows 2 days and "Resting today"

#### Scenario: Bridged day named
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 4 days and "1 day bridged this week"

#### Scenario: Chinese texts
- **GIVEN** the interface is Chinese, "Rest days" has Saturday, today is Saturday 2026-12-19, tasks were completed on December 18 and none today
- **THEN** the streak card reads "今天休息"

## ADDED Requirements

### Requirement: Rest in the streak

A day without a completion SHALL NOT end the streak, and SHALL NOT be counted in it, when it is a
rest day: a weekday chosen under "Rest days" or a day off (see planning-boards, "Days off"). With
"Allow one missed day a week" on, the same SHALL hold for one further day without a completion in
each week from Monday to Sunday, the one nearest to today. A completion on a rest day SHALL count.
Completed day-off tasks SHALL NOT count as completions. With no rest days, no day-off tag and the
toggle off, every day without a completion except today SHALL end the streak. The streak SHALL
follow the settings as they are now, also for past days.

#### Scenario: Weekend skipped
- **GIVEN** "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and tasks were completed on December 17, 18 and 21 but not on December 19 and 20
- **THEN** the streak card shows 3 days

#### Scenario: Completion on a rest day
- **GIVEN** "Rest days" has Saturday and Sunday, today is Monday 2026-12-21, and tasks were completed on December 18 and 19 but not on December 20 and not yet today
- **THEN** the streak card shows 2 days

#### Scenario: One missed day
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 4 days

#### Scenario: Two missed days in a week
- **GIVEN** "Allow one missed day a week" is on, today is Friday 2026-12-18, and tasks were completed on December 14, 17 and 18 but not on December 15 and 16
- **THEN** the streak card shows 2 days

#### Scenario: Missed days in two weeks
- **GIVEN** "Allow one missed day a week" is on, today is Tuesday 2026-12-22, and tasks were completed on December 17, 19, 20 and 22 but not on December 18 and 21
- **THEN** the streak card shows 4 days

#### Scenario: Toggle off
- **GIVEN** "Allow one missed day a week" is off, today is Friday 2026-12-18, and tasks were completed on December 14, 15, 17 and 18 but not on December 16
- **THEN** the streak card shows 2 days

#### Scenario: Vacation
- **GIVEN** the day-off tag is `off`, the task `- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`, today is Friday 2026-12-18, and tasks were completed on December 14, 17 and 18
- **THEN** the streak card shows 3 days

#### Scenario: Completed day-off task is not a completion
- **GIVEN** the day-off tag is `off`, today is 2026-12-18 and the only completed task is `- [x] Sick #off 📅 2026-12-18 ✅ 2026-12-18`
- **THEN** the streak card shows 0 days

#### Scenario: Every day is a rest day
- **GIVEN** "Rest days" has all seven weekdays, today is 2026-12-18 and the only completions were on December 1 and 10
- **THEN** the streak card shows 2 days

#### Scenario: Changing the rest days
- **GIVEN** today is Monday 2026-12-21, tasks were completed on December 17, 18 and 21 only, and the streak card shows 1 day
- **WHEN** the user adds Saturday and Sunday to "Rest days"
- **THEN** the streak card shows 3 days

### Requirement: Personal records

Below the cards, "Statistics" SHALL show the line "Longest streak: N days · Best day: M", where N
is the longest streak ever reached, by the rules of the streak card with the current settings, and
M the largest number of tasks completed on one day. Completed day-off tasks SHALL NOT count. While
no task was ever completed, the line SHALL NOT be shown.

#### Scenario: Records
- **GIVEN** today is 2026-12-18, tasks were completed on each day from November 2 to November 22, 9 of them on November 10, and one on December 18
- **THEN** the line reads "Longest streak: 21 days · Best day: 9"

#### Scenario: Current streak is the longest
- **GIVEN** today is 2026-12-18 and one task was completed on each of December 16, 17 and 18, and none before
- **THEN** the line reads "Longest streak: 3 days · Best day: 1"

#### Scenario: Records with rest days
- **GIVEN** "Rest days" has Saturday and Sunday, and tasks were completed on every Monday to Friday from December 7 to December 18, 2026, and on no other day
- **THEN** the line begins "Longest streak: 10 days"

#### Scenario: Nothing completed
- **GIVEN** no task was ever completed
- **THEN** the records line is not shown

#### Scenario: Records in a context
- **GIVEN** the context `Work` with the tag `work` is chosen, 2 tasks tagged `#work` and 5 tagged `#home` were completed on 2026-12-10, and nothing else
- **THEN** the line reads "Longest streak: 1 day · Best day: 2"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, the longest streak is 21 days and the best day has 9 completions
- **THEN** the line reads "最长连续 21 天 · 单日最多 9 项"
