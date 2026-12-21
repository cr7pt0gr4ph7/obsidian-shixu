## ADDED Requirements

### Requirement: Goals section

The section "Goals" SHALL show the active goals as cards, ordered by the end of their period
(earliest first, goals without an end last, then by name), followed by "Past goals" (see "Past
goals"). Its header SHALL offer "New goal". With no goal at all it SHALL show "No goals yet" and a
"New goal" button. The search SHALL narrow the cards to goals whose name contains the text.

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
drawer (for a subtask, the drawer of its parent task), and it shows its date and its list.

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

#### Scenario: Subtask as a work item
- **GIVEN** the subtask `Write changelog` of the task `Release` is a work item of `Ship v2`
- **WHEN** the user clicks its row on the card
- **THEN** the drawer opens the task `Release`

### Requirement: Neglected goals

An active goal whose period has started (or that has no start) SHALL be marked as neglected when it
has no open work item, with the text "No open task", or when its last completed work item is more
than N days old, with the text "Nothing completed for D days" (or weeks or months, by the steps of
"Time left"). N is the setting "Mark goals as neglected after" (see settings "Neglected goals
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
open the same dialog for an existing goal, without the name, and "Save" SHALL write the changed
properties.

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
keeping its folder. Afterwards every task and subtask that named the goal SHALL name it under the new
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
