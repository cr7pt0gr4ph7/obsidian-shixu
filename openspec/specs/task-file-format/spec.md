# task-file-format Specification

## Purpose

Defines how lists and tasks are stored as Markdown in the vault: the layout of a list file, the
syntax of a task line, and how the plugin reads and writes it. Tasks, subtasks and notes stay
readable and editable in any Markdown editor.

## Requirements

### Requirement: List file layout

Each list SHALL be stored as one Markdown file. When the plugin writes a list file it SHALL write,
in this order: the file's YAML frontmatter (if any), a level-1 heading with the list's name (the
last path segment of the list name), an empty line, the preamble followed by an empty line (if
any), and then the task section: all tasks of the list, with the text outside tasks in its place
between them (see "Text outside tasks is kept"). The frontmatter SHALL be written unchanged, except
for the list's icon and color properties when the user applies a list appearance (see task-lists
"List color and icon"), the list figures while "Write list figures to frontmatter" is on (see
list-figures "Writing the list figures") and its default date and default tags properties when the
user applies list defaults (see task-lists "Writing the list defaults").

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

#### Scenario: Frontmatter with list figures
- **GIVEN** "Write list figures to frontmatter" is on and the frontmatter of `Work.md` is `---` / `icon: briefcase` / `tasks-open: 1` / `---`
- **WHEN** the plugin saves the list after a change
- **THEN** the line `icon: briefcase` is unchanged, `tasks-open:` has the current value in its place and the four missing figures follow it

#### Scenario: Default properties are kept on save
- **GIVEN** the list file `Errands.md` has `default-date: today` and a block-style `default-tags` list in its frontmatter
- **WHEN** the user adds a task to `Errands`
- **THEN** the frontmatter is written back unchanged

### Requirement: Reading the task section

When reading a list file the plugin SHALL split off the YAML frontmatter (a block from a first
line `---` to the next `---` line), drop the first heading line after it, and keep all text before
the first task line as the preamble. Everything from the first task line on SHALL be read as the
task section.

#### Scenario: File without tasks
- **WHEN** a list file contains only a heading and some text
- **THEN** the text is kept as the preamble and the list has no tasks

#### Scenario: Frontmatter, heading and preamble
- **WHEN** a list file contains the frontmatter `---` / `a: 1` / `---`, the heading `# T`, the line `pre` and the task line `- [ ] x`
- **THEN** the frontmatter is kept, the heading is dropped, `pre` is the preamble and `x` is the only task

#### Scenario: Text after the first task
- **WHEN** a list file contains `# T`, `- [ ] a`, a line `Some text` and `- [ ] b`
- **THEN** both `a` and `b` are tasks and `Some text` is not part of the preamble

### Requirement: Task lines

