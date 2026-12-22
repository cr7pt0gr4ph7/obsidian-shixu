## ADDED Requirements

### Requirement: Deadline attribute

A task MAY have a deadline in addition to, or without, its date. The plugin SHALL read it from
`🗓️ YYYY-MM-DD`, with or without the variation selector (U+FE0F) after `🗓` and with or without a
space before the date, and SHALL write it as `🗓️`, following "Space after date emojis". The date
emoji setting SHALL NOT change how the deadline is written. Subtasks MAY have a deadline too. A
second `🗓️` date in a line SHALL stay in the title.

#### Scenario: Deadline only
- **WHEN** the plugin reads and writes `- [ ] Tax return 🗓️ 2026-12-31`
- **THEN** the task has no date, the deadline is 2026-12-31 and the written line is identical

#### Scenario: Without the variation selector
- **WHEN** the plugin reads and writes `- [ ] a 🗓2026-12-31` (no U+FE0F, no space)
- **THEN** the deadline is 2026-12-31 and the written line is `- [ ] a 🗓️ 2026-12-31`

#### Scenario: Deadline with the scheduled emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** a task with the date 2026-12-08 and the deadline 2026-12-11 is written
- **THEN** the line contains `⏳ 2026-12-08 🗓️ 2026-12-11`

#### Scenario: Deadline with the due emoji
- **GIVEN** the selected date emoji is `📅`
- **WHEN** a task with the date 2026-12-08 and the deadline 2026-12-11 is written
- **THEN** the line contains `📅 2026-12-08 🗓️ 2026-12-11`

#### Scenario: No space after date emojis
- **GIVEN** "Space after date emojis" is off
- **WHEN** a task with the deadline 2026-12-11 is written
- **THEN** the line contains `🗓️2026-12-11`

#### Scenario: Completed task keeps its deadline
- **WHEN** the plugin reads and writes `- [x] a 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09`
- **THEN** the written line is identical

## MODIFIED Requirements

### Requirement: Date attributes in a task line

The plugin SHALL read the following date attributes from a task line, remove them from the title, and
treat the remaining text (with runs of whitespace collapsed) as the title:

| Syntax | Attribute |
| --- | --- |
| `➕ YYYY-MM-DD` | created date |
| `🛫 YYYY-MM-DD` | start date |
| `📅 YYYY-MM-DD` or `⏳ YYYY-MM-DD` | date (the day the task is planned for) |
| `🗓️ YYYY-MM-DD` | deadline |
| `⏰ H:MM` / `HH:MM` | time |
| `🔁 <rule>` | repeat rule |

#### Scenario: Full task line
- **WHEN** the plugin reads `- [ ] Prepare review #work 🛫 2026-12-08 📅 2026-12-10 ⏰ 14:00 🔁 every week [important::yes] [postponed::2]`
- **THEN** the title is `Prepare review`, the tag is `work`, the start date is 2026-12-08, the date is 2026-12-10, the time is 14:00, the repeat rule is `every week`, the task is important and was postponed 2 days

#### Scenario: Created date
- **WHEN** the plugin reads `- [ ] a ➕ 2026-12-01`
- **THEN** the created date is 2026-12-01 and the title is `a`

#### Scenario: Scheduled emoji as date
- **GIVEN** the selected date emoji is `📅`
- **WHEN** the plugin reads `- [ ] a ⏳ 2026-12-03`
- **THEN** the date is 2026-12-03

#### Scenario: Attributes in any order
- **WHEN** the plugin reads `- [ ] t ⏰ 10:00 📅 2026-12-03 🛫 2026-12-02 ➕ 2026-12-01`
- **THEN** the title is `t`, the created date 2026-12-01, the start date 2026-12-02, the date 2026-12-03 and the time 10:00

#### Scenario: Whitespace collapsed
- **WHEN** the plugin reads `- [ ] Buy   milk 📅 2026-12-03   today`
- **THEN** the title is `Buy milk today`

#### Scenario: Date and deadline
- **WHEN** the plugin reads `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** the title is `Report`, the date is 2026-12-08 and the deadline is 2026-12-11

### Requirement: Selectable date emoji

The plugin SHALL write task dates with the selected date emoji, `📅` (default, "due date") or `⏳`
("scheduled date", as in the Tasks plugin). Both SHALL be recognized when reading. When a line
contains both, the selected emoji SHALL win and the other one SHALL stay in the title verbatim, with
one exception: when the selected emoji is `⏳` and the line has no `🗓️` deadline, a `📅` date next to
the `⏳` date SHALL be read as the task's deadline (the Tasks plugin rewrites `🗓️` as `📅`).

#### Scenario: Both emojis present
- **GIVEN** the selected date emoji is `📅`
- **WHEN** the plugin reads `- [ ] a 📅 2026-12-01 ⏳ 2026-12-02`
- **THEN** the date is 2026-12-01 and the title is `a ⏳ 2026-12-02`

#### Scenario: Due emoji beside the scheduled emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads and writes `- [ ] a ⏳ 2026-12-02 📅 2026-12-04`
- **THEN** the date is 2026-12-02, the deadline is 2026-12-04, and the written line is `- [ ] a ⏳ 2026-12-02 🗓️ 2026-12-04`

#### Scenario: Due emoji beside the scheduled emoji and a deadline
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads `- [ ] a ⏳ 2026-12-02 📅 2026-12-03 🗓️ 2026-12-04`
- **THEN** the date is 2026-12-02, the deadline is 2026-12-04 and the title is `a 📅 2026-12-03`

#### Scenario: Default date emoji
- **GIVEN** a new installation
- **WHEN** a task with the date 2026-12-02 is written
- **THEN** the line contains `📅 2026-12-02`

#### Scenario: Write with the scheduled emoji
- **GIVEN** the selected date emoji is `⏳`
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-02`
- **THEN** the written line is `- [ ] a ⏳ 2026-12-02`

### Requirement: Writing task lines

When saving a list the plugin SHALL write each task as
`- [<status>] <title>` followed, in this order, by: its tags (`#tag`), `➕` created date, `🛫` start
date, the date with the selected date emoji, the `🗓️` deadline, `⏰` time, `🔁` repeat rule, important, urgent,
shelved, the proposed time marker, `[postponed::N]` (only when N > 0), `[order::N]` (only when set), the goal, blocker and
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

#### Scenario: Deadline after the date
- **WHEN** the plugin reads and writes `- [ ] t 🗓️ 2026-12-11 ⏰ 10:00 📅 2026-12-08`
- **THEN** the written line is `- [ ] t 📅 2026-12-08 🗓️ 2026-12-11 ⏰ 10:00`

