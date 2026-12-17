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
also be a note line of that task, with its indentation removed. An empty line SHALL end the note of
the previous task.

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
