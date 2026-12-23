# task-dependencies Specification

## Purpose

Defines blocked tasks: blocker links in a task line, which tasks are blocked and actionable, choosing blockers, the lock mark, the drawer rows, the unblocked notice, and what happens to links when blockers are deleted, moved or repeated.

## Requirements

### Requirement: Blocked-by links in a task line

The plugin SHALL read and remove from the title the blockers of a task, written as links to the
block ids of other tasks, in two forms: the field `[blockedBy::[[Work#^abc]], [[Work#^def]]]` (one
field, links separated by commas, spaces optional) and the emoji `⛔` followed by a link, once per
blocker (`⛔[[Work#^abc]] ⛔[[Work#^def]]`, a space after `⛔` optional, with or without the variation
selector U+FE0F). Both forms SHALL always be recognized, also on the same line; a link named twice
SHALL count once. Each link SHALL be kept as it was written, with its path and alias. A `⛔` that is
not followed by a link, such as the Tasks plugin's `⛔ abc123`, SHALL stay part of the title.

#### Scenario: Field form
- **WHEN** the plugin reads `- [ ] Book payment [blockedBy::[[Work#^inv1]], [[Home#^key]]]`
- **THEN** the title is `Book payment` and the task has the blockers `[[Work#^inv1]]` and `[[Home#^key]]`

#### Scenario: Emoji form
- **WHEN** the plugin reads `- [ ] Book payment ⛔[[Work#^inv1]] ⛔ [[Home#^key]]`
- **THEN** the title is `Book payment` and the task has the blockers `[[Work#^inv1]]` and `[[Home#^key]]`

#### Scenario: Both forms on one line
- **WHEN** the plugin reads `- [ ] b ⛔[[Work#^inv1]] [blockedBy::[[Work#^inv1]], [[Home#^key]]]`
- **THEN** the task has the two blockers `[[Work#^inv1]]` and `[[Home#^key]]`

