# goals Specification

## Purpose

Defines goals: notes in the goal folder with a period, a state, a target and a unit; how tasks, subtasks and lists link to them; and how the links are shown and edited in task rows, the detail drawer and the "New task" dialog, and in the "Goals" section.

## Requirements

### Requirement: Goal notes

Every Markdown file in the goal folder (setting "Goal folder", default `Shixu/Goals`, or `时序/目标`
with a Chinese interface) and its subfolders SHALL be a goal, named like the file without its
extension. A goal note needs no frontmatter. The plugin SHALL NOT change a goal note unless the user
changes the goal in the plugin.

#### Scenario: Goal note
- **GIVEN** the goal folder contains `Ship v2.md`
- **THEN** `Ship v2` is a goal

#### Scenario: Nested goal note
- **GIVEN** the goal folder contains `2027/Read 12 books.md`
- **THEN** `Read 12 books` is a goal

#### Scenario: Note without frontmatter
- **GIVEN** the goal folder contains `Learn piano.md` with only body text
- **THEN** `Learn piano` is an active goal without a period

#### Scenario: Notes elsewhere are not goals
- **GIVEN** the vault contains `Projects/Ship v2.md` outside the goal folder
- **THEN** `Ship v2` is not a goal

### Requirement: Goal properties

The plugin SHALL read these frontmatter properties of a goal note, under their configured names (see
settings "Goal field and property name settings") and under the built-in English and Chinese names:
the period (`period` / `周期`), the start date (`start` / `开始`), the end date (`end` / `结束`), the
state (`state` / `状态`), the target (`target` / `目标值`, a number above zero) and the unit (`unit` /
`单位`, a text). A missing property and a value the plugin cannot read SHALL count as not set. Other
properties and the body of the note SHALL be ignored and kept.

#### Scenario: Properties of a goal
- **GIVEN** `Read 12 books.md` starts with the frontmatter `period: 2027`, `target: 12` and `unit: books`
- **THEN** the goal `Read 12 books` has the period 2027, the target 12 and the unit `books`

#### Scenario: Chinese property names
- **GIVEN** the property names are the English defaults and `读书.md` has the frontmatter `周期: 2027-Q1` and `目标值: 12`
- **THEN** the goal `读书` has the period 2027-Q1 and the target 12

#### Scenario: Unreadable target
- **GIVEN** a goal note with `target: many`
- **THEN** the goal has no target

#### Scenario: Other properties are kept
- **GIVEN** a goal note with the properties `period: 2027-Q1` and `owner: Ana`
- **THEN** the goal has the period 2027-Q1, and `owner` is ignored

### Requirement: Goal period

The period property SHALL name a year (`2027`), a quarter (`2027-Q1`) or a month (`2027-03`); the
plugin SHALL also read `2027Q1` and `2027-q1` as the quarter. The period runs from the first to the
last day of that year, quarter or month. The start and end properties SHALL be dates written
`2027-03-31`. If a start or end date is set, the period property SHALL be ignored and the goal runs
from the start date (or has no start) to the end date (or has no end). A goal with neither SHALL
have no period.

#### Scenario: Quarter
- **GIVEN** a goal note with `period: 2027-Q1`
- **THEN** the goal runs from 2027-01-01 to 2027-03-31

#### Scenario: Month
- **GIVEN** a goal note with `period: 2027-02`
- **THEN** the goal runs from 2027-02-01 to 2027-02-28

#### Scenario: Year written as a number
- **GIVEN** a goal note with `period: 2027`
- **THEN** the goal runs from 2027-01-01 to 2027-12-31

#### Scenario: Lenient quarter
- **GIVEN** a goal note with `period: 2027q2`
- **THEN** the goal runs from 2027-04-01 to 2027-06-30

#### Scenario: Custom range
- **GIVEN** a goal note with `start: 2027-01-15` and `end: 2027-04-10`
- **THEN** the goal runs from 2027-01-15 to 2027-04-10

#### Scenario: Dates win over the period
- **GIVEN** a goal note with `period: 2027-Q1` and `end: 2027-04-10`
- **THEN** the goal has no start and ends on 2027-04-10

#### Scenario: Unreadable period
- **GIVEN** a goal note with `period: spring`
- **THEN** the goal has no period

### Requirement: Goal state

A goal SHALL be active, reached or dropped. The state property SHALL hold one of three state words;
the plugin SHALL read the configured words and the built-in ones (`active` / `进行中`, `reached` /
`已达成`, `dropped` / `已放弃`), ignoring case. A goal without the state property, or with another
value, SHALL be active.

#### Scenario: Reached goal
- **GIVEN** a goal note with `state: reached`
- **THEN** the goal is reached

#### Scenario: Chinese state word
- **GIVEN** the state words are the English defaults and a goal note has `state: 已放弃`
- **THEN** the goal is dropped

#### Scenario: Configured state word
- **GIVEN** the word for "reached" is set to `done` and a goal note has `state: Done`
- **THEN** the goal is reached

#### Scenario: Unknown state word
- **GIVEN** a goal note with `state: paused`
- **THEN** the goal is active

### Requirement: Goal names

