# goals Specification

## Purpose

Defines goals: notes in the goal folder with a period, a state, a target and a unit; how tasks, subtasks and lists link to them; and how the links are shown and edited in task rows, the detail drawer and the "New task" dialog, and in the "Goals" section.

## Requirements

### Requirement: Goal notes

Every Markdown file in the goal folder (setting "Goal folder", default `Projects/Goals`, or `项目/目标`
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
- **GIVEN** the goal folder `Projects/Goals` does not exist
- **WHEN** the user creates the goal `Ship v2`
- **THEN** `Projects/Goals/Ship v2.md` exists and `Ship v2` is an active goal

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
- **GIVEN** the goal note `Projects/Goals/Ship v2.md` and the task `- [ ] Write release notes [goal::[[Ship v2]]]`
- **THEN** the task is linked to the goal `Ship v2`

#### Scenario: Link by path with an alias
- **GIVEN** the goal note `Projects/Goals/2027/Read 12 books.md` and the task `- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]`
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
- **GIVEN** the task `- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]`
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

### Requirement: Goals section

The section "Goals" SHALL show the active goals as cards, ordered by the end of their period
(earliest first, goals without an end last, then by name), followed by "Past goals" (see "Past
goals"). Its header SHALL offer "New goal". With no goal at all it SHALL show "No goals yet" and a
"New goal" button. The search SHALL narrow the cards to goals whose name contains the text.
It SHALL have a text of its own: a search entered on the task boards SHALL NOT narrow the goals, and a
search entered in "Goals" SHALL NOT filter the task boards.

#### Scenario: Order of the cards
- **GIVEN** the active goals `Read 12 books` (`period: 2027`), `Ship v2` (`period: 2027-Q1`) and `Learn piano` (no period)
- **WHEN** the user opens "Goals"
- **THEN** the cards are shown in the order `Ship v2`, `Read 12 books`, `Learn piano`

#### Scenario: No goals
- **GIVEN** the goal folder holds no note
- **WHEN** the user opens "Goals"
- **THEN** "No goals yet" and a "New goal" button are shown

#### Scenario: Search
- **GIVEN** the active goals `Ship v2` and `Read 12 books`
- **WHEN** the user searches for `ship` in "Goals"
- **THEN** only the card `Ship v2` is shown

#### Scenario: Search of its own
- **GIVEN** "All" is shown with the search `invoice`, and the goal `Ship v2` is active
- **WHEN** the user opens "Goals"
- **THEN** the search box is empty and the card `Ship v2` is shown
- **WHEN** the user searches for `ship` and opens "All" again
- **THEN** the search box holds `invoice` and "All" is filtered by it

### Requirement: Goal card

A goal's card SHALL show: its name, which opens the goal note when clicked; its period and the time
left (see "Time left"); a progress bar with its figures (see "Goal progress" and "Goal target"); a
neglected mark where it applies (see "Neglected goals"); its next tasks (see "Next tasks of a goal");
a `+` button that opens "New task" with the goal preset; and a `⋯` button for the goal menu. The
period SHALL be shown as the year (`2027`), the quarter (`Q1 2027`), the month (`Mar 2027`), the
range (`2027-01-15 – 2027-04-10`), "Until 2027-04-10" or "From 2027-01-15".

#### Scenario: Card of a goal
- **GIVEN** the interface is English, today is 2026-12-19 and the goal `Ship v2` has `period: 2027-Q1`, 2 completed and 1 open linked task
- **THEN** its card shows `Ship v2`, "Q1 2027", "Starts in 13 days", a bar at 67%, "2 of 3 tasks" and the open task

#### Scenario: Open the note
- **WHEN** the user clicks the name `Ship v2` on its card
- **THEN** the note `Ship v2` is opened in Obsidian

#### Scenario: New task for a goal
- **WHEN** the user clicks `+` on the card of `Ship v2`
- **THEN** "New task" opens with the goal `Ship v2` chosen

#### Scenario: Period labels
- **GIVEN** the interface is English
- **THEN** a goal with `period: 2027-03` shows "Mar 2027", one with `start: 2027-01-15` and `end: 2027-04-10` shows "2027-01-15 – 2027-04-10", and one with only `end: 2027-04-10` shows "Until 2027-04-10"

#### Scenario: Goal without a period
- **GIVEN** the goal `Learn piano` has no period
- **THEN** its card shows neither a period nor a time left

### Requirement: Work items of a goal

The work items of a goal SHALL be the tasks that name the goal and the subtasks that name it
themselves, from all lists. A subtask without its own link to the goal SHALL NOT be a work item, even
if its parent is one. A task and its subtask that both name the goal SHALL be two work items. A
failed work item (`- [-]`) SHALL NOT be counted.

#### Scenario: Tasks from several lists
- **GIVEN** `- [ ] a [goal::[[Ship v2]]]` in the list `Work` and `- [x] b [goal::[[Ship v2]]] ✅ 2026-12-18` in the list `Plugin`
- **THEN** the goal `Ship v2` has 2 work items, 1 of them completed

#### Scenario: Subtask with its own link
- **GIVEN** the task `- [ ] Release` with the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]`
- **THEN** `Write changelog` is a work item of `Ship v2` and `Release` is not

#### Scenario: Subtasks of a linked task
- **GIVEN** the task `- [ ] Release [goal::[[Ship v2]]]` with the subtasks `  - [ ] Tag` and `  - [ ] Publish`
- **THEN** `Ship v2` has 1 work item

#### Scenario: Task and subtask both linked
- **GIVEN** the task `- [ ] Release [goal::[[Ship v2]]]` with the subtask `  - [ ] Write changelog [goal::[[Ship v2]]]`
- **THEN** `Ship v2` has 2 work items

#### Scenario: Failed task
- **GIVEN** the tasks `- [-] a [goal::[[Ship v2]]] ❌ 2026-12-18` and `- [ ] b [goal::[[Ship v2]]]`
- **THEN** `Ship v2` has 1 work item, which is open

#### Scenario: Task with two goals
- **GIVEN** the task `- [x] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]] ✅ 2026-12-18`
- **THEN** it is a completed work item of both `Ship v2` and `Learn Rust`

### Requirement: Goal progress

For a goal without a target the bar SHALL show completed work items / (completed + open work items),
with the text "N of M tasks". Open repeating work items SHALL NOT be counted in M; each SHALL be
listed on the card with its rule (`↻ Long run (Weekly)`). A goal without counted work items SHALL
show an empty bar and "No tasks yet".

#### Scenario: Done and open
- **GIVEN** the goal `Ship v2` has 14 completed and 8 open work items, none repeating
- **THEN** its bar is at 64% and reads "14 of 22 tasks"

#### Scenario: Repeating task
- **GIVEN** the interface is English and the goal `Half marathon` has the work items `- [x] Long run 📅 2026-12-12 🔁 every week [goal::[[Half marathon]]] ✅ 2026-12-12`, `- [ ] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]]` and `- [ ] Register [goal::[[Half marathon]]]`
- **THEN** its bar is at 50% and reads "1 of 2 tasks", and the card lists "↻ Long run (Weekly)"

#### Scenario: All done
- **GIVEN** the goal `Ship v2` has 3 completed work items and no open one
- **THEN** its bar is at 100% and reads "3 of 3 tasks"

#### Scenario: No work items
- **GIVEN** no task names the goal `Learn piano`
- **THEN** its bar is empty and reads "No tasks yet"

### Requirement: Goal target

For a goal with a target the bar SHALL show completed work items / target, at most 100%, with the
text "N / T unit" (without the unit if none is set). Each completed occurrence of a repeating task
SHALL count as one. Open work items SHALL NOT change the bar.

#### Scenario: Books read
- **GIVEN** the goal `Read 12 books` has `target: 12` and `unit: books`, 5 completed and 2 open work items
- **THEN** its bar is at 42% and reads "5 / 12 books"

#### Scenario: Without a unit
- **GIVEN** a goal with `target: 4` and 1 completed work item
- **THEN** its bar is at 25% and reads "1 / 4"

#### Scenario: Above the target
- **GIVEN** a goal with `target: 12`, `unit: books` and 13 completed work items
- **THEN** its bar is at 100% and reads "13 / 12 books"

#### Scenario: Repeating task counts every time
- **GIVEN** the goal `Run 20 times` has `target: 20` and `unit: runs`, and the repeating task `Run` linked to it was completed 3 times
- **THEN** its bar is at 15% and reads "3 / 20 runs"

### Requirement: Time left

The card SHALL show the time to the end of the goal's period: "Ends today" on the last day; before
it "N days left" up to 13 days ("1 day left"), "N weeks left" (whole weeks) up to 62 days and "N
months left" (days divided by 30, rounded down) beyond; after it "Ended N days ago", "Ended N weeks
ago" or "Ended N months ago" by the same steps, highlighted. Before the period starts it SHALL show
"Starts in N days", "Starts in N weeks" or "Starts in N months" instead. A goal without an end SHALL
show no time left.

#### Scenario: Weeks left
- **GIVEN** the interface is English, today is 2027-02-17 and a goal has `period: 2027-Q1`
- **THEN** its card shows "6 weeks left"

#### Scenario: Days left
- **GIVEN** the interface is English, today is 2027-03-28 and a goal has `period: 2027-Q1`
- **THEN** its card shows "3 days left"

#### Scenario: Months left
- **GIVEN** the interface is English, today is 2027-01-20 and a goal has `period: 2027`
- **THEN** its card shows "11 months left"

#### Scenario: Last day
- **GIVEN** the interface is English, today is 2027-03-31 and a goal has `period: 2027-Q1`
- **THEN** its card shows "Ends today"

#### Scenario: Ended
- **GIVEN** the interface is English, today is 2027-04-03 and an active goal has `period: 2027-Q1`
- **THEN** its card shows "Ended 3 days ago", highlighted

#### Scenario: Not started
- **GIVEN** the interface is English, today is 2026-12-19 and a goal has `period: 2027-Q1`
- **THEN** its card shows "Starts in 13 days"

### Requirement: Next tasks of a goal

The card SHALL list the goal's open work items that are not repeating as task rows, ordered by date
(earliest first, undated last), at first up to 3, with "Show N more" to show the rest and "Show
fewer" to return. A row SHALL behave like on the boards: its circle completes it, a click opens the
drawer (for a subtask, the drawer of its parent task), and it shows its date and its list. A right-click or
long-press on a row, and its `⋯` button on hover or focus, SHALL open the task's menu, not the goal's.
On devices with a fine pointer a row SHALL be draggable, onto another goal's card and into the sidebar.

#### Scenario: Next three
- **GIVEN** the goal `Ship v2` has the open work items `a 📅 2026-12-22`, `b 📅 2026-12-20`, `c` (undated), `d 📅 2026-12-21` and `e 📅 2027-01-05`
- **THEN** its card lists `b`, `d` and `a`, and "Show 2 more"

#### Scenario: Show more
- **WHEN** the user clicks "Show 2 more"
- **THEN** the card lists `b`, `d`, `a`, `e` and `c`, and "Show fewer"

#### Scenario: Complete from the card
- **GIVEN** the card of `Ship v2` reads "1 of 3 tasks" and lists the open task `b`
- **WHEN** the user clicks the circle of `b`
- **THEN** `b` is completed and the card reads "2 of 3 tasks"

#### Scenario: Menu of a task row
- **GIVEN** the card of `Ship v2` lists the open task `b`
- **WHEN** the user right-clicks `b` or clicks its `⋯` button
- **THEN** the task menu of `b` opens
- **WHEN** the user right-clicks the card outside its task rows
- **THEN** the goal menu opens

#### Scenario: Long-press on a task row
- **GIVEN** a touch device and the card of `Ship v2` listing the open task `b`
- **WHEN** the user long-presses `b`
- **THEN** only the task menu of `b` opens

#### Scenario: Subtask as a work item
- **GIVEN** the subtask `Write changelog` of the task `Release` is a work item of `Ship v2`
- **WHEN** the user clicks its row on the card
- **THEN** the drawer opens the task `Release`

### Requirement: Dropping tasks on a goal card

A task or batch selection dropped on the card of a goal that is not past SHALL be linked to that goal, with the notice
"Linked 1 task to "<goal>"" and as one undo step; the goals it was linked to stay, and a subtask stays where it is. The
card SHALL be highlighted while a task is dragged over it. A task that is linked to the goal already SHALL stay unchanged.
Past goals SHALL refuse a dragged task.

#### Scenario: Drop on another goal
- **GIVEN** the goals `Ship` and `Learn`, and the task `a` and the subtask `s` linked to `Ship`
- **WHEN** the user drags the rows of `a` and `s` from the card of `Ship` onto the card of `Learn`
- **THEN** both are linked to `Ship` and `Learn`, `s` is still a subtask, and the notice reads "Linked 1 task to "Learn""

#### Scenario: Past goal
- **GIVEN** the reached goal `Old`, shown under "Past"
- **WHEN** the user drags a task over its card
- **THEN** nothing is marked

### Requirement: Neglected goals

An active goal whose period has started (or that has no start) SHALL be marked as neglected when it
has no open work item, with the text "No open task", or when its last completed work item is more
than N days old, with the text "Nothing completed for D days" (or weeks or months, by the steps of
"Time left"). N is the setting "Mark goals as neglected after N days" (see settings "Neglected goals
setting"); 0 SHALL turn both marks off. For a goal without a completed work item the days SHALL be
counted from the start of its period, or from the creation of its note if it has no start.

#### Scenario: Nothing completed
- **GIVEN** the interface is English, N is 14, today is 2027-02-22, and the last completed work item of the active goal `Half marathon` was completed on 2027-02-01
- **THEN** its card is marked "Nothing completed for 3 weeks"

#### Scenario: Recent completion
- **GIVEN** N is 14, today is 2027-02-22, and a work item of `Ship v2` was completed on 2027-02-10, and it has open work items
- **THEN** `Ship v2` is not marked

#### Scenario: No open task
- **GIVEN** N is 14 and the active goal `Ship v2` has 3 completed work items and no open one
- **THEN** its card is marked "No open task"

#### Scenario: Never worked on
- **GIVEN** N is 14, today is 2027-02-01, and the goal `Learn Rust` with `period: 2027-Q1` has 2 open work items and no completed one
- **THEN** its card is marked "Nothing completed for 4 weeks"

#### Scenario: Not started yet
- **GIVEN** today is 2026-12-19 and the goal `Ship v2` with `period: 2027-Q1` has no work item
- **THEN** its card is not marked

#### Scenario: Turned off
- **GIVEN** N is 0 and an active goal has no open work item
- **THEN** its card is not marked

### Requirement: End of a goal's period

The plugin SHALL NOT change a goal when its period ends. The card of an active goal whose period has
ended SHALL offer the buttons "Reached", "Dropped" and "Extend". "Reached" and "Dropped" SHALL set
the goal's state. "Extend" SHALL move a goal with a period property to the next year, quarter or
month after today's, and SHALL ask for a new end date for a goal with an end date.

#### Scenario: Ended goal stays active
- **GIVEN** today is 2027-04-03 and the active goal `Ship v2` has `period: 2027-Q1`
- **THEN** the note is unchanged and the card shows "Reached", "Dropped" and "Extend"

#### Scenario: Mark reached
- **GIVEN** the state property is `state` and the word for reached is `reached`
- **WHEN** the user clicks "Reached" on the card of `Ship v2`
- **THEN** the note's frontmatter has `state: reached` and the goal moves to "Past goals"

#### Scenario: Extend a quarter
- **GIVEN** today is 2027-04-03 and `Ship v2` has `period: 2027-Q1`
- **WHEN** the user clicks "Extend"
- **THEN** the note's frontmatter has `period: 2027-Q2` and the card shows "Q2 2027"

#### Scenario: Extend long after the end
- **GIVEN** today is 2027-08-10 and a goal has `period: 2027-03`
- **WHEN** the user clicks "Extend"
- **THEN** the note's frontmatter has `period: 2027-08`

#### Scenario: Extend an end date
- **GIVEN** today is 2027-04-12 and a goal has `end: 2027-04-10`
- **WHEN** the user clicks "Extend" and enters 2027-05-15
- **THEN** the note's frontmatter has `end: 2027-05-15`

### Requirement: Past goals

Below the active goals the section SHALL show "Past goals (n)", collapsed at first, with the reached
and dropped goals ordered by the end of their period, latest first. A past goal SHALL show its name,
its state, its period and its final figures, without next tasks and without a neglected mark. With
no past goal the group SHALL be hidden.

#### Scenario: Past goals group
- **GIVEN** the interface is English, the reached goal `Ship v1` (`period: 2026-Q3`, 9 of 9 tasks) and the dropped goal `Learn piano` (`period: 2026`, 2 of 10 tasks)
- **WHEN** the user opens "Past goals (2)"
- **THEN** it lists `Learn piano` with "Dropped", "2026" and "2 of 10 tasks", then `Ship v1` with "Reached", "Q3 2026" and "9 of 9 tasks"

#### Scenario: Collapsed at first
- **WHEN** the user opens "Goals"
- **THEN** "Past goals (2)" is shown collapsed

#### Scenario: No past goals
- **GIVEN** every goal is active
- **THEN** "Past goals" is not shown

### Requirement: New goal dialog

"New goal" SHALL open a dialog with: the name; the period as one of "None", "Year", "Quarter",
"Month" and "Custom range", with the current quarter chosen at first, a selector for the year, quarter
or month, and for "Custom range" a start and an end date, each optional; an optional target (a number
above zero) and its unit. "Create" SHALL create the goal note (see "Goal names") with the chosen
properties in its frontmatter and show its card. "Year", "Quarter" and "Month" SHALL write the period
property; "Custom range" SHALL write the start and end properties. "Edit goal" in the goal menu SHALL
open the same dialog for an existing goal, with its name; "Save" SHALL write the changed properties
and, when the name was changed, rename the goal (see "Renaming a goal"). A name that is not allowed
SHALL keep the dialog open and change nothing.

#### Scenario: Quarterly goal
- **GIVEN** today is 2026-12-19 and the property names are the English defaults
- **WHEN** the user opens "New goal", types `Ship v2`, chooses the quarter Q1 2027 and clicks "Create"
- **THEN** `Ship v2.md` is created in the goal folder with the frontmatter `period: 2027-Q1`

#### Scenario: Current quarter preset
- **GIVEN** today is 2026-12-19
- **WHEN** the user opens "New goal"
- **THEN** "Quarter" is chosen with Q4 2026

#### Scenario: Custom range with a target
- **WHEN** the user creates the goal `Read 12 books` with "Custom range" from 2027-01-15 to 2027-10-31, the target 12 and the unit `books`
- **THEN** the note's frontmatter has `start: 2027-01-15`, `end: 2027-10-31`, `target: 12` and `unit: books`, and no period property

#### Scenario: No period
- **WHEN** the user creates the goal `Learn piano` with the period "None" and no target
- **THEN** `Learn piano.md` is created without frontmatter

#### Scenario: Invalid target
- **WHEN** the user enters the target `0` and clicks "Create"
- **THEN** a notice says the target must be a number above zero and the dialog stays open

#### Scenario: Edit a goal
- **GIVEN** the goal `Ship v2` has `period: 2027-Q1`
- **WHEN** the user chooses "Edit goal", changes the period to "Custom range" ending 2027-04-10 and clicks "Save"
- **THEN** the note's frontmatter has `end: 2027-04-10` and no period property

#### Scenario: Rename in Edit goal
- **GIVEN** the goal `Ship v2` with `period: 2027-Q1` and the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user chooses "Edit goal", changes the name to `Ship 2.0` and the quarter to Q2 and clicks "Save"
- **THEN** the note is `Ship 2.0.md` with `period: 2027-Q2`, and the line reads `- [ ] a [goal::[[Ship 2.0]]]`

#### Scenario: Name not allowed in Edit goal
- **GIVEN** the goals `Ship v2` and `Learn piano`
- **WHEN** the user changes the name of `Ship v2` in "Edit goal" to `Learn piano` or `Ship #2`, or empties it, and clicks "Save"
- **THEN** a notice says why the name is not allowed, the dialog stays open and the note is unchanged