A task line SHALL be a line starting (after optional indentation) with `-` followed by whitespace,
`[` or the end of the line, optionally followed by a status box: `[`, exactly one character and `]`.
Markdown horizontal rules such as `---`, `- - -`, `***` and `___` SHALL NOT be read as tasks. Lines
inside a fenced code block (from a line starting with ```` ``` ```` or `~~~` to the matching closing
line) SHALL NOT be read as tasks, in the task section or before the first task. The
status SHALL be the status that has the box (see task-statuses "Status definitions"); a line without
a box SHALL have the status `open`, and a box that no status defines SHALL be kept as it is (see
task-statuses "Unknown boxes").

#### Scenario: Status boxes
- **WHEN** the task section contains `- [ ] a`, `- [x] b`, `- [X] c`, `- [-] d` and `- e`
- **THEN** `a` and `e` are open, `b` and `c` are completed and `d` is failed

#### Scenario: Boxes of other statuses
- **WHEN** the task section contains `- [/] a`, `- [&] b` and `- [!] c`
- **THEN** `a` is in progress, `b` is waiting and `c` is a task titled `c` with an unknown box
- **AND** saving the list writes the three lines unchanged

#### Scenario: Wikilink at the start of the title
- **WHEN** the task section contains `- [[Plan]] review`
- **THEN** it is read as the open task `[[Plan]] review`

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

### Requirement: Attribute value formats

The space between an emoji and its value SHALL be optional. One-digit months and days SHALL be
accepted and normalized to two digits; a one-digit hour SHALL be normalized to two digits.

#### Scenario: Compact dates
- **WHEN** the plugin reads `- [ ] a 📅2026-12-5 ⏰9:30`
- **THEN** the date is 2026-12-05 and the time is 09:30

#### Scenario: One-digit month
- **WHEN** the plugin reads `- [ ] a 📅 2026-1-5 ⏰ 9:05`
- **THEN** the date is 2026-01-05 and the time is 09:05

#### Scenario: Compact created and start dates
- **WHEN** the plugin reads `- [ ] a ➕2026-12-01 🛫2026-12-02`
- **THEN** the created date is 2026-12-01 and the start date 2026-12-02

### Requirement: Repeat rule syntax

A repeat rule of the standard form `every [N] day|weekday|week|month|year[s]` SHALL be read
case-insensitively and stored in lower case. The continuations the Obsidian Tasks plugin allows after
such a rule SHALL stay part of it and be kept as written, in any number and order:

| Continuation | Examples |
| --- | --- |
| `on` or `in` with weekdays, months, days of the month or ordinal weekdays, also as a list | `on Sunday`, `on Tuesday, Friday`, `on the 1st and 15th`, `on the last`, `on the 2nd last Friday`, `in January` |
| `at` with hours | `at 9` |
| `until` with a date | `until June 30, 2027`, `until 2027-06-30` |
| `for N times` | `for 10 times` |
| `when done` | `when done` |

Any other words after a standard rule, and any text after the next attribute marker or tag, SHALL NOT
be part of the rule; they stay in the title. Any other text after `🔁` SHALL be kept verbatim as
a custom rule, up to the next attribute marker (`➕`, `🛫`, `📅`, `⏳`, `⏰`, `✅`, `❌`, `⏫`, `🔺`,
`🗓️`, `⛔`, `🎯`, `🔗`, `📑`, `[`) or tag (a `#` that starts a tag, see "Tag recognition").

#### Scenario: Standard rule
- **WHEN** the plugin reads `- [ ] a 🔁 Every 2 Weeks`
- **THEN** the repeat rule is `every 2 weeks`

#### Scenario: Custom rule ends at the next marker
- **WHEN** the plugin reads `- [ ] a 🔁 每天 ⏳ 2026-12-05`
- **THEN** the repeat rule is `每天` and the date is 2026-12-05

#### Scenario: Custom rule ends at a tag or priority
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work ⏫`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and is important

#### Scenario: Upper-case single-period rule
- **WHEN** the plugin reads `- [ ] a 🔁 EVERY WEEKDAY`
- **THEN** the repeat rule is `every weekday`

#### Scenario: Interval in days
- **WHEN** the plugin reads `- [ ] a 🔁 every 3 days`
- **THEN** the repeat rule is `every 3 days`

#### Scenario: Tag at the end of the line
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work`
- **THEN** the repeat rule is `每天` and the task has the tag `work`
- **AND** the next save writes `- [ ] a #work 🔁 每天`

#### Scenario: Text after a tag that ends a custom rule
- **WHEN** the plugin reads `- [ ] a 🔁 每天 #work 晚上`
- **THEN** the repeat rule is `每天`, the task has the tag `work` and its title is `a 晚上`

#### Scenario: `#` that does not start a tag
- **WHEN** the plugin reads `- [ ] a 🔁 每周 C# 课 #3`
- **THEN** the repeat rule is `每周 C# 课 #3` and the task has no tags

#### Scenario: Continuation stays with the rule
- **WHEN** the plugin reads and writes `- [ ] Rent 📅 2026-12-15 🔁 every month on the 15th`
- **THEN** the title is `Rent`, the repeat rule is `every month on the 15th` and the written line is identical

#### Scenario: Continuation ends at the next marker or tag
- **WHEN** the plugin reads `- [ ] Rent 🔁 every week on Sunday when done #home 📅 2026-12-15`
- **THEN** the title is `Rent`, the repeat rule is `every week on Sunday when done`, the task has the tag `home` and the date is 2026-12-15

#### Scenario: Other words after a standard rule
- **WHEN** the plugin reads `- [ ] a 🔁 every week on Sunday Foo`
- **THEN** the repeat rule is `every week on Sunday` and the title is `a Foo`

#### Scenario: Continuation behind another marker
- **WHEN** the plugin reads `- [ ] Rent 🔁 every week 📅 2026-12-15 on Sunday`
- **THEN** the repeat rule is `every week` and the title is `Rent on Sunday`

### Requirement: Tag recognition

Tags SHALL follow Obsidian's rules: `#` at the start of the text or after whitespace, followed by
the longest run of characters that are not whitespace, not General or Supplemental Punctuation
(U+2000–U+206F, U+2E00–U+2E7F) and not one of ``'!"#$%&()*+,.:;<=>?@^`{|}~[]\``. Purely numeric
tags SHALL NOT be tags. Letters of any script, digits, emoji, `_`, `-` and `/` SHALL be allowed.
A tag SHALL be recorded once per task even if it appears several times. A `#` inside a wikilink, a
Markdown link or an address with a scheme SHALL NOT start a tag, and the link SHALL stay as written.

#### Scenario: Tag ends at punctuation
- **WHEN** the plugin reads `- [ ] a #tag, more`
- **THEN** the task has the tag `tag`

#### Scenario: Unicode and nested tags
- **WHEN** the plugin reads `- [ ] a #Übung #项目/化学`
- **THEN** the task has the tags `Übung` and `项目/化学`

#### Scenario: `#` inside a word
- **WHEN** the plugin reads `- [ ] see page#3`
- **THEN** the task has no tags

#### Scenario: Duplicate tag
- **WHEN** the plugin reads `- [ ] a #x #x`
- **THEN** the task has the tag `x` once

#### Scenario: Allowed characters
- **WHEN** the plugin reads `- [ ] a #ok_go-1/b #🎉`
- **THEN** the task has the tags `ok_go-1/b` and `🎉`

#### Scenario: Numeric tag
- **WHEN** the plugin reads `- [ ] a #2026`
- **THEN** the task has no tags and `#2026` stays in the title

#### Scenario: Tag ends at General Punctuation
- **WHEN** the plugin reads `- [ ] a #tag—more`
- **THEN** the task has the tag `tag`

#### Scenario: Tag at the start
- **WHEN** the plugin reads `- [ ] #urgent call`
- **THEN** the task has the tag `urgent`

#### Scenario: `#` inside a link
- **WHEN** the plugin reads `- [ ] a [[Note #Heading]] [b #c](https://example.com) #tag`
- **THEN** the only tag is `tag` and the title is `a [[Note #Heading]] [b #c](https://example.com)`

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

### Requirement: Block ids at the end of task lines

When the text of a task line ends with an Obsidian block id (`^` followed by letters, digits and
`-`) once its attributes are removed, the plugin SHALL keep the block id with the task and SHALL NOT
make it part of the title. When writing the task, the plugin SHALL write the block id last on the
line, after all attributes. The next occurrence of a repeating task SHALL NOT get the block id.

#### Scenario: Block id kept at the end
- **WHEN** the plugin reads `- [ ] Review the plan 📅 2026-12-05 ^review` and the user completes the task on 2026-12-05
- **THEN** the task's title is `Review the plan`
- **AND** the written line is `- [x] Review the plan 📅 2026-12-05 ✅ 2026-12-05 ^review`

#### Scenario: Block id before the attributes
- **WHEN** the plugin reads `- [ ] Pay rent ^rent-2026 📅 2026-12-07`
- **THEN** the task's title is `Pay rent`
- **AND** the next save writes `- [ ] Pay rent 📅 2026-12-07 ^rent-2026`

#### Scenario: Block id after a custom repeat rule
- **WHEN** the plugin reads `- [ ] Gym 🔁 每周一 ^gym`
- **THEN** the repeat rule is `每周一` and the block id is `gym`

#### Scenario: Caret inside the title
- **WHEN** the plugin reads `- [ ] Compute x^2 for ^ values`
- **THEN** the task's title is `Compute x^2 for ^ values` and it has no block id

#### Scenario: Next occurrence without the block id
- **GIVEN** the task `- [ ] Water plants 📅 2026-12-05 🔁 every week ^water`
- **WHEN** the user completes it on 2026-12-05
- **THEN** the completed task keeps `^water` and the new task `- [ ] Water plants 📅 2026-12-12 🔁 every week` has no block id

### Requirement: Block ids written on request

The plugin SHALL add a block id to a task line in three cases only: when a script pins the task, when the user
creates a task with "Replace selection with link" (see task-capture "Replace selection with link"), and
when the user chooses a task without one as a blocker (see task-dependencies "Choosing blockers";
that block id is six characters long, without the prefix `qx-`). When a script asks for one (see
plugin-api "Pinning a task") or a selection is replaced, and the task line has none, the plugin SHALL write a block id of the
form `^qx-` followed by six lower-case letters or digits that no other block of the file uses, last
on the task's line after all attributes, and SHALL change nothing else in the file. From then on the
block id SHALL be kept like any other (see "Block ids at the end of task lines").

#### Scenario: Block id added on request
- **GIVEN** the list file `Work.md` holds `- [ ] Pay rent 📅 2026-12-07`
- **WHEN** a script pins the task `Pay rent`
- **THEN** the line reads `- [ ] Pay rent 📅 2026-12-07 ^qx-` followed by six lower-case letters or digits
- **AND** no other line of `Work.md` has changed

#### Scenario: Existing block id is kept
- **GIVEN** the line `- [ ] Review the plan 📅 2026-12-05 ^review`
- **WHEN** a script pins the task
- **THEN** the line is unchanged

#### Scenario: Never without a request
- **GIVEN** a list file whose task lines have no block ids
- **WHEN** the user adds, edits, completes, moves and reorders tasks in the view, without choosing a blocker
- **THEN** no task line of the file has a block id

#### Scenario: Unique in the file
- **GIVEN** a script pinned two tasks of `Work.md`
- **THEN** their block ids differ

#### Scenario: Kept when the task is edited
- **GIVEN** a pinned task with the line `- [ ] Pay rent 📅 2026-12-07 ^qx-k3m9q2`
- **WHEN** the user renames it to `Pay the rent` and completes it on 2026-12-07
- **THEN** the line reads `- [x] Pay the rent 📅 2026-12-07 ✅ 2026-12-07 ^qx-k3m9q2`

#### Scenario: Block id for a replaced selection
- **GIVEN** "Replace selection with link" is on
- **WHEN** the user captures `Send the slides` into `Work` without a source link
- **THEN** `Work.md` gets `- [ ] Send the slides ^qx-` followed by six lower-case letters or digits

#### Scenario: No block id without replacing
- **GIVEN** "Replace selection with link" is off
- **WHEN** the user captures `Send the slides` into `Work` without a source link
- **THEN** `Work.md` gets `- [ ] Send the slides`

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

### Requirement: Field values and renaming

As "yes" it SHALL accept the configured
word, `是`, `true`, `yes` and `1`. When writing, only the configured names SHALL be used. Changing
a name SHALL NOT rewrite existing files; a list is written with the new name the next time it is
saved.

#### Scenario: Other values are not flags
- **WHEN** the plugin reads `- [ ] a [important::no]`
- **THEN** the task is not important

#### Scenario: Previous custom name is lost
- **GIVEN** a file was written with the custom name `[prio::yes]` and the name is then changed to `weight`
- **WHEN** the plugin reads the file
- **THEN** `[prio::yes]` is no longer recognized and stays part of the title

#### Scenario: Accepted values for yes
- **GIVEN** the word for "yes" is `y`
- **WHEN** the plugin reads `- [ ] a [important::true]`, `- [ ] b [important::1]`, `- [ ] c [important::是]`, `- [ ] d [important::yes]` and `- [ ] e [important::y]`
- **THEN** all five tasks are important

#### Scenario: Written with the configured names
- **GIVEN** the field names are the English defaults
- **WHEN** the plugin reads and writes `- [ ] a [重要::是]`
- **THEN** the written line is `- [ ] a [important::yes]`

#### Scenario: Renaming does not rewrite files
- **GIVEN** a list file contains `- [ ] a [important::yes]`
- **WHEN** the user changes the important field name to `prio`
- **THEN** the file is unchanged until the list is saved again, and then contains `- [ ] a [prio::yes]`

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

### Requirement: Selectable date emoji

The plugin SHALL write task dates with the selected date emoji, `📅` (default, "date") or `⏳`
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

### Requirement: Space after date emojis

The plugin SHALL write a space between `➕`, `🛫`, the date emoji, `🗓️`, `⏰`, `✅` or `❌` and the value
(`📅 2026-12-05`). This SHALL NOT depend on a setting: a choice saved by an earlier version SHALL have no effect. Lines
without the space (`📅2026-12-05`) SHALL be recognized too, and SHALL stay as they are until their list is saved for
another reason.

#### Scenario: Default writing
- **GIVEN** a new installation
- **WHEN** a task with the created date 2026-12-01, the date 2026-12-05 and the time 09:30 is written
- **THEN** the line contains `➕ 2026-12-01 📅 2026-12-05 ⏰ 09:30`

#### Scenario: Lines without the space
- **GIVEN** a list file contains `- [ ] a 📅2026-12-05 ⏰09:30` and `- [x] b ✅2026-12-05`
- **WHEN** the plugin reads the file
- **THEN** `a` has the date 2026-12-05 and the time 09:30, `b` is completed on 2026-12-05, and the file is unchanged
- **WHEN** another task of the list is completed
- **THEN** the lines are `- [ ] a 📅 2026-12-05 ⏰ 09:30` and `- [x] b ✅ 2026-12-05`

#### Scenario: Turned off in an earlier version
- **GIVEN** an earlier version saved that no space is written
- **WHEN** the list with `- [ ] a 📅2026-12-05` is saved
- **THEN** the line is `- [ ] a 📅 2026-12-05`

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

### Requirement: Created date

With the setting "Add creation date to new tasks" on, the plugin SHALL give every newly created task (including
the next occurrence of a repeating task and its subtasks) today's date as `➕` created date.
Existing tasks SHALL NOT be changed.

#### Scenario: New task gets a created date
- **GIVEN** today is 2026-02-08 and the setting is on
- **WHEN** the user creates the task `a`
- **THEN** the line is written as `- [ ] a ➕ 2026-02-08`

#### Scenario: Setting off
- **GIVEN** the setting is off
- **WHEN** the user creates the task `a`
- **THEN** the line is written as `- [ ] a`, without `➕`

#### Scenario: Next occurrence gets a created date
- **GIVEN** today is 2026-02-08 and the setting is on
- **WHEN** the user completes `- [ ] a 📅 2026-02-08 🔁 every day` with the subtask `- [ ] b`
- **THEN** the next occurrence and its subtask `b` are written with `➕ 2026-02-08`

#### Scenario: Existing tasks unchanged
- **GIVEN** the setting is on and the list contains `- [ ] old`
- **WHEN** the user adds a task to the list
- **THEN** `- [ ] old` is written without a created date

### Requirement: Goal field

A task or subtask line MAY contain goal fields, `[goal::[[Ship v2]]]`: an inline field whose value is
a wikilink. The plugin SHALL read each as one goal link and remove it from the title. It SHALL
recognize the configured goal field name and, unless another field is configured under that name, the
built-in names `goal` and `目标`. The wikilink MAY hold a path, an alias and a heading or block part;
the goal is the linked note. A plain-text value, `[goal::Ship v2]`, SHALL be read as a link to the
note of that name. A field MAY hold several wikilinks separated by commas, `[goal::[[Ship v2]], [[Learn Rust]]]`, each read as
one goal link. A field with an empty value SHALL stay part of the title. A second link to the
same note in one line SHALL be dropped. Goal fields SHALL be read before tags, so text inside the
link is never read as a tag.

When writing, the plugin SHALL write the goal fields after the order field and before the completion
date, in the order read, one field per goal under the configured field name, or as emoji shorthands (see
"Goal emoji shorthand"). A link that was read SHALL be written with
the wikilink as it was read; a plain-text value SHALL be written as a wikilink; a link the plugin
adds SHALL use the link text Obsidian generates for the goal note.

#### Scenario: Goal field is read
- **WHEN** the plugin reads `- [ ] Write release notes [goal::[[Ship v2]]] 📅 2026-12-20`
- **THEN** the task has the title `Write release notes`, the date 2026-12-20 and a goal link to `Ship v2`

#### Scenario: Place in the written line
- **GIVEN** the field names are the English defaults and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] Write notes [goal::[[Ship v2]]] #work 📅 2026-12-20 [important::yes]`
- **THEN** the written line is `- [ ] Write notes #work 📅 2026-12-20 [important::yes] [goal::[[Ship v2]]]`

#### Scenario: Before the completion date and the block id
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc`
- **THEN** the written line is `- [x] a [goal::[[Ship v2]]] ✅ 2026-12-19 ^abc`

#### Scenario: Several goal fields
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Learn Rust]]] [goal::[[Ship v2]]]`
- **THEN** the task has goal links to `Learn Rust` and `Ship v2`, and the line is written unchanged

#### Scenario: Path and alias are kept
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]`
- **THEN** the line is written unchanged

#### Scenario: Chinese field name
- **GIVEN** the goal field name is `goal` and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [目标::[[Ship v2]]]`
- **THEN** the task has a goal link to `Ship v2` and the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Configured field name
- **GIVEN** the goal field name is `aim` and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [aim::[[Ship v2]]]`
- **THEN** the task has a goal link to `Ship v2` and the line is written unchanged

#### Scenario: Plain-text value
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::Ship v2]`
- **THEN** the task has a goal link to `Ship v2` and the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Several links in one field
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]], [[Learn Rust]]]`
- **THEN** the task has goal links to `Ship v2` and `Learn Rust`, and the written line is `- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`

#### Scenario: Empty value
- **WHEN** the plugin reads `- [ ] a [goal::]`
- **THEN** the task has no goal link and the title `a [goal::]`

#### Scenario: Repeated link
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [goal::[[Ship v2]]] [goal::[[Ship v2]]]`
- **THEN** the written line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Text in the link is not a tag
- **WHEN** the plugin reads `- [ ] a [goal::[[Plans/Q1 #urgent fixes]]]`
- **THEN** the task has no tags and a goal link to `Plans/Q1 #urgent fixes`