When the plugin creates a goal, it SHALL create an empty note named like the goal directly in the
goal folder, creating the folder if needed. The name SHALL be trimmed. An empty name, a name
containing one of `\ / : * ? " < > |` or `# ^ [ ]`, and the name of an existing goal (ignoring case)
SHALL be rejected with a notice, and no note SHALL be created.

#### Scenario: Create a goal
- **GIVEN** the goal folder `Shixu/Goals` does not exist
- **WHEN** the user creates the goal `Ship v2`
- **THEN** `Shixu/Goals/Ship v2.md` exists and `Ship v2` is an active goal

#### Scenario: Name with a link character
- **WHEN** the user creates the goal `Ship #2`
- **THEN** a notice names the characters that are not allowed and no note is created

#### Scenario: Existing goal
- **GIVEN** the goal `Ship v2` exists
- **WHEN** the user creates the goal `ship V2`
- **THEN** a notice says the goal exists and no note is created

### Requirement: Goal links of a task

A goal link in a task or subtask line (see task-file-format "Goal field") SHALL belong to the goal
whose note Obsidian resolves the link to. A link that resolves to no note in the goal folder SHALL be
an unknown goal: it SHALL be kept in the file and shown, but SHALL NOT be suggested anywhere. A goal
link in a subtask line SHALL belong to the subtask, not to its parent task.

#### Scenario: Link by name
- **GIVEN** the goal note `Shixu/Goals/Ship v2.md` and the task `- [ ] Write release notes [goal::[[Ship v2]]]`
- **THEN** the task is linked to the goal `Ship v2`

#### Scenario: Link by path with an alias
- **GIVEN** the goal note `Shixu/Goals/2027/Read 12 books.md` and the task `- [ ] Finish Dune [goal::[[Shixu/Goals/2027/Read 12 books|Books]]]`
- **THEN** the task is linked to the goal `Read 12 books`

#### Scenario: Several goals
- **GIVEN** the goals `Ship v2` and `Learn Rust` and the task `- [ ] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`
- **THEN** the task is linked to both goals

#### Scenario: Unknown goal
- **GIVEN** no note `Old goal` exists and the task `- [ ] a [goal::[[Old goal]]]`
- **THEN** the task has the unknown goal `Old goal`, and saving its list keeps `[goal::[[Old goal]]]`

#### Scenario: Link to a note outside the goal folder
- **GIVEN** the note `Projects/Ship v2.md` and no goal `Ship v2`
- **WHEN** the plugin reads `- [ ] a [goal::[[Ship v2]]]`
- **THEN** the task has the unknown goal `Ship v2`

#### Scenario: Goal on a subtask
- **GIVEN** the task `- [ ] Release` with the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]`
- **THEN** the subtask is linked to `Ship v2` and the task `Release` is linked to no goal

### Requirement: Goal chips on task rows

The row of a task or subtask SHALL show one chip per goal link after its tags and before the list
name, with a target icon and the goal's name (`◎ Ship v2`), in the order of the links in the line.
The chip of a reached or dropped goal SHALL be dimmed, with the state in its tooltip; the chip of an
unknown goal SHALL be dimmed with the tooltip "No goal note 'Name'". The goal field SHALL NOT be
shown in the title.

#### Scenario: Chip after the tags
- **GIVEN** the goal `Ship v2` and the task `- [ ] Write release notes #work [goal::[[Ship v2]]]`
- **THEN** its row shows the title `Write release notes`, the chip `#work` and then the chip `◎ Ship v2`

#### Scenario: Two goals
- **GIVEN** the task `- [ ] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]]`
- **THEN** its row shows `◎ Ship v2` followed by `◎ Learn Rust`

#### Scenario: Reached goal
- **GIVEN** the interface is English, the goal `Ship v1` is reached and a task is linked to it
- **THEN** the chip `◎ Ship v1` is dimmed and has the tooltip "Ship v1 (reached)"

#### Scenario: Unknown goal
- **GIVEN** the interface is English and the task `- [ ] a [goal::[[Old goal]]]` with no such note
- **THEN** the chip `◎ Old goal` is dimmed and has the tooltip "No goal note 'Old goal'"