### Requirement: Goal menu

Right-clicking a goal's card, clicking its `⋯` button or long-pressing it on a touch device SHALL
open a menu with: "Open note"; "New task"; "Edit goal"; "Rename goal"; for an active goal "Mark
reached" and "Mark dropped", for a past goal "Reactivate"; and "Delete goal".

#### Scenario: Menu of an active goal
- **WHEN** the user right-clicks the card of the active goal `Ship v2`
- **THEN** the menu offers "Open note", "New task", "Edit goal", "Rename goal", "Mark reached", "Mark dropped" and "Delete goal"

#### Scenario: Reactivate
- **GIVEN** the state property is `state`, the word for active is `active` and the goal `Learn piano` has `state: dropped`
- **WHEN** the user chooses "Reactivate" in its menu
- **THEN** the note's frontmatter has `state: active` and the goal is shown with the active goals

### Requirement: Writing goal properties

When the user changes a goal's period, state, target or unit in the plugin, the plugin SHALL write
the property into the goal note's frontmatter under its configured name, and state words as
configured. Only the lines of the changed properties SHALL change: an existing property line gets the
new value, a missing one is appended before the closing `---`, a property that no longer applies is
removed, and a missing frontmatter block is created. A property found under a built-in name other
than the configured one SHALL be replaced by a line with the configured name. Every other line of the
note SHALL stay byte for byte.

