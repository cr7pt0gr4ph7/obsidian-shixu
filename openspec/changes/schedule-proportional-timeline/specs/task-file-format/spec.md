## ADDED Requirements

### Requirement: Time ranges

The plugin SHALL read a time range after `⏰` or in the time field (`⏰ 14:00-15:30`, `[time::14:00-15:30]`) as the time
of its start and an estimate of the minutes to its end. The two times SHALL be separated by `-` or `–`, with or without
spaces around it, and SHALL follow "Attribute value formats". An end before the start SHALL mean the next day; an end
equal to the start SHALL give the time alone. If the line also has an estimate field, the range SHALL win and the field
SHALL be removed from the title and not written again.

When writing, with "Task length" set to "Time range" (see settings "Task length setting"), a task with a time and an
own estimate of less than 24 hours SHALL be written with the range in place of its time, after `⏰` or in the time field
as chosen in "Emoji or field per attribute", and without `[estimate::…]`. Every other estimate, and every estimate with
"Estimate field" chosen, SHALL be written as `[estimate::…]` (see "Time fields").

#### Scenario: Range after the emoji
- **WHEN** the plugin reads `- [ ] Review 📅 2026-12-22 ⏰ 14:00-15:30`
- **THEN** the title is `Review`, the time 14:00 and the estimate 90 minutes

#### Scenario: Other ways to write a range
- **WHEN** the plugin reads `- [ ] a ⏰ 9:00 - 9:45`, `- [ ] b ⏰9:00–9:45` and `- [ ] c [time::09:00-09:45]`
- **THEN** each task has the time 09:00 and an estimate of 45 minutes

#### Scenario: Range across midnight
- **WHEN** the plugin reads `- [ ] Night shift ⏰ 23:00-01:00`
- **THEN** the time is 23:00 and the estimate 2 hours

#### Scenario: Written as the estimate field by default
- **GIVEN** "Task length" is "Estimate field"
- **WHEN** the plugin reads and writes `- [ ] Review 📅 2026-12-22 ⏰ 14:00-15:30`
- **THEN** the written line is `- [ ] Review 📅 2026-12-22 ⏰ 14:00 [estimate::1h30m]`

#### Scenario: Written as a range
- **GIVEN** "Task length" is "Time range"
- **WHEN** the plugin reads and writes `- [ ] Review 📅 2026-12-22 ⏰ 14:00 [estimate::1h30m]`
- **THEN** the written line is `- [ ] Review 📅 2026-12-22 ⏰ 14:00-15:30`

#### Scenario: Range in the time field
- **GIVEN** "Task length" is "Time range" and the time is written with its name
- **WHEN** a task with the time 14:00 and an estimate of 1h30m is written
- **THEN** its line contains `[time::14:00-15:30]` and no estimate field

#### Scenario: Estimate without a time stays a field
- **GIVEN** "Task length" is "Time range"
- **WHEN** the plugin reads and writes `- [ ] Read [estimate::45m]`
- **THEN** the written line is `- [ ] Read [estimate::45m]`

#### Scenario: Rolled-up estimate is not written as a range
- **GIVEN** "Task length" is "Time range"
- **WHEN** the plugin reads and writes `- [ ] p ⏰ 09:00` with the subtasks `- [ ] c [estimate::30m]` and `- [ ] d [estimate::15m]`
- **THEN** the line of `p` is `- [ ] p ⏰ 09:00`

#### Scenario: Range and estimate field in one line
- **WHEN** the plugin reads `- [ ] a ⏰ 14:00-15:00 [estimate::2h]`
- **THEN** the estimate is 60 minutes and the title is `a`
- **WHEN** the list is saved with "Estimate field"
- **THEN** the line is `- [ ] a ⏰ 14:00 [estimate::1h]`

#### Scenario: Equal start and end
- **WHEN** the plugin reads `- [ ] a ⏰ 10:00-10:00`
- **THEN** the time is 10:00, the task has no estimate and the title is `a`

## MODIFIED Requirements

### Requirement: Time fields

The plugin SHALL read and remove two time attributes of a task line: `[estimate::<duration>]`, the
planned length of the task, and `[spent::<duration>]`, the time spent on it. It SHALL write a
duration in whole minutes as hours and minutes without spaces (`45m`, `2h`, `1h30m`). It SHALL also
read `90m`, `1.5h`, `1h 30m`, `1:30` and a plain number of minutes (`90`). A field whose value is not
a duration SHALL stay part of the title. A duration SHALL always be stored as time, never as a
number of pomodoros. An estimate MAY also be written as the end of a time range (see "Time ranges"); it is stored as
the same duration.

#### Scenario: Estimate and spent time
- **WHEN** the plugin reads `- [ ] Write report [estimate::2h] [spent::1h30m]`
- **THEN** the task is titled `Write report`, has an estimate of 120 minutes and 90 minutes spent

#### Scenario: Other ways to write a duration
- **WHEN** the plugin reads `- [ ] a [spent::90m]`, `- [ ] b [spent::1.5h]`, `- [ ] c [spent::1h 30m]`, `- [ ] d [spent::1:30]` and `- [ ] e [spent::90]`
- **THEN** each task has 90 minutes spent
- **WHEN** the list is saved
- **THEN** each line ends with `[spent::1h30m]`

#### Scenario: Canonical durations
- **WHEN** tasks with 45, 120 and 150 minutes spent are written
- **THEN** their fields are `[spent::45m]`, `[spent::2h]` and `[spent::2h30m]`

#### Scenario: Value that is not a duration
- **WHEN** the plugin reads `- [ ] a [spent::a lot]`
- **THEN** the task has no spent time and its title is `a [spent::a lot]`

#### Scenario: Zero is not written
- **WHEN** the plugin reads and writes `- [ ] a [spent::0m] [estimate::0]`
- **THEN** the written line is `- [ ] a`

#### Scenario: Subtasks have their own time
- **WHEN** the plugin reads `- [ ] p [spent::10m]` with the subtask `  - [ ] c [spent::20m]`
- **THEN** `p` has 10 minutes spent and `c` has 20
