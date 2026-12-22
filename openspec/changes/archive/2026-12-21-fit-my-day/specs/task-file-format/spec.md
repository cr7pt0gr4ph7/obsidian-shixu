## ADDED Requirements

### Requirement: Proposed time marker

A task whose time was proposed by "Fit my day" SHALL be written with the field `[proposed::yes]`
(with the configured field name and word for "yes") after shelved and before the postponed count.
The marker has no emoji form: it SHALL be written as a field also with "Use emoji shorthands" on.
On a task without a time the marker SHALL be ignored when reading and SHALL NOT be written.

#### Scenario: Round trip of a proposed time
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **THEN** the task's time 10:10 is proposed, its title is `a` and the written line is identical

#### Scenario: Marker with emoji shorthands
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a ⏰ 10:10 [important::yes] [proposed::yes]`
- **THEN** the written line is `- [ ] a ⏰ 10:10 ⏫ [proposed::yes]`

#### Scenario: Marker without a time
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-21 [proposed::yes]`
- **THEN** the written line is `- [ ] a 📅 2026-12-21`

#### Scenario: Position of the marker
- **WHEN** the plugin reads and writes `- [ ] a [order::3] [proposed::yes] [postponed::2] [shelved::yes] ⏰ 10:10`
- **THEN** the written line is `- [ ] a ⏰ 10:10 [shelved::yes] [proposed::yes] [postponed::2] [order::3]`

## MODIFIED Requirements

### Requirement: Status and field attributes

The plugin SHALL also read and remove these attributes:

| Syntax | Attribute |
| --- | --- |
| `✅ YYYY-MM-DD` | completion date |
| `❌ YYYY-MM-DD` | failure date (stored as the completion date) |
| `[important::yes]` or `⏫` | important |
| `[urgent::yes]` or `🔺` | urgent |
| `[shelved::yes]` or `📑` | shelved (see "Shelved marker") |
| `[proposed::yes]` | the time was proposed (see "Proposed time marker") |
| `[postponed::N]` | number of days the task was postponed |
| `[order::N]` | manual position within a day (may be negative or fractional) |
| `#tag` | tag |

#### Scenario: Failed task date
- **WHEN** the plugin reads `- [-] a ❌ 2026-12-05`
- **THEN** the task is failed and its completion date is 2026-12-05

#### Scenario: Links stay in the title
- **WHEN** the plugin reads `- [ ] Read [[Note#Section]] #123`
- **THEN** the title is `Read [[Note#Section]] #123` and the task has no tags

#### Scenario: Priority emojis
- **WHEN** the plugin reads `- [ ] a ⏫ 🔺`
- **THEN** the task is important and urgent and titled `a`

#### Scenario: Order field
- **WHEN** the plugin reads `- [ ] a [order::-1.5]`
- **THEN** the task's manual position within its day is -1.5

#### Scenario: Completion date
- **WHEN** the plugin reads `- [x] a ✅ 2026-12-05`
- **THEN** the task is completed with the completion date 2026-12-05

#### Scenario: Postponed field
- **WHEN** the plugin reads `- [ ] a [postponed::3]`
- **THEN** the task was postponed 3 days and the title is `a`

### Requirement: Writing task lines

When saving a list the plugin SHALL write each task as
`- [<status>] <title>` followed, in this order, by: its tags (`#tag`), `➕` created date, `🛫` start
date, the date with the selected date emoji, `⏰` time, `🔁` repeat rule, important, urgent,
shelved, the proposed time marker, `[postponed::N]` (only when N > 0), `[order::N]` (only when set), and `✅` completion date (`❌` for
failed tasks). Note lines SHALL be written as `  > text` and subtasks SHALL be indented by two
spaces per level, notes before subtasks.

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
- **GIVEN** a task `p` with the note line `n` and the subtask `c`, which has the subtask `d`
- **WHEN** the list is written
- **THEN** the lines are `- [ ] p`, `  > n`, `  - [ ] c` and `    - [ ] d`

#### Scenario: Tab indentation is normalized
- **WHEN** the plugin reads and writes `- [ ] p` with the tab-indented subtask `- [ ] c`
- **THEN** the subtask is written as `  - [ ] c`

### Requirement: Configurable field names

The names used for the important, urgent, shelved, proposed, postponed and order fields and the word for "yes" SHALL
be configurable. When reading, the plugin SHALL recognize for each field its configured name and its
built-in English name (`important`, `urgent`, `shelved`, `proposed`, `postponed`, `order`) and Chinese name
(`重要`, `紧急`, `搁置`, `建议`, `顺延`, `排序`), case-insensitively, except built-in names that are configured for another field: a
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

#### Scenario: Proposed field under a configured name
- **GIVEN** the proposed field is named `auto` and the word for "yes" is `y`
- **WHEN** the plugin reads and writes `- [ ] a ⏰ 10:10 [建议::是]`
- **THEN** the task's time is proposed and the written line is `- [ ] a ⏰ 10:10 [auto::y]`
