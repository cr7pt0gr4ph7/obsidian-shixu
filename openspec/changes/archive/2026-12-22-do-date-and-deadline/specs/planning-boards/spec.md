## MODIFIED Requirements

### Requirement: Tasks on a day

A top-level task SHALL appear on a day if its date is that day; a task with both a start date and
a later or equal date SHALL appear on every day from the start date to the date; a task with only a
start date SHALL appear on its start date. A task with a deadline (`🗓️`) but neither a date nor a
start date (a deadline-only task) SHALL appear on the day of its deadline; the deadline of a task
that has a date or a start date SHALL NOT place it on any day. On today, open tasks with a date
before today, and open deadline-only tasks whose deadline is before today, SHALL also appear,
except day-off tasks (see "Days off").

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

#### Scenario: Task with a date and a deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** it appears on December 8 only, in "My day", "My week", "My month" and "Schedule"

#### Scenario: Deadline-only task
- **GIVEN** the task `- [ ] Tax return 🗓️ 2026-12-11`
- **THEN** it appears on December 11 only

#### Scenario: Multi-day task with a deadline
- **GIVEN** the task `- [ ] Draft 🛫 2026-12-08 📅 2026-12-09 🗓️ 2026-12-11`
- **THEN** it appears on December 8 and 9, and not on December 10 or 11

#### Scenario: Passed deadline on today
- **GIVEN** today is 2026-12-18 and the open task `- [ ] Tax return 🗓️ 2026-12-15`
- **THEN** it appears on today's card in "My day" and not on the card of 2026-12-19

