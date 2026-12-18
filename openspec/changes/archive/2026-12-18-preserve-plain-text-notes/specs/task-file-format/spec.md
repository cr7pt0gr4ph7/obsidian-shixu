## MODIFIED Requirements

### Requirement: List file layout

Each list SHALL be stored as one Markdown file. When the plugin writes a list file it SHALL write,
in this order: the file's YAML frontmatter unchanged (if any), a level-1 heading with the list's
name (the last path segment of the list name), an empty line, the preamble followed by an empty
line (if any), and then the task section: all tasks of the list, with the text outside tasks in
its place between them (see "Text outside tasks is kept").

#### Scenario: Writing a list with frontmatter and preamble
- **GIVEN** a list file `Work.md` containing
  ```
  ---
  icon: briefcase
  ---
  # Work

  Notes about this list

  - [ ] Prepare review
  ```
- **WHEN** the plugin saves the list after a change
- **THEN** the frontmatter block and the line `Notes about this list` are kept unchanged
- **AND** the file starts its body with `# Work`, followed by the preamble and the task lines

#### Scenario: List in a subfolder
- **WHEN** the plugin writes the list named `Work/Projects`
- **THEN** the heading line is `# Projects`

#### Scenario: Writing a list without frontmatter or preamble
- **GIVEN** the list `Home` has no frontmatter, no preamble and the task `a`
- **WHEN** the plugin saves the list
- **THEN** the file reads `# Home`, an empty line and `- [ ] a`

#### Scenario: Wrong heading is replaced
- **GIVEN** the file `Home.md` starts with the heading `# Old name`
- **WHEN** the plugin saves the list
- **THEN** the heading line is `# Home`

#### Scenario: Text between tasks written in place
- **GIVEN** the list `Home` has the tasks `a` and `b` and, between them, an empty line and the line `Later:`
- **WHEN** the plugin saves the list
- **THEN** the file reads `# Home`, an empty line, `- [ ] a`, an empty line, `Later:` and `- [ ] b`

### Requirement: Task lines

