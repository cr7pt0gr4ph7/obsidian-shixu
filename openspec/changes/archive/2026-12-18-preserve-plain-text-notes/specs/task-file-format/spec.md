## REMOVED Requirements

### Requirement: Subtasks and notes

**Reason**: It drops plain-text lines of the task section ("Plain text lines are not kept"). Replaced
by "Subtasks and note lines" and "No text is lost on save", which keep them as notes.

**Migration**: None needed. Files are read as before, except that lines dropped until now become
note lines.

## ADDED Requirements

### Requirement: Subtasks and note lines

A task line indented deeper than the previous task line SHALL be a subtask of it; tabs SHALL count
as two spaces. A line starting (after indentation) with `>` SHALL be a note line of the most
recently read task, with the `>` and one following space removed. A non-empty line that is
neither a task line nor a `>` line and is indented deeper than the most recently read task SHALL
also be a note line of that task, with its indentation removed. Empty lines SHALL be skipped; they
do not end the note of the previous task.

#### Scenario: Nested tasks and notes
- **WHEN** the task section is
  ```
  - [ ] Parent
    > first note line
    - [ ] Child
  ```
- **THEN** `Parent` has the note `first note line` and the subtask `Child`

#### Scenario: Indented plain text is a note
- **WHEN** the task section is
  ```
  - [ ] Parent
      first note line
      - [ ] Child
  ```
- **THEN** `Parent` has the note `first note line` and the subtask `Child`
- **AND** the next save writes the note as `  > first note line`

#### Scenario: Tab indentation
- **WHEN** the task section contains `- [ ] p` and a line starting with a tab followed by `- [ ] c`
- **THEN** `c` is a subtask of `p`

#### Scenario: Note after a subtask
- **WHEN** the task section is `- [ ] a`, `  - [ ] c` and `  > n`
- **THEN** `n` is a note line of `c`, the most recently read task

#### Scenario: Note lines after an empty line
- **WHEN** the task section is `- [ ] p`, `  > n1`, an empty line and `  > n2`
- **THEN** `p` has the note lines `n1` and `n2`
- **AND** the next save writes them as `  > n1` and `  > n2`, without the empty line

#### Scenario: Notes shown in the detail drawer
- **WHEN** the task section is `- [ ] p` followed by `    plain text`
- **AND** the user opens `p` in the detail drawer
- **THEN** the drawer shows `plain text` as a note line of `p`

### Requirement: No text is lost on save

Saving a list SHALL NOT drop any non-empty line of its task section. A non-empty line that is
neither a task line nor a note line by the rules above (e.g. an unindented paragraph between tasks,
a horizontal rule, or a `>` line after an empty line) SHALL be kept as a note line of the task
above it.

#### Scenario: Paragraph between tasks
- **WHEN** the task section is
  ```
  - [ ] a
  Some remark
  - [ ] b
  ```
- **AND** the user completes `b`
- **THEN** the file still contains `Some remark`, written as the note `  > Some remark` of `a`

#### Scenario: Horizontal rule between tasks
- **WHEN** the task section is
  ```
  - [ ] a
  ---
  - [ ] b
  ```
- **THEN** `a` and `b` are the only tasks and `a` has the note `---`

#### Scenario: Plain text after a subtask
- **WHEN** the task section is `- [ ] a`, `  - [ ] c` and `remark`
- **THEN** `remark` is a note line of `c`, the task above it

#### Scenario: Heading between tasks
- **WHEN** the task section is `- [ ] a`, `## Later` and `- [ ] b`
- **AND** the plugin saves the list
- **THEN** `a` and `b` are the only tasks and the file contains `  > ## Later` below `a`