#### Scenario: Other lines are kept
- **GIVEN** `Ship v2.md` has the frontmatter lines `owner: Ana  # lead`, `period: 2027-Q1` and `tags: [goal]` and the body `Why: ...`
- **WHEN** the user marks the goal reached
- **THEN** the frontmatter has the lines `owner: Ana  # lead`, `period: 2027-Q1`, `tags: [goal]` and `state: reached`, and the body is unchanged

#### Scenario: Note without frontmatter
- **GIVEN** `Learn piano.md` holds only the text `Practice daily.`
- **WHEN** the user marks the goal dropped
- **THEN** the note starts with a frontmatter block holding `state: dropped`, followed by `Practice daily.`

#### Scenario: Configured names and words
- **GIVEN** the state property is named `状态` and the word for reached is `已达成`
- **WHEN** the user marks a goal reached
- **THEN** the note's frontmatter has `状态: 已达成`

#### Scenario: Built-in name is replaced
- **GIVEN** the state property is named `state` and a goal note has `状态: 进行中`
- **WHEN** the user marks the goal reached
- **THEN** the note's frontmatter has `state: reached` and no `状态` line

### Requirement: Renaming a goal

"Rename goal" SHALL ask for the new name, with the rules of "Goal names", and rename the goal note,
keeping its folder, as does a changed name in "Edit goal" (see "New goal dialog"). Afterwards every task and subtask that named the goal SHALL name it under the new
name, whether or not Obsidian updates internal links automatically. Renaming SHALL NOT be an undo
step.