#### Scenario: Chip on a subtask row
- **GIVEN** the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]` is expanded under its task
- **THEN** the subtask's row shows the chip `◎ Ship v2` and the task's row shows none

#### Scenario: Alias is not shown
- **GIVEN** the task `- [ ] Finish Dune [goal::[[Shixu/Goals/2027/Read 12 books|Books]]]`
- **THEN** its chip reads `◎ Read 12 books`

### Requirement: Goals in the drawer

The drawer SHALL show the task's goals under "Goals" as pills with the goal's name and a `×` to
remove the link, and an input to add a goal. Clicking the name on a pill SHALL open the goal note.
Picking a suggestion, or pressing Enter with the name of an active goal typed (ignoring case), SHALL
add a link to that goal and clear the input; a goal the task already has SHALL be ignored; any other
text SHALL be cleared when the input is left. Adding and removing SHALL be saved at once.

#### Scenario: Add a goal
- **GIVEN** the goal `Ship v2` and the task `- [ ] Write release notes 📅 2026-12-20` open in the drawer
- **WHEN** the user types `ship v2` in the goal input and presses Enter
- **THEN** the pill `Ship v2` is shown and the line is `- [ ] Write release notes 📅 2026-12-20 [goal::[[Ship v2]]]`

#### Scenario: Remove a goal
- **GIVEN** the task `- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]` is open in the drawer
- **WHEN** the user clicks `×` on the pill `Ship v2`
- **THEN** the line is `- [ ] a [goal::[[Learn Rust]]]`

#### Scenario: Open the goal note
- **WHEN** the user clicks the name on the pill `Ship v2`
- **THEN** the note `Ship v2` is opened in Obsidian

#### Scenario: Goal already linked
- **GIVEN** the task is linked to `Ship v2`
- **WHEN** the user types `Ship v2` in the goal input and presses Enter
- **THEN** the task still has one link to `Ship v2`

#### Scenario: Unknown text
- **GIVEN** no goal `Fly` exists
- **WHEN** the user types `Fly` in the goal input and leaves it
- **THEN** the input is cleared and no goal is added or created

#### Scenario: Remove an unknown goal
- **GIVEN** the task `- [ ] a [goal::[[Old goal]]]` with no such note is open in the drawer
- **WHEN** the user clicks `×` on the dimmed pill `Old goal`
- **THEN** the line is `- [ ] a`

### Requirement: Goal suggestions

While a goal input has focus, the active goals SHALL be suggested (all of them until the user types,
then those whose name contains the text, prefix matches first, at most 20, without the goals already
chosen), followed by "New goal" with a plus icon. Reached and dropped goals SHALL NOT be suggested.
Picking "New goal" SHALL create a goal named like the typed text at once (see "Goal names") and
choose it; without typed text it SHALL ask for the name first. While the suggestions are open, Enter
and Escape SHALL act on them only.

#### Scenario: Suggest by prefix
- **GIVEN** the active goals `Ship v2`, `Membership drive` and `Learn Rust`
- **WHEN** the user types `ship` in a goal input
- **THEN** `Ship v2` is suggested before `Membership drive`, followed by "New goal"

#### Scenario: Past goals are not suggested
- **GIVEN** the reached goal `Ship v1` and the active goal `Ship v2`
- **WHEN** the user focuses a goal input
- **THEN** `Ship v2` and "New goal" are suggested, but not `Ship v1`

#### Scenario: Chosen goals are not suggested
- **GIVEN** the active goals `Ship v2` and `Learn Rust`, and a task linked to `Ship v2` is open in the drawer
- **WHEN** the user focuses the goal input
- **THEN** `Learn Rust` and "New goal" are suggested

#### Scenario: New goal from typed text
- **WHEN** the user types `Run a half marathon` in the drawer's goal input and picks "New goal"
- **THEN** the note `Run a half marathon.md` is created in the goal folder and the task is linked to it

#### Scenario: New goal without text
- **WHEN** the user picks "New goal" with an empty goal input
- **THEN** the plugin asks for the goal's name before creating it

#### Scenario: Escape closes the suggestions only
- **GIVEN** the goal suggestions are open in the drawer
- **WHEN** the user presses Escape
- **THEN** the suggestions close and the drawer stays open

### Requirement: Goals in the new task dialog

"New task" SHALL offer the same "Goals" pills and input as the drawer. The chosen goals SHALL be
linked to the task when it is created. "New goal" SHALL create the goal note at once, also if the
dialog is cancelled afterwards.

#### Scenario: Task with a goal
- **GIVEN** the goal `Ship v2`
- **WHEN** the user opens "New task", types `Write release notes`, picks `Ship v2` in the goal input and creates the task
- **THEN** the line `- [ ] Write release notes [goal::[[Ship v2]]]` is added to the chosen list

#### Scenario: New goal in the dialog
- **WHEN** the user types `Learn Rust` in the dialog's goal input, picks "New goal" and then cancels the dialog
- **THEN** the goal `Learn Rust` exists and no task was created

### Requirement: Goal notes change outside the plugin

The plugin SHALL re-read the goals when a file in the goal folder is created, changed, renamed, moved
or deleted, and update the open view. After a goal note is renamed in Obsidian and Obsidian has
updated the links, the tasks SHALL be linked to the goal under its new name. After a goal note is
deleted or moved out of the goal folder, its links SHALL become unknown goals.

#### Scenario: Rename in the file explorer
- **GIVEN** Obsidian updates internal links automatically, and the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user renames `Ship v2.md` to `Ship 2.0.md` in the file explorer
- **THEN** the line reads `- [ ] a [goal::[[Ship 2.0]]]` and the row shows the chip `◎ Ship 2.0`

#### Scenario: Edit the state in the editor
- **GIVEN** the goal `Ship v2` is active and a task linked to it is shown
- **WHEN** the user adds `state: reached` to the note's frontmatter in the editor
- **THEN** the task's chip `◎ Ship v2` becomes dimmed

#### Scenario: Goal note deleted
- **GIVEN** the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user deletes `Ship v2.md`
- **THEN** the line is unchanged and the chip `◎ Ship v2` is shown as an unknown goal
