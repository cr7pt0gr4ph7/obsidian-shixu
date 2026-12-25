## MODIFIED Requirements

### Requirement: Dropping a completed task on a day

A completed task dropped on a day SHALL be completed on that day: its completion date SHALL become that day, so the
task appears there, with the notice "Completion date set to <date>". On the day cards of "My day" and "My week", in the
timeline, in "Schedule" and on "My day" in the sidebar its planned
dates SHALL move to that day as well, keeping the length of a multi-day task; in "My month" they SHALL stay. A
completed task dropped there on a day it is on already, by its planned dates or its completion date, SHALL stay
unchanged; in the timeline and "Schedule" only its time SHALL change. A completed task without a date, a start date and a deadline SHALL only get the new
completion date (and in the timeline and "Schedule" the time), and no date. A completed task has no place in the manual order of a day, so it is not put
before the row it was dropped on. It SHALL NOT be counted as postponed.

A day after today SHALL be refused, as the task can't have been completed then: nothing changes and the notice "A
completed task can't move to a later day" is shown. Of a dropped batch selection with open tasks, the completed tasks
SHALL stay unchanged there while the open ones are rescheduled.

#### Scenario: Earlier day in My week
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it on the card of 2026-12-03
- **THEN** it reads `📅 2026-12-03 ✅ 2026-12-03`, the card of that day shows it, the notice reads "Completion date set to 2026-12-03", and one undo restores it

#### Scenario: Later day
- **WHEN** the user drops a completed task on tomorrow's card
- **THEN** nothing changes and the notice "A completed task can't move to a later day" is shown

#### Scenario: My month
- **GIVEN** the task `c 📅 2026-12-05 ✅ 2026-12-05` in "My month"
- **WHEN** the user drops it on 2026-12-03
- **THEN** it reads `📅 2026-12-05 ✅ 2026-12-03` and is shown on 2026-12-03, and on 2026-12-05 as completed on another day

#### Scenario: Day it was completed on
- **GIVEN** the task `c 📅 2026-12-03 ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it from the card of 2026-12-03 on that of 2026-12-05
- **THEN** it is unchanged

#### Scenario: Hour of the day it was completed on
- **GIVEN** the task `c 📅 2026-12-03 ⏰ 09:00 ✅ 2026-12-05` in the timeline
- **WHEN** the user drags it on 2026-12-05 to 14:00
- **THEN** it reads `📅 2026-12-03 ⏰ 14:00 ✅ 2026-12-05`

#### Scenario: Selection with completed tasks
- **GIVEN** batch mode in "My day" with an open and a completed task of today selected
- **WHEN** the user drops them on tomorrow's card
- **THEN** the open task is rescheduled to tomorrow and the completed one is unchanged

#### Scenario: Multi-day task
- **GIVEN** the completed task `c 🛫 2026-12-04 📅 2026-12-05 ✅ 2026-12-05`
- **WHEN** the user drops it on the card of 2026-12-02 in "My week"
- **THEN** it reads `🛫 2026-12-01 📅 2026-12-02 ✅ 2026-12-02`

#### Scenario: Completed task without a date
- **GIVEN** the task `c ✅ 2026-12-05` in "My week"
- **WHEN** the user drops it on the card of 2026-12-03
- **THEN** it reads `✅ 2026-12-03` without a `📅` date, and the card of that day shows it
