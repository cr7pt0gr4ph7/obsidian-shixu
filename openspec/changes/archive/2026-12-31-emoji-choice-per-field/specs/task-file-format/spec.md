## RENAMED Requirements

- FROM: `### Requirement: Emoji shorthands for priority`
- TO: `### Requirement: Emoji or field per attribute`

## ADDED Requirements

### Requirement: Date, time and repeat fields

Each date attribute, the time and the repeat rule SHALL also have a field, with a configurable name
(see "Configurable field names"):

| Emoji | Field | Attribute |
| --- | --- | --- |
| `➕` | `[created::YYYY-MM-DD]` | created date |
| `🛫` | `[start::YYYY-MM-DD]` | start date |
| `📅` or `⏳` | `[scheduled::YYYY-MM-DD]` | date (the day the task is planned for) |
| `🗓️` | `[due::YYYY-MM-DD]` | deadline |
| `⏰` | `[time::HH:MM]` | time |
| `🔁` | `[repeat::<rule>]` | repeat rule |
| `✅` | `[completion::YYYY-MM-DD]` | completion date |
| `❌` | `[cancelled::YYYY-MM-DD]` | failure date |

The plugin SHALL always read both forms and remove them from the title, whichever date emoji is
selected; the values have the same formats (see "Attribute value formats"). If a line has the emoji and
the field of one attribute, the emoji SHALL win and the field SHALL stay in the title. With `⏳`
selected, `[scheduled::…]` SHALL count as the `⏳` date for a `📅` date beside it (see "Selectable date
emoji"). A field whose value does not fit SHALL stay in the title. When writing, a field SHALL take the
place of its emoji in the line. A custom repeat rule that could not be read back from a field SHALL be
written with `🔁`.

#### Scenario: Date and deadline as fields
- **WHEN** the plugin reads `- [ ] Report [scheduled::2026-12-08] [due::2026-12-11]`
- **THEN** the title is `Report`, the date is 2026-12-08 and the deadline is 2026-12-11

#### Scenario: Written as fields and back
- **GIVEN** the default English field names and every field is written with its name
- **WHEN** the plugin reads and writes `- [ ] a ➕ 2026-12-01 🛫 2026-12-02 📅 2026-12-03 🗓️ 2026-12-04 ⏰ 09:30 🔁 every week`
- **THEN** the written line is `- [ ] a [created::2026-12-01] [start::2026-12-02] [scheduled::2026-12-03] [due::2026-12-04] [time::09:30] [repeat::every week]`
- **WHEN** every field is written as its emoji and the plugin reads and writes that line
- **THEN** the written line is the first one again

#### Scenario: Emoji and field in one line
- **WHEN** the plugin reads `- [ ] a 📅 2026-12-03 [scheduled::2026-12-04]`
- **THEN** the date is 2026-12-03 and the title is `a [scheduled::2026-12-04]`

#### Scenario: Value that does not fit
- **WHEN** the plugin reads `- [ ] a [due::friday]`
- **THEN** the task has no deadline and the title is `a [due::friday]`

#### Scenario: Configured date names
- **GIVEN** the date field is named `on`, the deadline field `by`, and every field is written with its name
- **WHEN** the plugin reads and writes `- [ ] a [scheduled::2026-12-03] [by::2026-12-04]`
- **THEN** the written line is `- [ ] a [on::2026-12-03] [by::2026-12-04]`

#### Scenario: Rules in a field
- **GIVEN** the repeat rule is written with its name
- **WHEN** the plugin reads and writes `- [ ] a 🔁 every month on the 15th`
- **THEN** the written line is `- [ ] a [repeat::every month on the 15th]`, which reads back as the same rule

#### Scenario: Placeholders in date fields
- **GIVEN** every field is written with its name
- **WHEN** the plugin reads and writes `- [ ] a [scheduled::{{date+1d}}] [time::{{time}}]`
- **THEN** the line is written unchanged

## MODIFIED Requirements

### Requirement: Date attributes in a task line

The plugin SHALL read the following date attributes from a task line, remove them from the title, and
treat the remaining text (with runs of whitespace collapsed) as the title. Each also has a field (see
"Date, time and repeat fields"):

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

### Requirement: Status and field attributes

The plugin SHALL also read and remove these attributes:

| Syntax | Attribute |
| --- | --- |
| `✅ YYYY-MM-DD` or `[completion::YYYY-MM-DD]` | completion date |
| `❌ YYYY-MM-DD` or `[cancelled::YYYY-MM-DD]` | failure date (stored as the completion date) |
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
date, the date with the selected date emoji, the `🗓️` deadline, `⏰` time, `🔁` repeat rule, important, urgent,
shelved, the proposed time marker, `[postponed::N]` (only when N > 0), `[order::N]` (only when set), the goal, blocker and
waiting fields (see "Goal field", task-dependencies and waiting-for), `[estimate::…]` and `[spent::…]` (see
"Time fields"; each only when more than zero), its links (unless one follows a subtask; see task-links
"Links among subtasks"), and `✅` completion date (`❌` for failed tasks). An attribute whose emoji is
turned off is written as its field in the same place (see "Emoji or field per attribute"). A block id comes last (see "Block ids at the end of task lines"). Note lines SHALL be written as `> text` at the task's content column, and subtasks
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

### Requirement: Configurable field names

The names used for the important, urgent, shelved, proposed, postponed, order, goal, blocked-by, waiting,
since, estimate, spent, link, source, created, start, scheduled (the date), due (the deadline), time, repeat, completion
and cancelled fields and the word for "yes" SHALL be configurable. When reading, the plugin SHALL recognize for each field its configured name and its
built-in English name (`important`, `urgent`, `shelved`, `proposed`, `postponed`, `order`, `goal`, `blockedBy`,
`waiting`, `since`, `estimate`, `spent`, `link`, `source`) and Chinese name
(`重要`, `紧急`, `搁置`, `建议`, `顺延`, `排序`, `目标`, `受阻于`, `等待`, `始于`, `预计`, `耗时`, `链接`, `来源`), case-insensitively. The names of the date, time and repeat fields (`created`, `start`,
`scheduled`, `due`, `time`, `repeat`, `completion`, `cancelled`) SHALL be the same in both languages. A built-in name that is configured for another field SHALL NOT be recognized: a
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

#### Scenario: Proposed field under a configured name
- **GIVEN** the proposed field is named `auto` and the word for "yes" is `y`
- **WHEN** the plugin reads and writes `- [ ] a ⏰ 10:10 [建议::是]`
- **THEN** the task's time is proposed and the written line is `- [ ] a ⏰ 10:10 [auto::y]`

### Requirement: Emoji or field per attribute

For each attribute that has an emoji and a field, the user SHALL choose which one the plugin writes
(see settings "Emoji choice per field"): the created date, start date, date, deadline, time, repeat
rule, important (`⏫`), urgent (`🔺`), shelved (`📑`), goal (`🎯`), blocked-by (`⛔`), source (`↪️`), link
(`🔗`), completion date and failure date. All SHALL be written as emojis by default; a saved choice
SHALL be kept. Both forms SHALL always be recognized when reading (the emojis with or without the
variation selector U+FE0F). Fields without an emoji, such as the postponed count, SHALL always be
written as fields.

In scenarios of all capabilities, "emoji shorthands are on" or "off" SHALL mean this choice for
the attributes other than dates, time and repeat rule, which are written as emojis unless a scenario says otherwise.
Scenarios that show a written line with fields such as `[important::yes]` or `[goal::[[Ship v2]]]` have
emoji shorthands off, unless they say otherwise.

#### Scenario: Switching the form
- **GIVEN** a file contains `- [ ] a [important::yes]`
- **WHEN** the user turns the emoji of the important field on and the list is saved again
- **THEN** the line becomes `- [ ] a ⏫`

#### Scenario: Chosen per field
- **GIVEN** the deadline and urgent are written with their names and all other fields as emojis
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-03 🗓️ 2026-12-04 ⏫ 🔺`
- **THEN** the written line is `- [ ] a 📅 2026-12-03 [due::2026-12-04] ⏫ [urgent::yes]`

#### Scenario: On by default
- **GIVEN** a new installation
- **WHEN** an important and urgent task `a` is written
- **THEN** the line is `- [ ] a ⏫ 🔺`

#### Scenario: Saved choice is kept
- **GIVEN** the saved settings have the emoji of the important field off
- **WHEN** Obsidian starts and an important task `a` is written
- **THEN** the emoji is still off and the line is `- [ ] a [important::yes]`

#### Scenario: Variation selector
- **WHEN** the plugin reads `- [ ] a ⏫️ 🔺️` (with U+FE0F after each emoji)
- **THEN** the task is important and urgent

#### Scenario: Postponed stays a field
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a [important::yes] [urgent::yes] [postponed::2]`
- **THEN** the written line is `- [ ] a ⏫ 🔺 [postponed::2]`

### Requirement: Shelved marker

A shelved task SHALL be written as `📑` with emoji shorthands on, and as the `[shelved::yes]` field
(with the configured field name) with them off. Both forms SHALL always be
recognized when reading (the emoji with or without U+FE0F). It is written after urgent.

#### Scenario: Shelved field
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-03 📑`
- **THEN** the task is shelved and the written line is `- [ ] a 📅 2026-12-03 [shelved::yes]`

#### Scenario: Shelved emoji
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a [shelved::yes] [urgent::yes]`
- **THEN** the written line is `- [ ] a 🔺 📑`

### Requirement: Proposed time marker

A task whose time was proposed by "Fit my day" SHALL be written with the field `[proposed::yes]`
(with the configured field name and word for "yes") after shelved and before the postponed count.
The marker has no emoji form: it SHALL be written as a field also with emoji shorthands on.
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

### Requirement: Goal emoji shorthand

A goal link MAY also be written as the emoji `🎯` followed by a wikilink, `🎯[[Ship v2]]`, once per
goal. The plugin SHALL always read this form, with or without a space after the emoji and with or
without the variation selector U+FE0F, and remove it from the title; it SHALL read it before tags
and before a custom repeat rule takes in the rest of the line. A `🎯` that is not followed by a
wikilink SHALL stay part of the title. With emoji shorthands on (the default), the plugin SHALL
write every goal link as `🎯[[link]]` without a space, in the place and order of the goal fields; with
them off it SHALL write the goal fields. The two forms MAY be mixed in one line when
reading.

#### Scenario: Shorthand is read
- **WHEN** the plugin reads `- [ ] Port the parser 🎯[[Ship v2]] 🎯[[Learn Rust]] 📅 2026-12-20`
- **THEN** the task has the title `Port the parser`, the date 2026-12-20 and goal links to `Ship v2` and `Learn Rust`

#### Scenario: Written as shorthands
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]], [[Learn Rust]]] [important::yes]`
- **THEN** the written line is `- [ ] a ⏫ 🎯[[Ship v2]] 🎯[[Learn Rust]]`

#### Scenario: Written as fields
- **GIVEN** emoji shorthands are off and the goal field name is `goal`
- **WHEN** the plugin reads and writes `- [ ] a 🎯[[Ship v2]] 🎯[[Learn Rust]]`
- **THEN** the written line is `- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`

#### Scenario: Space and variation selector
- **WHEN** the plugin reads `- [ ] a 🎯 [[Ship v2]] 🎯️[[Learn Rust]]` (with U+FE0F after the second emoji)
- **THEN** the task has goal links to `Ship v2` and `Learn Rust` and the title `a`

#### Scenario: Mixed forms
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] a 🎯[[Ship v2]] [goal::[[Learn Rust]]]`
- **THEN** the written line is `- [ ] a 🎯[[Ship v2]] 🎯[[Learn Rust]]`

