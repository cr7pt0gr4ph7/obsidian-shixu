## ADDED Requirements

### Requirement: Deadline input

The drawer SHALL have a date input "Deadline" below the date inputs. It SHALL be saved like the
other date inputs (see "Saving date and time inputs"); emptying it SHALL remove the deadline. It
SHALL change nothing else about the task: not its date, start date or postponed count. The quick
date buttons SHALL not change the deadline, and "Clear" SHALL remove the start date and the date
and keep the deadline. For a deadline-only task "Clear" SHALL not be offered, and a quick date
button SHALL give the task that day as its date.

#### Scenario: Set a deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08`
- **WHEN** the user enters 2026-12-11 in "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`

#### Scenario: Deadline on an undated task
- **GIVEN** the task `- [ ] Tax return`
- **WHEN** the user enters 2026-12-31 in "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Tax return 🗓️ 2026-12-31`

#### Scenario: Remove the deadline
- **GIVEN** the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** the user empties "Deadline" and leaves the input
- **THEN** the task is saved as `- [ ] Report 📅 2026-12-08`

#### Scenario: Clear keeps the deadline
- **GIVEN** the task `- [ ] Report 🛫 2026-12-07 📅 2026-12-08 🗓️ 2026-12-11`
- **WHEN** the user clicks "Clear"
- **THEN** the task is saved as `- [ ] Report 🗓️ 2026-12-11` and "Clear" is no longer offered

#### Scenario: Quick date button on a deadline-only task
- **GIVEN** today is 2026-12-05 and the task `- [ ] Tax return 🗓️ 2026-12-31`
- **WHEN** the user clicks "Tomorrow"
- **THEN** the task is saved as `- [ ] Tax return 📅 2026-12-06 🗓️ 2026-12-31`