#### Scenario: Goal field on a subtask
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes the task `- [ ] Release` with the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]`
- **THEN** the subtask has a goal link to `Ship v2` and both lines are written unchanged

#### Scenario: Other wikilinks stay in the title
- **WHEN** the plugin reads `- [ ] Review [[Ship v2]] with Ana`
- **THEN** the task has no goal link and the title `Review [[Ship v2]] with Ana`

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

### Requirement: Unknown fields are kept whole

A field `[name::value]` whose name the plugin does not know, or whose value the field does not accept,
SHALL stay part of the title with its text unchanged, including its whitespace. The plugin SHALL read no
date, time, repeat rule, priority, tag, link or other attribute from the text inside such a field.
Attributes outside it SHALL be read as usual. The value ends at the bracket that closes the field:
brackets inside it, such as those of a wikilink, count in pairs. Text without that closing bracket is
not a field.

#### Scenario: Time in an unknown field
- **WHEN** the plugin reads and writes `- [ ] Call [slot::⏰ 09:00]`
- **THEN** the task has no time, its title is `Call [slot::⏰ 09:00]` and the written line is unchanged

#### Scenario: Date beside the task's date
- **WHEN** the plugin reads and writes `- [ ] Draft [review::📅 2026-12-30] 📅 2026-12-21`
- **THEN** the task's date is 2026-12-21 and the written line is unchanged

#### Scenario: Priority in an unknown field
- **WHEN** the plugin reads `- [ ] Draft [level::⏫]`
- **THEN** the task is not important and its title is `Draft [level::⏫]`

#### Scenario: Known field with another value
- **WHEN** the plugin reads and writes `- [ ] Draft [estimate::by ⏰ 09:00]`
- **THEN** the task has neither an estimate nor a time and the written line is unchanged

#### Scenario: Unknown field after a custom repeat rule
- **WHEN** the plugin reads `- [ ] Draft 🔁 每天 [effort::3]`
- **THEN** the repeat rule is `每天` and the title is `Draft [effort::3]`

#### Scenario: Attributes around unknown fields
- **WHEN** the plugin reads `- [ ] A #work [x::#a  ⏫] b [estimate::2h] ⏰ 9:30`
- **THEN** the title is `A [x::#a  ⏫] b`, the only tag is `work`, the estimate is 120 minutes, the time is 09:30 and the task is not important