#### Scenario: Link with path and alias is kept
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] b [blockedBy::[[Lists/Work#^inv1|Send invoice]]]`
- **THEN** the written line is identical

#### Scenario: Tasks plugin id stays in the title
- **WHEN** the plugin reads `- [ ] b ⛔ abc123`
- **THEN** the title is `b ⛔ abc123` and the task has no blockers

#### Scenario: Blockers next to other attributes
- **WHEN** the plugin reads `- [ ] b 🔁 every week ⛔[[Work#^inv1]] 📅 2026-12-07 ^b1`
- **THEN** the title is `b`, the repeat rule is `every week`, the date is 2026-12-07, the block id is `b1` and the blocker is `[[Work#^inv1]]`

### Requirement: Writing blocked-by links

The plugin SHALL write a task's blockers after `[order::N]` and the goal fields and before the waiting fields and the
completion date: with the setting "Use emoji shorthands" on as one `⛔[[…]]` per blocker, separated
by spaces, and with it off (the default) as one `[blockedBy::…]` field with the links separated by
`, `, using the configured field name. A task without blockers SHALL get neither.

#### Scenario: Written as a field
- **GIVEN** emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] b ⛔[[Work#^inv1]] ⛔[[Home#^key]] 📅 2026-12-07`
- **THEN** the written line is `- [ ] b 📅 2026-12-07 [blockedBy::[[Work#^inv1]], [[Home#^key]]]`

#### Scenario: Written as emojis
- **GIVEN** emoji shorthands are on
- **WHEN** the plugin reads and writes `- [ ] b [blockedBy::[[Work#^inv1]], [[Home#^key]]] 📅 2026-12-07`
- **THEN** the written line is `- [ ] b 📅 2026-12-07 ⛔[[Work#^inv1]] ⛔[[Home#^key]]`

#### Scenario: Position on the line
- **GIVEN** emoji shorthands are off and today is 2026-12-05
- **WHEN** the user completes `- [ ] b [blockedBy::[[Work#^inv1]]] [order::2] ^b1`
- **THEN** the line becomes `- [x] b [order::2] [blockedBy::[[Work#^inv1]]] ✅ 2026-12-05 ^b1`

### Requirement: Blocked-by field name

The name of the blocked-by field SHALL be configurable on the settings page "Field names" under
"Task fields", with the built-in English name `blockedBy` and Chinese name `受阻于`. It SHALL follow
the requirements "Configurable field names", "Field values and renaming", "Validating field names"
and "Initial field names" like the other task fields.

#### Scenario: Built-in names are always read
- **GIVEN** the blocked-by field is named `after`
- **WHEN** the plugin reads `- [ ] a [BlockedBy::[[Work#^x]]]`, `- [ ] b [受阻于::[[Work#^x]]]` and `- [ ] c [after::[[Work#^x]]]`
- **THEN** all three tasks have the blocker `[[Work#^x]]`

#### Scenario: Written with the configured name
- **GIVEN** the blocked-by field is named `after` and emoji shorthands are off
- **WHEN** the plugin reads and writes `- [ ] a [blockedBy::[[Work#^x]]]`
- **THEN** the written line is `- [ ] a [after::[[Work#^x]]]`

### Requirement: Blockers and blocked tasks

A blocker link SHALL be resolved the way Obsidian resolves a link from the list file: to a file in
the vault, a list or any other note, and in it to the task line that carries the block id. The
plugin SHALL find blockers in notes outside the task folder through Obsidian's metadata cache,
without reading those files itself. A blocker SHALL be open while its task is neither completed
(`[x]`, `[X]`) nor failed (`[-]`). An open task SHALL be blocked while at least one of its blockers
is open. Only direct blockers count. A link that names no block id, a file or block that does not
exist, or a block that is not a task line SHALL be an unknown blocker, which never blocks.
Completed and failed tasks are never blocked.

#### Scenario: Blocked by an open task
- **GIVEN** the list `Work` with `- [ ] Send invoice ^inv1` and `- [ ] Book payment [blockedBy::[[Work#^inv1]]]`
- **THEN** `Book payment` is blocked and `Send invoice` is not

#### Scenario: Completed and failed blockers do not block
- **GIVEN** the list `Work` with `- [x] a ✅ 2026-12-05 ^a1`, `- [-] c ❌ 2026-12-05 ^c1` and `- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]]]`
- **THEN** `b` is not blocked

#### Scenario: One open blocker is enough
- **GIVEN** the list `Work` with `- [x] a ✅ 2026-12-05 ^a1`, `- [ ] c ^c1` and `- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]]]`
- **THEN** `b` is blocked

#### Scenario: Blocker in another list
- **GIVEN** the list `Home` with `- [ ] Find the key ^key` and the list `Work` with `- [ ] b [blockedBy::[[Home#^key]]]`
- **THEN** `b` is blocked

#### Scenario: Blocker in an ordinary note
- **GIVEN** a note `Projects/Move.md` outside the task folder with the line `- [ ] Sign the lease ^lease`, and the task `- [ ] Order the van [blockedBy::[[Move#^lease]]]` in a list
- **THEN** `Order the van` is blocked
- **WHEN** the line in the note is changed to `- [x] Sign the lease ^lease`
- **THEN** `Order the van` is no longer blocked, without reloading the view

#### Scenario: Unknown blockers do not block
- **GIVEN** a note `Move` with the paragraph `Some text ^para` and no block `gone`
- **WHEN** the plugin reads `- [ ] a [blockedBy::[[Move#^para]], [[Move#^gone]], [[Nowhere#^x]], [[Move]]]`
- **THEN** `a` is not blocked and has four unknown blockers

#### Scenario: Only direct blockers count
- **GIVEN** the list `Work` with `- [ ] a ^a1`, `- [x] b [blockedBy::[[Work#^a1]]] ✅ 2026-12-05 ^b1` and `- [ ] c [blockedBy::[[Work#^b1]]]`
- **THEN** `c` is not blocked

#### Scenario: Completed task is not blocked
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [x] b [blockedBy::[[Work#^a1]]] ✅ 2026-12-05`
- **THEN** `b` is not blocked

#### Scenario: Blocked subtask
- **GIVEN** the list `Work` with `- [ ] a ^a1` and a task `p` with the subtask `  - [ ] s [blockedBy::[[Work#^a1]]]`
- **THEN** `s` is blocked and `p` is not

#### Scenario: Circular blockers
- **GIVEN** the list `Work` with `- [ ] a [blockedBy::[[Work#^b1]]] ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]] ^b1`
- **THEN** `a` and `b` are both blocked

### Requirement: Actionable tasks

An open task SHALL be actionable when it is neither blocked nor waiting (see "Waiting fields in a
task line" in `waiting-for`). Every place that tells actionable tasks apart (the quick filter
"Actionable", the matrix filter "Actionable", the total of the day progress bar) SHALL use this one rule.

#### Scenario: Blocked and waiting tasks are not actionable
- **GIVEN** the list `Work` with the open tasks `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]]` and `- [ ] c [waiting::[[Alice]]]`
- **THEN** `a` is actionable, and `b` and `c` are not

#### Scenario: Actionable again when the blocker is done
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`
- **WHEN** the user completes `a`
- **THEN** `b` is actionable

### Requirement: Choosing blockers

For an open task or subtask, the row "Blocked by" of the detail drawer SHALL have a suggestion
input that lists open top-level tasks by title, with the name of their list: the tasks of the same
list first, then those of the other lists, narrowed by the typed text. It SHALL NOT offer the task
itself, its parent, a task that is already a blocker of it, or a task that is blocked by it directly
or through other tasks. Choosing a task SHALL add it as a blocker: a blocker without a block id
SHALL get a new one (`^` and six lowercase letters or digits, unique in its file), and the link
SHALL be written with the shortest link text Obsidian resolves to the blocker's file. Both changes
SHALL be one undo step, also when they are in two files.

#### Scenario: Add a blocker in the same list
- **GIVEN** emoji shorthands are off and the list `Work` with `- [ ] Send invoice` and `- [ ] Book payment`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `Book payment` and picks `Send invoice`
- **THEN** the lines are `- [ ] Send invoice ^<id>` with a new six-character block id and `- [ ] Book payment [blockedBy::[[Work#^<id>]]]`

#### Scenario: Existing block id is used
- **GIVEN** the list `Work` with `- [ ] Send invoice ^inv1` and `- [ ] Book payment`
- **WHEN** the user picks `Send invoice` as a blocker of `Book payment`
- **THEN** `Send invoice` keeps `^inv1` and `Book payment` gets the blocker `[[Work#^inv1]]`

#### Scenario: Blocker in another list
- **GIVEN** the list `Home` with `- [ ] Find the key ^key` and the list `Work` with `- [ ] b`
- **WHEN** the user picks `Find the key` as a blocker of `b`
- **THEN** `b` gets the blocker `[[Home#^key]]`

#### Scenario: Same list first
- **GIVEN** the list `Work` with the open tasks `a` and `b`, and the list `Home` with the open task `c`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions list `b` before `c`, and not `a`

#### Scenario: No circular choice
- **GIVEN** the list `Work` with `- [ ] a ^a1`, `- [ ] b [blockedBy::[[Work#^a1]]] ^b1` and `- [ ] c [blockedBy::[[Work#^b1]]]`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions offer neither `b` nor `c`

#### Scenario: Subtasks and completed tasks are not offered
- **GIVEN** the list `Work` with `- [ ] a`, an open task `p` with the subtask `s`, and the completed task `d`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `a`
- **THEN** the suggestions offer `p`, and neither `s` nor `d`

#### Scenario: Blocker for a subtask
- **GIVEN** a task `p` with the subtask `s`, and the task `a`
- **WHEN** the user clicks the input of "Blocked by" in the drawer of `s`
- **THEN** the suggestions offer `a` and not `p`

#### Scenario: One undo step across lists
- **GIVEN** the user picked `Find the key` in `Home`, which had no block id, as a blocker of `b` in `Work`
- **WHEN** the user chooses "Undo"
- **THEN** `Find the key` has no block id and `b` has no blocker

### Requirement: Blockers in the detail drawer

The detail drawer of an open task SHALL have a row "Blocked by" that lists the task's blockers as
chips and ends with the suggestion input of "Choosing blockers". A chip SHALL show the blocker's
title, struck through when the blocker is completed or failed, and a `×` button that removes the
blocker; an unknown blocker SHALL show its link text and "Not found". Clicking a chip SHALL open the
blocker: a task in a list in the drawer, a task in another note in its file at its line. A task that
blocks other tasks in the lists SHALL also show a row "Blocks" with those tasks as chips that open
them. The drawer of a completed or failed task SHALL show both rows without the input.

#### Scenario: Chips for blockers
- **GIVEN** the list `Work` with `- [ ] a ^a1`, `- [x] c ✅ 2026-12-05 ^c1` and `- [ ] b [blockedBy::[[Work#^a1]], [[Work#^c1]], [[Work#^gone]]]`
- **WHEN** the user opens the drawer of `b`
- **THEN** "Blocked by" shows the chips `a`, `c` struck through and `Work#^gone` with "Not found"

#### Scenario: Remove a blocker
- **WHEN** the user clicks `×` on the chip `a`
- **THEN** the link to `a` is removed from the line of `b`, and `a` keeps its block id

#### Scenario: Open a blocker
- **WHEN** the user clicks the chip `a`
- **THEN** the drawer shows the task `a`

#### Scenario: Open a blocker in a note
- **GIVEN** `b` is blocked by `- [ ] Sign the lease ^lease` in the note `Move`
- **WHEN** the user clicks the chip `Sign the lease`
- **THEN** the note `Move` opens at that line

#### Scenario: Blocks row
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`
- **WHEN** the user opens the drawer of `a`
- **THEN** "Blocks" shows the chip `b`, and "Blocked by" shows only the input

#### Scenario: Circular blockers are named
- **GIVEN** `a` and `b` block each other
- **WHEN** the user opens the drawer of `a`
- **THEN** the chip `b` is marked "Circular"

### Requirement: Lock mark on blocked rows

The row of a blocked task or subtask SHALL show a lock icon at the start of its meta information, on
every board, with a tooltip "Blocked by" followed by the titles of its open blockers. Rows of tasks
that are not blocked SHALL show no lock. The circle of a blocked task SHALL work as for any other
task.

#### Scenario: Lock on a blocked row
- **GIVEN** the list `Work` with `- [ ] Send invoice ^inv1` and `- [ ] Book payment [blockedBy::[[Work#^inv1]]]`
- **THEN** the row of `Book payment` shows a lock with the tooltip "Blocked by Send invoice", and the row of `Send invoice` shows none

#### Scenario: Lock disappears
- **WHEN** the user completes `Send invoice`
- **THEN** the row of `Book payment` shows no lock

#### Scenario: Completing a blocked task
- **GIVEN** today is 2026-12-05
- **WHEN** the user clicks the circle of the blocked task `Book payment`
- **THEN** it is completed on 2026-12-05 without a question

### Requirement: Notice when a task is unblocked

When the user completes, fails or deletes a task in the plugin and an open task that was blocked is
no longer blocked because of it, the plugin SHALL show a notice: "<title> is now unblocked" for one
task, "N tasks are now unblocked" for several. No notice SHALL be shown while another blocker of the
task is still open.

#### Scenario: Last blocker completed
- **GIVEN** the list `Work` with `- [ ] Send invoice ^inv1` and `- [ ] Book payment [blockedBy::[[Work#^inv1]]]`
- **WHEN** the user completes `Send invoice`
- **THEN** a notice says "Book payment is now unblocked"

#### Scenario: Blocker failed
- **WHEN** the user marks `Send invoice` as failed instead
- **THEN** a notice says "Book payment is now unblocked"

#### Scenario: Another blocker is still open
- **GIVEN** `Book payment` is blocked by the open tasks `Send invoice` and `Find the key`
- **WHEN** the user completes `Send invoice`
- **THEN** no notice about `Book payment` is shown

#### Scenario: Several tasks unblocked
- **GIVEN** the open tasks `b` and `c` are blocked only by `a`
- **WHEN** the user completes `a`
- **THEN** a notice says "2 tasks are now unblocked"

### Requirement: Blockers when tasks are deleted, moved or repeated

Deleting a task in the plugin SHALL remove the links to it from the tasks in the lists, in the same
undo step. Moving a blocker to another list SHALL rewrite the links to it in the lists so that they
still lead to it, in the same undo step. The next occurrence of a repeating task SHALL NOT get the
blockers of the completed task. Completing or failing a blocker SHALL leave the links to it in
place.

#### Scenario: Delete a blocker
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`
- **WHEN** the user deletes `a`
- **THEN** the line of `b` is `- [ ] b`
- **WHEN** the user chooses "Undo"
- **THEN** `a` is back and the line of `b` is `- [ ] b [blockedBy::[[Work#^a1]]]`

#### Scenario: Move a blocker to another list
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`, and the list `Home`
- **WHEN** the user moves `a` to `Home`
- **THEN** the line of `b` is `- [ ] b [blockedBy::[[Home#^a1]]]` and `b` is still blocked

#### Scenario: Next occurrence without blockers
- **GIVEN** today is 2026-12-05 and the list `Work` with `- [x] a ✅ 2026-12-04 ^a1` and `- [ ] Report 📅 2026-12-05 🔁 every week [blockedBy::[[Work#^a1]]]`
- **WHEN** the user completes `Report`
- **THEN** the new task is `- [ ] Report 📅 2026-12-12 🔁 every week`, and the completed one keeps its blocker

#### Scenario: Completed blocker stays linked
- **GIVEN** the list `Work` with `- [ ] a ^a1` and `- [ ] b [blockedBy::[[Work#^a1]]]`
- **WHEN** the user completes `a` and later reopens it
- **THEN** the line of `b` never changed and `b` is blocked again
