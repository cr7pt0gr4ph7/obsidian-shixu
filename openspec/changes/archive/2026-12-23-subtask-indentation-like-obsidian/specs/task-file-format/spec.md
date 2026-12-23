## MODIFIED Requirements

### Requirement: Subtask indentation

The plugin SHALL write each level of subtasks indented as chosen in the setting "Subtask
indentation": like Obsidian's editor ("Like Obsidian", the default), two spaces ("2 spaces"), four spaces
("4 spaces") or one tab ("1 tab"). "Like Obsidian" SHALL be one tab while "Indent using tabs" is on in
Obsidian's Editor settings, and four spaces while it is off, as it is when a list is written; if Obsidian's
setting cannot be read, it SHALL be one tab, Obsidian's default.
A task's note lines SHALL be written at its content column: the indentation of its line followed by
two spaces and `> `. Any indentation SHALL be recognized when reading (see "Subtasks and note
lines"). Changing the setting SHALL NOT rewrite files: a list is written with the new indentation
the next time it is saved. Where the scenarios of other requirements show written subtasks, they
assume "2 spaces".

#### Scenario: Default indentation
- **GIVEN** a new installation in a vault with Obsidian's default settings
- **WHEN** a task `p` with the subtask `c` is written
- **THEN** the lines are `- [ ] p` and a tab followed by `- [ ] c`

#### Scenario: Like Obsidian
- **GIVEN** "Subtask indentation" is "Like Obsidian"
- **AND** a list with the task `p` and its subtask `c`, which has the note line `n`
- **WHEN** the user turns Obsidian's "Indent using tabs" off
- **THEN** the next save writes `- [ ] p`, `    - [ ] c` and `      > n`
- **WHEN** the user turns it on again
- **THEN** the next save writes a tab before `- [ ] c` and a tab before `  > n`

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