#### Scenario: Path and alias are kept
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] Finish Dune 🎯[[Projects/Goals/2027/Read 12 books|Books]]`
- **THEN** the line is written unchanged

#### Scenario: Before the completion date and the block id
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [x] a 🎯[[Ship v2]] ✅ 2026-12-19 ^abc`
- **THEN** the line is written unchanged

#### Scenario: Emoji without a link
- **WHEN** the plugin reads `- [ ] Hit the 🎯 in May`
- **THEN** the task has no goal link and the title `Hit the 🎯 in May`

#### Scenario: After a custom repeat rule
- **WHEN** the plugin reads `- [ ] Long run 🔁 every Sunday 🎯[[Half marathon]]`
- **THEN** the task has the repeat rule `every Sunday` and a goal link to `Half marathon`

#### Scenario: Shorthand on a subtask
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes the task `- [ ] Release` with the subtask `  - [ ] Write changelog 🎯[[Ship v2]]`
- **THEN** the subtask has a goal link to `Ship v2` and both lines are written unchanged

#### Scenario: Setting does not rewrite files
- **GIVEN** a list file contains `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user turns the emoji of the goal field on
- **THEN** the file is unchanged until the list is saved again, and then contains `- [ ] a 🎯[[Ship v2]]`

### Requirement: Deadline attribute

A task MAY have a deadline in addition to, or without, its date. The plugin SHALL read it from
`🗓️ YYYY-MM-DD`, with or without the variation selector (U+FE0F) after `🗓` and with or without a
space before the date, and SHALL write it as `🗓️`, following "Space after date emojis", or as the field `[due::YYYY-MM-DD]` (see
"Date, time and repeat fields"). The date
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
