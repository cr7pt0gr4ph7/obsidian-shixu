## ADDED Requirements

### Requirement: Time fields

The plugin SHALL read and remove two time attributes of a task line: `[estimate::<duration>]`, the
planned length of the task, and `[spent::<duration>]`, the time spent on it. It SHALL write a
duration in whole minutes as hours and minutes without spaces (`45m`, `2h`, `1h30m`). It SHALL also
read `90m`, `1.5h`, `1h 30m`, `1:30` and a plain number of minutes (`90`). A field whose value is not
a duration SHALL stay part of the title. A duration SHALL always be stored as time, never as a
number of pomodoros or as an end time.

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

## MODIFIED Requirements

### Requirement: Writing task lines

When saving a list the plugin SHALL write each task as
`- [<status>] <title>` followed, in this order, by: its tags (`#tag`), `➕` created date, `🛫` start
date, the date with the selected date emoji, `⏰` time, `🔁` repeat rule, important, urgent,
shelved, `[postponed::N]` (only when N > 0), `[order::N]` (only when set), the goal, blocker and
waiting fields (see "Goal field", task-dependencies and waiting-for), `[estimate::…]` and `[spent::…]` (see
"Time fields"; each only when more than zero), and `✅` completion date (`❌` for failed tasks). Note lines SHALL be written as `> text` at the task's content column, and subtasks
SHALL be indented per level as chosen in "Subtask indentation", notes before subtasks.

#### Scenario: Round trip
- **WHEN** the plugin reads and writes `- [ ] a #t ➕ 2026-12-01 📅 2026-12-03 ⏰ 09:30 🔁 every month [important::yes]`
- **THEN** the written line is identical

#### Scenario: Completed task
- **WHEN** a completed task with completion date 2026-12-05 is written
- **THEN** the line ends with `✅ 2026-12-05`

#### Scenario: Attribute order
- **GIVEN** the default English field names
- **WHEN** the plugin reads and writes `- [ ] t #a 🔺 ⏫ [postponed::2] [order::3] 🔁 every day ⏰ 10:00 📅 2026-12-03 🛫 2026-12-02 ➕ 2026-12-01`
- **THEN** the written line is `- [ ] t #a ➕ 2026-12-01 🛫 2026-12-02 📅 2026-12-03 ⏰ 10:00 🔁 every day [important::yes] [urgent::yes] [postponed::2] [order::3]`

#### Scenario: Zero postponed days not written
- **WHEN** the plugin reads and writes `- [-] f ❌ 2026-12-05 [postponed::0]`
- **THEN** the written line is `- [-] f ❌ 2026-12-05`

#### Scenario: Notes before subtasks
- **GIVEN** "Subtask indentation" is "2 spaces"
- **AND** a task `p` with the note line `n` and the subtask `c`, which has the subtask `d`
- **WHEN** the list is written
- **THEN** the lines are `- [ ] p`, `  > n`, `  - [ ] c` and `    - [ ] d`

#### Scenario: Tab indentation is normalized
- **GIVEN** "Subtask indentation" is "2 spaces"
- **WHEN** the plugin reads and writes `- [ ] p` with the tab-indented subtask `- [ ] c`
- **THEN** the subtask is written as `  - [ ] c`

#### Scenario: Time fields before the completion date
- **GIVEN** the default English field names
- **WHEN** the plugin reads and writes `- [x] a ✅ 2026-12-05 [spent::45m] [order::2] [estimate::1h]`
- **THEN** the written line is `- [x] a [order::2] [estimate::1h] [spent::45m] ✅ 2026-12-05`

### Requirement: Configurable field names

The names used for the important, urgent, shelved, postponed, order, estimate and spent fields and the word for "yes" SHALL
be configurable. When reading, the plugin SHALL recognize for each field its configured name and its
built-in English name (`important`, `urgent`, `shelved`, `postponed`, `order`, `estimate`, `spent`) and Chinese name
(`重要`, `紧急`, `搁置`, `顺延`, `排序`, `预计`, `耗时`), case-insensitively, except built-in names that are configured for another field: a
configured name SHALL only be recognized for the field it is configured for.

#### Scenario: Built-in names are always read
- **GIVEN** the field names are set to `prio-a`, `prio-b`, `delayed`, `pos`, `y`
- **WHEN** the plugin reads `- [ ] a [重要::是] [urgent::true]`
- **THEN** the task is important and urgent

#### Scenario: Configured names are read and written
- **GIVEN** the field names are set to `prio`, `rush`, `delay`, `pos` and `y`
- **WHEN** the plugin reads and writes `- [ ] a [prio::y] [rush::yes] [delay::2] [pos::1]`
- **THEN** the task is important and urgent, was postponed 2 days, has the position 1 and is written as `- [ ] a [prio::y] [rush::y] [delay::2] [pos::1]`

#### Scenario: Case-insensitive names
- **WHEN** the plugin reads `- [ ] a [Important::YES]`
- **THEN** the task is important

#### Scenario: A configured name shadows another field's built-in name
- **GIVEN** the important field is named `urgent` and the urgent field is named `other`
- **WHEN** the plugin reads `- [ ] a [urgent::yes]`, `- [ ] b [important::yes]`, `- [ ] c [紧急::yes]` and `- [ ] d [other::yes]`
- **THEN** `a` and `b` are important and not urgent, and `c` and `d` are urgent and not important

#### Scenario: Written lines read back the same
- **GIVEN** the important field is named `important`, the urgent field is named `重要` and the word
  for "yes" is `是`
- **WHEN** an urgent task that is not important is saved and the list is read again
- **THEN** the line contains `[重要::是]` and the task is urgent and not important

#### Scenario: Built-in names of the time fields
- **GIVEN** the estimate field is named `plan` and the spent field is named `used`
- **WHEN** the plugin reads and writes `- [ ] a [预计::2h] [spent::30m]`
- **THEN** the task has an estimate of 2 hours and 30 minutes spent, and is written as `- [ ] a [plan::2h] [used::30m]`