### Requirement: Links are kept whole

The plugin SHALL read no date, time, repeat rule, priority, tag, field, block id or other attribute from inside
a link on a task line, and SHALL write the link back unchanged, including its whitespace. A link is a wikilink
(`[[Note#Heading|alias]]`), a Markdown link (`[text](target "title")`, whatever the target) or an address with
a scheme (`https://…`, `obsidian://…`), which ends at whitespace, a comma, a bracket, `<` or `>`. This also
applies to links that are the value of a field or an emoji. Attributes around links SHALL be read as usual.
Text that is not a complete link, such as an unclosed `[[`, SHALL be read as usual.

#### Scenario: Date in a wikilink
- **WHEN** the plugin reads and writes `- [ ] Read [[Plan 📅 2026-12-03]]`
- **THEN** the task has no date, its title is `Read [[Plan 📅 2026-12-03]]` and the written line is unchanged

#### Scenario: Field in a Markdown link
- **WHEN** the plugin reads `- [ ] Read [the [important::yes] page](https://example.com "due 📅 2026-12-03")`
- **THEN** the task is not important, has no date and keeps the whole link in its title

#### Scenario: Date beside a link with a date
- **WHEN** the plugin reads and writes `- [ ] Read [[Plan 📅 2026-12-03]] 📅 2026-12-10`
- **THEN** the task's date is 2026-12-10 and the written line is unchanged

