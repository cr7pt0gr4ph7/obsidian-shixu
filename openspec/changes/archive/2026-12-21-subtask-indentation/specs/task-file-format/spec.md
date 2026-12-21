## ADDED Requirements

### Requirement: Subtask indentation

The plugin SHALL write each level of subtasks indented as chosen in the setting "Subtask
indentation": two spaces ("2 spaces"), four spaces ("4 spaces") or one tab ("1 tab", the default).
A task's note lines SHALL be written at its content column: the indentation of its line followed by
two spaces and `> `. Any indentation SHALL be recognized when reading (see "Subtasks and note
lines"). Changing the setting SHALL NOT rewrite files: a list is written with the new indentation
the next time it is saved. Where the scenarios of other requirements show written subtasks, they
assume "2 spaces".

#### Scenario: Default indentation
- **GIVEN** a new installation
- **WHEN** a task `p` with the subtask `c` is written
- **THEN** the lines are `- [ ] p` and a tab followed by `- [ ] c`

#### Scenario: Four spaces
- **GIVEN** "Subtask indentation" is "4 spaces"
- **WHEN** a task `p` with the subtask `c`, which has the note line `n` and the subtask `d`, is written
- **THEN** the lines are `- [ ] p`, `    - [ ] c`, `      > n` and `        - [ ] d`

#### Scenario: One tab
- **GIVEN** "Subtask indentation" is "1 tab"
- **WHEN** a task `p` with the note line `m` and the subtask `c`, which has the note line `n` and the subtask `d`, is written
- **THEN** the lines are `- [ ] p`, `  > m`, a tab and `- [ ] c`, a tab and `  > n`, and two tabs and `- [ ] d`

#### Scenario: Other indentation read
- **GIVEN** "Subtask indentation" is "1 tab"
- **WHEN** the plugin reads `- [ ] p` with the subtask `  - [ ] c`, indented by two spaces
- **THEN** `c` is a subtask of `p`, and the next save indents it with a tab

## MODIFIED Requirements

### Requirement: Writing task lines

When saving a list the plugin SHALL write each task as
`- [<status>] <title>` followed, in this order, by: its tags (`#tag`), `➕` created date, `🛫` start
date, the date with the selected date emoji, `⏰` time, `🔁` repeat rule, important, urgent,
shelved, `[postponed::N]` (only when N > 0), `[order::N]` (only when set), and `✅` completion date (`❌` for
failed tasks). Note lines SHALL be written as `> text` at the task's content column, and subtasks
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
