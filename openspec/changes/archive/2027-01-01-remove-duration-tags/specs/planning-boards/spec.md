## MODIFIED Requirements

### Requirement: Timetable placement rule

The plugin SHALL propose times by this rule, using the settings "Working hours",
"Default task length in minutes" and "Break duration between tasks in minutes" (see settings "Day planning settings"):

- Tasks to place: the open top-level tasks listed for the shown day that have no time or a
  proposed time, except shelved tasks, blocked and waiting tasks (see the capabilities
  `task-dependencies` and `waiting-for`) and multi-day tasks whose date is after the shown day. They
  SHALL be taken in the order "All day / no time" lists tasks in the current sort mode.
- Length of a task to place: its estimate as shown on its row (see task-rows "Time on rows") less the
  time spent, but at least 5 minutes; without an estimate, the default task length. Tags SHALL NOT
  give a task a length.
- Fixed tasks: every open top-level task of the shown day with a time that is not proposed,
  whether or not a filter hides it. Each SHALL count as busy from its time for its whole estimate,
  whatever time was spent; without an estimate, for the default task length. Completed and failed tasks, and the proposed time of a blocked or waiting task, SHALL NOT
  count as busy.
- Each task to place SHALL get the earliest start, on a multiple of 5 minutes, at which its whole
  length lies within one working period, overlaps no fixed task and no block placed before it, and
  starts at least the break after the end of any fixed task or placed block that ends before it. A
  block MAY end exactly when a fixed task starts. Tasks SHALL NOT be split.
- On today no block SHALL start before the current time, rounded up to a multiple of 5 minutes.
- A task with no such start SHALL be reported as not fitting (see "Tasks that did not fit"), and
  the tasks after it SHALL still be tried.

#### Scenario: A day around a fixed task
- **GIVEN** today is 2026-12-21, it is 08:40, the working hours are `09:00-12:30, 14:00-18:00`, the task length is 30 and the break 10 minutes, and the sort mode is "Priority first"
- **AND** today's open tasks are `Standup ⏰ 09:30` and, without a time, `Report` (important and urgent), `Review` (important), `Call` (urgent), `Email` and `Tidy`
- **WHEN** the user clicks "Fit my day"
- **THEN** the proposal is `Report` 09:00–09:30, `Review` 10:10–10:40, `Call` 10:50–11:20, `Email` 11:30–12:00 and `Tidy` 14:00–14:30

#### Scenario: Manual order decides
- **GIVEN** the sort mode is "Manual" and today's open untimed tasks are `a` with `[order::2]` and `b` with `[order::1]`, and the whole working day is free
- **WHEN** the user clicks "Fit my day" before the working hours start
- **THEN** `b` is proposed before `a`

#### Scenario: Not before now
- **GIVEN** today is 2026-12-21, it is 10:02, the working hours are `09:00-12:30, 14:00-18:00` and today has one open untimed task
- **WHEN** the user clicks "Fit my day"
- **THEN** the task is proposed for 10:05–10:35

#### Scenario: Another day starts with the working hours
- **GIVEN** today is 2026-12-21, it is 16:00 and the working hours are `09:00-12:30, 14:00-18:00`
- **WHEN** the user clicks "Fit my day" on 2026-12-22, which has one open untimed task
- **THEN** the task is proposed for 09:00–09:30

#### Scenario: Whole tasks only
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00`, the break is 10 minutes and a block ends at 12:00
- **WHEN** the next 30-minute task is placed
- **THEN** it is proposed for 14:00–14:30, because 12:10–12:40 would leave the working period

#### Scenario: Break after a fixed task
- **GIVEN** a fixed task at `⏰ 09:30`, a task length of 30 and a break of 10 minutes
- **THEN** no block is proposed to start between 09:01 and 10:09

#### Scenario: Completed timed task is not busy
- **GIVEN** today's task `- [x] Standup 📅 2026-12-21 ⏰ 09:30 ✅ 2026-12-21`
- **THEN** a block can be proposed for 09:30

#### Scenario: Day is full
- **GIVEN** today is 2026-12-21, it is 17:20, the working hours end at 18:00, the task length is 30 and the break 10 minutes, and today has the open untimed tasks `a` and `b`
- **WHEN** the user clicks "Fit my day"
- **THEN** `a` is proposed for 17:20–17:50 and `b` is listed under "Did not fit"

#### Scenario: Tasks left out
- **GIVEN** today is 2026-12-21 and the open tasks `- [ ] s 📅 2026-12-21 [shelved::yes]` and `- [ ] m 🛫 2026-12-20 📅 2026-12-23`
- **WHEN** the user clicks "Fit my day"
- **THEN** neither `s` nor `m` gets a proposed time or is listed under "Did not fit"

#### Scenario: Blocked and waiting tasks left out
- **GIVEN** today is 2026-12-21 and the list `Work` holds the open tasks `- [ ] a 📅 2026-12-21 ^a1`, `- [ ] b 📅 2026-12-21 [blockedBy::[[Work#^a1]]]` and `- [ ] c 📅 2026-12-21 [waiting::[[Alice]]] [since::2026-12-20]`
- **WHEN** the user clicks "Fit my day"
- **THEN** only `a` gets a proposed time, and neither `b` nor `c` is listed under "Did not fit"

#### Scenario: Last day of a multi-day task
- **GIVEN** today is 2026-12-23 and the open task `- [ ] m 🛫 2026-12-20 📅 2026-12-23`
- **WHEN** the user clicks "Fit my day"
- **THEN** `m` gets a proposed time

#### Scenario: Hidden fixed task stays busy
- **GIVEN** a search hides today's open task `Standup ⏰ 09:30`
- **WHEN** the user clicks "Fit my day"
- **THEN** no block is proposed to overlap 09:30–10:00

#### Scenario: Re-fit keeps chosen times
- **GIVEN** today is 2026-12-21, it is 14:00, and today's open tasks are `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`, `- [ ] b 📅 2026-12-21 ⏰ 15:00` and `- [ ] c 📅 2026-12-21`
- **WHEN** the user clicks "Re-fit from now"
- **THEN** `a` and `c` get new proposed times at or after 14:00 that do not overlap 15:00–15:30, and `b` stays at 15:00

#### Scenario: Length from the estimate
- **GIVEN** today is 2026-12-21, the default task length is 30, and today's open tasks are `- [ ] a 📅 2026-12-21 [estimate::1h30m]`, `- [ ] b #15min 📅 2026-12-21` and `- [ ] c 📅 2026-12-21`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** the proposal is `a` 09:00–10:30, `b` 10:40–11:10 and `c` 11:20–11:50

#### Scenario: Time already spent
- **GIVEN** today is 2026-12-21 and today's open tasks are `- [ ] a 📅 2026-12-21 [estimate::2h] [spent::1h15m]` and `- [ ] b 📅 2026-12-21 [estimate::1h] [spent::1h30m]`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** the proposal is `a` 09:00–09:45 and, with its estimate used up, `b` 09:55–10:00

#### Scenario: Longer than every working period
- **GIVEN** the working hours are `09:00-12:30, 14:00-18:00` and today's open untimed tasks are `a` with `[estimate::5h]` and `b`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** `a` is listed under "Did not fit" and `b` is proposed for 09:00–09:30

#### Scenario: Fixed task with an estimate
- **GIVEN** today's open tasks are `- [ ] Workshop 📅 2026-12-21 ⏰ 09:00 [estimate::2h] [spent::30m]` and `- [ ] a 📅 2026-12-21`
- **WHEN** the user clicks "Fit my day" before 09:00
- **THEN** `a` is proposed for 11:10–11:40