#### Scenario: Time in the link of a blocker
- **WHEN** the plugin reads `- [ ] Book ⛔[[Call ⏰ 09:30]]`
- **THEN** the task has no time and the blocker `[[Call ⏰ 09:30]]`

#### Scenario: Unclosed wikilink
- **WHEN** the plugin reads `- [ ] x [[a ⏰ 09:30`
- **THEN** the time is 09:30 and the title is `x [[a`

### Requirement: Template placeholders

The plugin SHALL read nothing from the text inside a template placeholder `{{…}}`, which ends at the first
`}}` on the same line. A placeholder that stands alone where the value of an attribute is expected, after
its emoji or in its field, SHALL be read as the value of that attribute: the plugin SHALL take it out of
the title, treat the attribute as not set, and write the placeholder back unchanged in the attribute's
place. A value the user sets SHALL replace it, and removing the value SHALL NOT bring it back. Beside
goals, blockers, people waited for and links, the placeholder SHALL stay when others are added.

A placeholder that is only a part of a value (`⏰ {{hour}}:30`), a tag (`#{{tag}}`) or anywhere else SHALL
stay where it is in the text. The plugin SHALL NOT fill in placeholders.

#### Scenario: Placeholder as a time
- **WHEN** the plugin reads and writes `- [ ] Call ⏰ {{time+5m}}`
- **THEN** the title is `Call`, the placeholder of the time is `{{time+5m}}` and the written line is unchanged