A task line SHALL be a line starting (after optional indentation) with `-` followed by whitespace,
`[` or the end of the line, optionally followed by a status box `[ ]`, `[x]`, `[X]` or `[-]`.
Markdown horizontal rules such as `---`, `- - -`, `***` and `___` SHALL NOT be read as tasks. Lines
inside a fenced code block (from a line starting with ```` ``` ```` or `~~~` to the matching closing
line) SHALL NOT be read as tasks, in the task section or before the first task. The
status SHALL be read as open (`[ ]` or no box), completed (`[x]`, `[X]`) or failed (`[-]`).

#### Scenario: Status boxes
- **WHEN** the task section contains `- [ ] a`, `- [x] b`, `- [X] c`, `- [-] d` and `- e`
- **THEN** `a` and `e` are open, `b` and `c` are completed and `d` is failed

#### Scenario: Horizontal rule
- **WHEN** the task section contains a line `---` or `- - -`
- **THEN** it is not read as a task

#### Scenario: Other bullets
- **WHEN** a line starts with `-foo` or `* [ ] star`
- **THEN** it is not read as a task

#### Scenario: Box without a space
- **WHEN** the task section contains `-[ ] a`
- **THEN** it is read as the open task `a`

#### Scenario: Bare dash
- **WHEN** the task section contains a line `-`
- **THEN** it is read as an open task with an empty title

#### Scenario: Other horizontal rules
- **WHEN** the task section contains a line `***` or `___`
- **THEN** it is not read as a task

#### Scenario: Indented task line
- **WHEN** the task section contains `- [ ] p` followed by `  - [x] b`
- **THEN** `b` is a completed task

#### Scenario: Task line in a code block
- **WHEN** the task section contains `- [ ] a`, an empty line, ```` ``` ````, `- [ ] example` and ```` ``` ````
- **THEN** `a` is the only task
- **AND** the code block is kept unchanged when the plugin saves the list

#### Scenario: Code block before the first task
- **WHEN** a list file contains `# T`, ```` ``` ````, `- [ ] example`, ```` ``` ```` and `- [ ] a`
- **THEN** the code block is the preamble and `a` is the only task

## REMOVED Requirements

### Requirement: Subtasks and notes

**Reason**: It drops plain-text lines of the task section ("Plain text lines are not kept"). Replaced
by "Subtasks and note lines", which reads a task's note by the CommonMark rules for list items, and
by "Text outside tasks is kept", which keeps all other lines.

**Migration**: None needed. Lines that belong to a task's list item become note lines, all other
lines are kept in place. Unindented `>` lines directly below a task line are no longer read as its
note, but are kept in place.

## ADDED Requirements

### Requirement: Subtasks and note lines

The plugin SHALL read a task's subtasks and note the way a CommonMark parser reads a list item.
A task line indented deeper than the task line above it SHALL be a subtask of it; tabs SHALL count
as two spaces. The task's content column SHALL be the column after the dash and the spaces after it
(2 for `- [ ] a`). Every other non-empty line SHALL be a note line of the deepest task whose content
column it is indented to, or of the task it continues as a lazy continuation line (a line of text
directly below the task line or a note line of text). The plugin SHALL show note lines in the detail
drawer and write them as `  > ` lines before the subtasks.

A note line SHALL be stored relative to the task's content column: a `>` and one following space are
removed from a `>` line, and the indentation of other lines is removed, except under a list item of
the note, in a code block and in an indented code block, where the indentation beyond the content
column is kept.

Empty lines inside a task's list item SHALL be kept as one empty note line, but not at the start or
the end of the note. The plugin SHALL write an empty note line as an empty line, so the blocks around
it stay apart, except inside a code block, where it SHALL write `  >`. A note line that starts a
callout (e.g. `[!TIP]`) after other note text SHALL be written after an empty line, so it starts a
new quote and stays a callout.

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

#### Scenario: Lazy continuation line
- **WHEN** the task section is `- [ ] a`, `Some remark` and `- [ ] b`
- **THEN** `Some remark` is a note line of `a`, written as `  > Some remark`

#### Scenario: Nested list items that are not tasks
- **WHEN** the task section is `- [ ] a`, `  * x`, `    * y` and `- [ ] b`
- **THEN** `a` has the note lines `* x` and `  * y`, written as `  > * x` and `  >   * y`

#### Scenario: Tab indentation
- **WHEN** the task section contains `- [ ] p` and a line starting with a tab followed by `- [ ] c`
- **THEN** `c` is a subtask of `p`

#### Scenario: Note after a subtask
- **WHEN** the task section is `- [ ] a`, `  - [ ] c` and `  > n`
- **THEN** `n` is a note line of `a`, because it is indented to the content of `a` but not of `c`
- **AND** the next save writes `- [ ] a`, `  > n`, `  - [ ] c`

#### Scenario: Note of a subtask
- **WHEN** the task section is `- [ ] a`, `  - [ ] c` and `    > n`
- **THEN** `n` is a note line of `c`

#### Scenario: Note lines after an empty line
- **WHEN** the task section is `- [ ] p`, `  > n1`, an empty line and `  > n2`
- **THEN** `p` has the note lines `n1`, an empty line and `n2`
- **AND** the next save writes them as `  > n1`, an empty line and `  > n2`

#### Scenario: Empty line in a code block of a note
- **WHEN** the task section is `- [ ] p`, `  > ~~~`, `  > a`, an empty line, `  > b` and `  > ~~~`
- **THEN** the next save writes the empty line as `  >`, so the code block stays in one quote

#### Scenario: Callout after note text
- **WHEN** the task section is `- [ ] p`, `    some text` and `    > [!TIP] Hint`
- **THEN** `p` has the note lines `some text` and `[!TIP] Hint`
- **AND** the next save writes `  > some text`, an empty line and `  > [!TIP] Hint`

#### Scenario: HTML block ends the task
- **WHEN** the task section is `- [ ] a`, `</details>` and `- [ ] b`
- **THEN** `a` has no note and `</details>` belongs to no task

#### Scenario: Unindented quote ends the task
- **WHEN** the task section is `- [ ] a`, `> quote` and `- [ ] b`
- **THEN** `a` has no note and `> quote` belongs to no task

#### Scenario: Notes shown in the detail drawer
- **WHEN** the task section is `- [ ] p` followed by `    plain text`
- **AND** the user opens `p` in the detail drawer
- **THEN** the drawer shows `plain text` as a note line of `p`

### Requirement: Text outside tasks is kept

Lines of the task section that belong to no task by "Subtasks and note lines", including the empty
lines between tasks, SHALL be written back unchanged whenever the plugin saves the list, except as
described in "Repeated empty lines are collapsed". Such text SHALL keep its place among the list's
top-level tasks: it is written before the top-level task that had the same position when the list
was read, and text after the last task stays at the end. Moving, reordering, completing, editing or
deleting tasks SHALL NOT change or drop it; a task moved within the list may end up away from the
text that surrounded it. Empty lines at the end of the file SHALL NOT be kept.

#### Scenario: Paragraph between tasks
- **WHEN** the task section is
  ```
  - [ ] a

  Some remark
  - [ ] b
  ```
- **AND** the user completes `b`
- **THEN** the file contains `- [ ] a`, an empty line, `Some remark` and `- [x] b ✅ 2026-12-05`, assuming today is 2026-12-05

#### Scenario: Horizontal rule between tasks
- **WHEN** the task section is
  ```
  - [ ] a
  ---
  - [ ] b
  ```
- **THEN** `a` and `b` are the only tasks, neither has a note
- **AND** the line `---` stays between them when the plugin saves the list

#### Scenario: Heading and quote between tasks
- **WHEN** the task section is `- [ ] a`, `## Later`, `> quoted` and `- [ ] b`
- **AND** the plugin saves the list
- **THEN** `## Later` and `> quoted` stay unchanged between `a` and `b`

#### Scenario: Empty lines between tasks
- **WHEN** the task section is `- [ ] a`, an empty line and `- [ ] b`
- **AND** the plugin saves the list
- **THEN** the empty line stays between `a` and `b`

#### Scenario: Reordering keeps the text in place
- **GIVEN** the task section is `- [ ] a`, `---` and `- [ ] b`
- **WHEN** the user drags `b` above `a`
- **THEN** the file contains `- [ ] b`, `---` and `- [ ] a`

#### Scenario: Deleting a task keeps the text
- **GIVEN** the task section is `- [ ] a`, an empty line, `Later:` and `- [ ] b`
- **WHEN** the user deletes `a`
- **THEN** the file still contains the line `Later:`

#### Scenario: Moving a task to another list keeps the text
- **GIVEN** the list `Home` has the task section `- [ ] a`, `---` and `- [ ] b`
- **WHEN** the user moves `a` to the list `Work`
- **THEN** `Home` still contains the line `---` and `Work` does not

#### Scenario: Text after the last task
- **GIVEN** the task section is `- [ ] a`, an empty line and `Footer`
- **WHEN** the user adds the task `b` to the list
- **THEN** the file contains `- [ ] a`, `- [ ] b` and, after them, an empty line and `Footer`

### Requirement: Repeated empty lines are collapsed

When the plugin saves a list, it SHALL write each run of two or more empty lines in the preamble,
in the task section and in a task's note as one empty line, except inside a fenced code block and
between two lines of an indented code block (lines indented by four or more spaces).

#### Scenario: Run of empty lines between tasks
- **WHEN** the task section is `- [ ] a`, three empty lines and `- [ ] b`
- **AND** the plugin saves the list
- **THEN** one empty line stays between `a` and `b`

#### Scenario: Empty lines in a fenced code block
- **WHEN** the task section is `- [ ] a`, an empty line, ```` ``` ````, `x`, two empty lines, `y` and ```` ``` ````
- **AND** the plugin saves the list
- **THEN** both empty lines inside the code block are kept