#### Scenario: Rename
- **GIVEN** the tasks `- [ ] a [goal::[[Ship v2]]]` in `Work` and `- [ ] b [goal::[[Ship v2]]]` in `Plugin`
- **WHEN** the user renames the goal `Ship v2` to `Ship 2.0`
- **THEN** the note is `Ship 2.0.md`, and the lines read `- [ ] a [goal::[[Ship 2.0]]]` and `- [ ] b [goal::[[Ship 2.0]]]`

#### Scenario: Link updates turned off
- **GIVEN** Obsidian's "Automatically update internal links" is off and the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user renames the goal `Ship v2` to `Ship 2.0` in the plugin
- **THEN** the line reads `- [ ] a [goal::[[Ship 2.0]]]`

#### Scenario: Invalid new name
- **WHEN** the user renames the goal `Ship v2` to `Ship #2`
- **THEN** a notice names the characters that are not allowed and the goal keeps its name

### Requirement: Deleting a goal

"Delete goal" SHALL ask for confirmation, naming the number of linked tasks, and then delete the goal
note the way Obsidian deletes files (the user's trash setting). The links in task lines SHALL be kept
and become unknown goals.

#### Scenario: Delete a goal
- **GIVEN** the goal `Old goal` with the linked task `- [ ] a [goal::[[Old goal]]]`
- **WHEN** the user chooses "Delete goal" and confirms
- **THEN** the note is moved to the trash, the card is gone, and the line `- [ ] a [goal::[[Old goal]]]` is unchanged

#### Scenario: Cancel
- **WHEN** the user chooses "Delete goal" and cancels the confirmation
- **THEN** the goal is kept

### Requirement: Goals section on phones

At widths up to 760 pixels the goal cards SHALL be shown in one column at full width, every action of
a card SHALL be reachable without hover (the `+` and `⋯` buttons are always shown), and the "New
goal" dialog SHALL fit the screen. The goal inputs of the drawer and of "New task" SHALL work the
same as on the desktop.

#### Scenario: Cards on a phone
- **GIVEN** the view is 400 pixels wide and two goals are active
- **WHEN** the user opens "Goals" from the sidebar drawer
- **THEN** the drawer closes and the two cards are shown one below the other, each with its `+` and `⋯` buttons

#### Scenario: Goal menu by long press
- **GIVEN** a touch device
- **WHEN** the user long-presses a goal card
- **THEN** the goal menu opens

### Requirement: Open a goal's tasks

Clicking the figures of a goal card ("14 of 22 tasks", "5 / 12 books") SHALL show "All" filtered to
that goal alone, replacing the active tag, list and goal filters.

#### Scenario: From the card to the tasks
- **GIVEN** "Goals" is shown and the tag filter `#x` is active
- **WHEN** the user clicks "14 of 22 tasks" on the card of `Ship v2`
- **THEN** "All" is shown with the only filter `◎ Ship v2`

### Requirement: Tasks of linked lists

Every top-level task of a list linked to a goal (see task-lists "Goals of a list") SHALL be a work
item of that goal, in addition to the goals the task names itself. A task that also names the goal
itself SHALL count once. Subtasks SHALL NOT be work items through their list. The goal filter SHALL
include the tasks of linked lists. Task rows SHALL show chips only for the goals named in their own
line.

#### Scenario: Tasks of the list count
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [x] Design ✅ 2026-12-10`, `- [ ] Build` and `- [ ] Launch`
- **THEN** the goal `Ship v2` reads "1 of 3 tasks"

#### Scenario: List goal and own goal
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Port the parser [goal::[[Learn Rust]]]`
- **THEN** the task is a work item of both `Ship v2` and `Learn Rust`, and its row shows only the chip `◎ Learn Rust`

#### Scenario: Named twice
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build [goal::[[Ship v2]]]`
- **THEN** `Build` counts once for `Ship v2`

#### Scenario: Subtasks do not inherit
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build` with the subtasks `  - [ ] Header` and `  - [ ] Footer [goal::[[Ship v2]]]`
- **THEN** `Ship v2` has the work items `Build` and `Footer`

#### Scenario: New task in the list
- **GIVEN** the list `Website` is linked to `Ship v2`, which reads "1 of 3 tasks"
- **WHEN** the user adds the task `Write copy` to `Website`
- **THEN** `Ship v2` reads "1 of 4 tasks" and the new line holds no goal field

#### Scenario: Goal filter
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build 📅 2026-12-21`
- **WHEN** the goal filter `Ship v2` is active in "My week"
- **THEN** `Build` is shown

### Requirement: Linked lists on the goal card

A goal's card SHALL name the lists linked to it, each with the list's icon and name; clicking one
SHALL open that list's section. A goal without linked lists SHALL show no such line.

#### Scenario: Linked list on the card
- **GIVEN** the lists `Website` and `Plugin` are linked to `Ship v2`
- **THEN** the card of `Ship v2` names `Website` and `Plugin` with their icons

#### Scenario: Open the list
- **WHEN** the user clicks `Website` on the card of `Ship v2`
- **THEN** the section of the list `Website` is shown