#### Scenario: Placeholder as a field value
- **GIVEN** the field names are the English defaults
- **WHEN** the plugin reads and writes `- [ ] Call [estimate:: {{datesomething*3}}]`
- **THEN** the placeholder of the estimate is `{{datesomething*3}}` and the written line is `- [ ] Call [estimate::{{datesomething*3}}]`

#### Scenario: Nothing read from inside a placeholder
- **WHEN** the plugin reads `- [ ] Call {{ ⏰ 09:00 #home  [important::yes] }} b`
- **THEN** the title is `Call {{ ⏰ 09:00 #home  [important::yes] }} b` and the task has no time, no tags and is not important

#### Scenario: Placeholder replaced by a value
- **GIVEN** a list contains `- [ ] A 📅 {{day}} ⏰ {{time}}`
- **WHEN** the user sets the date 2099-12-01
- **THEN** the line is `- [ ] A 📅 2099-12-01 ⏰ {{time}}`
- **WHEN** the user removes the date
- **THEN** the line is `- [ ] A ⏰ {{time}}`

### Requirement: Deadline attribute

A task MAY have a deadline in addition to, or without, its date. The plugin SHALL read it from
`🗓️ YYYY-MM-DD`, with or without the variation selector (U+FE0F) after `🗓` and with or without a
space before the date, and SHALL write it as `🗓️` with a space (see "Space after date emojis"), or as the field `[due::YYYY-MM-DD]` (see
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

#### Scenario: Completed task keeps its deadline
- **WHEN** the plugin reads and writes `- [x] a 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09`
- **THEN** the written line is identical
