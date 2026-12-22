## MODIFIED Requirements

### Requirement: Tasks on a day

A top-level task SHALL appear on a day if its date is that day; a task with both a start date and
a later or equal date SHALL appear on every day from the start date to the date; a task with only a
start date SHALL appear on its start date. On today, open tasks with a date before today SHALL also
appear, except day-off tasks (see "Days off").

#### Scenario: Multi-day task
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10`
- **THEN** it appears on December 8, 9 and 10 in "My day" and "My week"

#### Scenario: Task on its date
- **GIVEN** the task `- [ ] a 📅 2026-12-09`
- **THEN** it appears on December 9 only

#### Scenario: Start date only
- **GIVEN** the task `- [ ] a 🛫 2026-12-08`
- **THEN** it appears on December 8 only

#### Scenario: Overdue tasks on today
- **GIVEN** today is 2026-12-18, an open task dated 2026-12-15 and a completed task dated 2026-12-15
- **THEN** the open task appears on today's card in "My day" and the completed task does not

#### Scenario: Overdue tasks only on today
- **GIVEN** today is 2026-12-18 and an open task dated 2026-12-15
- **THEN** it does not appear on the card of 2026-12-19

#### Scenario: Subtasks do not appear on their own
- **GIVEN** a task without a date with the subtask `- [ ] b 📅 2026-12-09`
- **THEN** no task appears on December 9

#### Scenario: Past day-off task is not on today
- **GIVEN** today is 2026-12-21, the day-off tag is `off` and the open task `- [ ] Vacation #off 🛫 2026-12-15 📅 2026-12-16`
- **THEN** it appears on the cards of December 15 and 16 and not on today's card

## ADDED Requirements

### Requirement: Days off

With a tag set under "Day-off tag" (see settings, "Streak settings"), a top-level task that has
exactly that tag, is open or completed and has a date SHALL be a day-off task, and every day it
appears on by its dates (see "Tasks on a day") SHALL be a day off. A day-off task SHALL be shown as
a row on those days like any task. It SHALL NOT count in the number of open tasks of a day card, in
the day progress or in "Day complete". Without a tag set, no task SHALL be a day-off task.

#### Scenario: Vacation
- **GIVEN** the day-off tag is `off` and the task `- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31`
- **THEN** December 24 to 31 are days off, and the task is shown as a row on each of their cards

#### Scenario: Single day off
- **GIVEN** the day-off tag is `off` and the task `- [ ] Sick #off 📅 2026-12-16`
- **THEN** December 16 is a day off

#### Scenario: Not counted in the card
- **GIVEN** today is 2026-12-21, the day-off tag is `off`, with `- [ ] Holiday #off 📅 2026-12-21` and `- [x] a 📅 2026-12-21 ✅ 2026-12-21`
- **THEN** today's card shows the open number 0, the progress bar reads `1/1 (100%)` and "Day complete · 1 done" is shown above the row of `Holiday`

#### Scenario: Failed day-off task
- **GIVEN** the day-off tag is `off` and the task `- [-] Vacation #off 📅 2026-12-16 ❌ 2026-12-10`
- **THEN** December 16 is not a day off

#### Scenario: Subtask with the tag
- **GIVEN** the day-off tag is `off` and the task `- [ ] Plan 📅 2026-12-16` with the subtask `- [ ] rest #off`
- **THEN** December 16 is not a day off

#### Scenario: Sub-tag does not match
- **GIVEN** the day-off tag is `off` and the task `- [ ] a #off/later 📅 2026-12-16`
- **THEN** December 16 is not a day off

#### Scenario: Undated task with the tag
- **GIVEN** the day-off tag is `off` and the task `- [ ] Someday #off`
- **THEN** no day is a day off because of it

#### Scenario: No tag set
- **GIVEN** "Day-off tag" is empty and the task `- [ ] Vacation #off 📅 2026-12-16`
- **THEN** December 16 is not a day off and the task counts like any other

### Requirement: Streak at risk

With the setting "Remind me in the evening when a streak is at risk" on, the card of today in "My
day" SHALL show the line "N-day streak · complete a task today to keep it" at the top of its body
while all of these hold: the local time is 18:00 or later; the streak (see statistics-and-reports,
"Streak and open tasks cards") is N days with N at least 3; no top-level task was completed today;
and a day without a completion would end the streak, that is, today is not a rest day or a day off
and is not bridged by "Allow one missed day a week". The streak of the line SHALL count all tasks,
whatever search, filter or context is chosen. The line SHALL appear within a minute of 18:00 while
the view is open and SHALL go when a task is completed. No notice SHALL be shown.

#### Scenario: Evening without a completion
- **GIVEN** it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card shows "3-day streak · complete a task today to keep it"

#### Scenario: Before the evening
- **GIVEN** it is Thursday 2026-12-17 at 17:30, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line
- **WHEN** the time reaches 18:00 with "My day" open
- **THEN** within a minute the line is shown

#### Scenario: Completing a task
- **GIVEN** today's card shows the streak line
- **WHEN** the user completes a task
- **THEN** the line is no longer shown

#### Scenario: Short streak
- **GIVEN** it is Thursday 2026-12-17 at 19:00, tasks were completed on December 15 and 16 only
- **THEN** today's card does not show the line

#### Scenario: Rest day
- **GIVEN** "Rest days" has Saturday and Sunday, it is Saturday 2026-12-19 at 19:00, tasks were completed on December 16, 17 and 18 and none today
- **THEN** today's card does not show the line

#### Scenario: Day off
- **GIVEN** the day-off tag is `off`, the task `- [ ] Sick #off 📅 2026-12-17`, it is 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line

#### Scenario: Missed day still available
- **GIVEN** "Allow one missed day a week" is on, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line

#### Scenario: Missed day already used
- **GIVEN** "Allow one missed day a week" is on, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 11, 12, 13, 14 and 16, none on December 15 and none today
- **THEN** today's card shows "5-day streak · complete a task today to keep it"

#### Scenario: Chosen context
- **GIVEN** the context `Work` with the tag `work` is chosen, it is Thursday 2026-12-17 at 19:00, and `#home` tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card shows "3-day streak · complete a task today to keep it"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** the line reads "已连续 3 天 · 今天完成一项即可延续"

#### Scenario: Reminder off
- **GIVEN** "Remind me in the evening when a streak is at risk" is off, it is Thursday 2026-12-17 at 19:00, tasks were completed on December 14, 15 and 16 and none today
- **THEN** today's card does not show the line
