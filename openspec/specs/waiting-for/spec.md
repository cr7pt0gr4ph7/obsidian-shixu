# waiting-for Specification

## Purpose

Defines tasks that wait for people: the waiting and since fields, people, marking a task as waiting, "Follow up" and "Answer received", the row mark, the drawer row and the "Waiting for" board.

## Requirements

### Requirement: Waiting fields in a task line

The plugin SHALL read and remove from the title the field `[waiting::…]`, whose value names one or
more people separated by commas, each as a wikilink to the person's note (`[[Alice]]`) or as a
plain name, and the field `[since::YYYY-MM-DD]`, the day since when the task waits (one-digit months
and days accepted). An open task with at least one person SHALL be waiting. The plugin SHALL write
both fields after the blockers and before the completion date, `waiting` first, the people
separated by `, ` and each as it was written. A `since` field on a line without a waiting field
that names a person, and a waiting field without a value, SHALL stay part of the title, so a field
of the user's own with that name is not lost. Both are always written as fields, whatever "Use
emoji shorthands" says.

#### Scenario: One person as a link
- **WHEN** the plugin reads `- [ ] Budget figures [waiting::[[Alice]]] [since::2026-12-10]`
- **THEN** the title is `Budget figures`, the task waits for `[[Alice]]` since 2026-12-10

#### Scenario: Several people, links and plain names
- **WHEN** the plugin reads `- [ ] a [waiting::[[People/Alice|Al]],Bob Smith]`
- **THEN** the task waits for `[[People/Alice|Al]]` and `Bob Smith`, and has no since date

#### Scenario: Round trip
- **WHEN** the plugin reads and writes `- [ ] a 📅 2026-12-20 [order::1] [waiting::[[Alice]], Bob] [since::2026-12-10]`
- **THEN** the written line is identical

#### Scenario: Canonical form
- **WHEN** the plugin reads and writes `- [ ] a [since::2026-12-3] [waiting:: [[Alice]],Bob ] 📅 2026-12-20`
- **THEN** the written line is `- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-03]`

#### Scenario: Since without waiting stays in the title
- **WHEN** the plugin reads and writes `- [ ] Job [since::2020-01-01]` and `- [ ] a [waiting::] [since::2026-12-10]`
- **THEN** neither task is waiting, the titles are `Job [since::2020-01-01]` and `a [waiting::] [since::2026-12-10]`, and the written lines are identical

#### Scenario: Completed task is not waiting
- **WHEN** the plugin reads `- [x] a [waiting::[[Alice]]] ✅ 2026-12-12`
- **THEN** the task is not waiting, and the field is kept when the list is saved

### Requirement: Waiting field names

The names of the waiting and since fields SHALL be configurable on the settings page "Field names"
under "Task fields", with the built-in English names `waiting` and `since` and Chinese names `等待`
and `始于`. They SHALL follow the requirements "Configurable field names", "Field values and
renaming", "Validating field names" and "Initial field names" like the other task fields.

#### Scenario: Built-in names are always read
- **GIVEN** the waiting field is named `ask` and the since field is named `from`
- **WHEN** the plugin reads `- [ ] a [Waiting::Bob] [始于::2026-12-10]` and `- [ ] b [等待::Bob] [from::2026-12-10]`
- **THEN** both tasks wait for `Bob` since 2026-12-10

#### Scenario: Written with the configured names
- **GIVEN** the waiting field is named `ask` and the since field is named `from`
- **WHEN** the plugin reads and writes `- [ ] a [waiting::Bob] [since::2026-12-10]`
- **THEN** the written line is `- [ ] a [ask::Bob] [from::2026-12-10]`

### Requirement: People

Two entries SHALL name the same person when their links resolve to the same note, or when their
names are equal without regard to case; the name of a link is the name of its note, for a link to a
note that does not exist the last part of its path. A person SHALL be shown by the alias of the
link if it has one, otherwise by that name.

#### Scenario: Same note through different links
- **GIVEN** the note `People/Alice.md` and the tasks `- [ ] a [waiting::[[Alice]]]` and `- [ ] b [waiting::[[People/Alice|Al]]]`
- **THEN** both tasks wait for the same person

#### Scenario: Plain name and link
- **GIVEN** the tasks `- [ ] a [waiting::alice]` and `- [ ] b [waiting::[[Alice]]]`
- **THEN** both tasks wait for the same person

#### Scenario: Different people
- **GIVEN** the tasks `- [ ] a [waiting::[[Alice]]]` and `- [ ] b [waiting::Bob]`
- **THEN** the tasks wait for two people

### Requirement: Marking a task as waiting

For an open task or subtask, the row "Waiting for" of the detail drawer SHALL have a suggestion
input for a person: first the people other tasks wait for, then the notes of the vault, narrowed by
the typed text, and the typed text itself as a plain name. Choosing a note SHALL add a wikilink with
the shortest link text Obsidian resolves to it; choosing a plain name SHALL add the name. Adding
the first person SHALL set the since date to today; adding another person SHALL keep it. A person
the task already waits for SHALL NOT be added twice.

#### Scenario: Wait for a person with a note
- **GIVEN** today is 2026-12-10, the note `People/Alice.md` and the task `- [ ] Budget figures`
- **WHEN** the user clicks the input of "Waiting for" in the task's drawer and picks the note `Alice`
- **THEN** the line becomes `- [ ] Budget figures [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Wait for a plain name
- **GIVEN** today is 2026-12-10 and the task `- [ ] a`
- **WHEN** the user types `Bob` in the input of "Waiting for" and presses Enter
- **THEN** the line becomes `- [ ] a [waiting::Bob] [since::2026-12-10]`

#### Scenario: Second person keeps the since date
- **GIVEN** today is 2026-12-15 and the task `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`
- **WHEN** the user adds `Bob`
- **THEN** the line becomes `- [ ] a [waiting::[[Alice]], Bob] [since::2026-12-10]`

#### Scenario: Known people first
- **GIVEN** a task waits for `Bob`, and the notes `Alice` and `Bobsled` exist
- **WHEN** the user types `bo` in the input
- **THEN** the suggestions list `Bob` before the note `Bobsled`

#### Scenario: Same person not added twice
- **GIVEN** the task `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`
- **WHEN** the user picks the note `Alice` again
- **THEN** the line is unchanged

### Requirement: Follow up and answer received

For an open waiting task the task menu SHALL offer "Follow up" with the submenu "Today", "Tomorrow"
and "Next week" (seven days from today), which SHALL set the task's date and leave the people, the
since date and the postponed count unchanged; and "Answer received", which SHALL remove the waiting
and since fields. Both SHALL be undoable.

#### Scenario: Follow up tomorrow
- **GIVEN** today is 2026-12-19 and the task `- [ ] a 📅 2026-12-15 [waiting::[[Alice]]] [since::2026-12-10]`
- **WHEN** the user chooses "Follow up" → "Tomorrow"
- **THEN** the line becomes `- [ ] a 📅 2026-12-20 [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Follow up on a task without a date
- **GIVEN** today is 2026-12-19 and the task `- [ ] a [waiting::Bob] [since::2026-12-10]`
- **WHEN** the user chooses "Follow up" → "Next week"
- **THEN** the line becomes `- [ ] a 📅 2026-12-26 [waiting::Bob] [since::2026-12-10]`

#### Scenario: Answer received
- **GIVEN** the task `- [ ] a 📅 2026-12-20 [waiting::[[Alice]], Bob] [since::2026-12-10]`
- **WHEN** the user chooses "Answer received"
- **THEN** the line becomes `- [ ] a 📅 2026-12-20`

### Requirement: Waiting in the detail drawer

The detail drawer of an open task SHALL have a row "Waiting for" with the people as chips, each with
a `×` button that removes the person, the suggestion input of "Marking a task as waiting", and,
while the task waits, a date input "Since" and the buttons "Follow up", which SHALL open a menu with the
days of the task menu's "Follow up" and do the same, and "Answer received". Clicking the chip of a
person with a note SHALL open the note. Removing the last person SHALL also remove the since date.

#### Scenario: People as chips
- **GIVEN** the task `- [ ] a [waiting::[[Alice]], Bob] [since::2026-12-10]`
- **WHEN** the user opens its drawer
- **THEN** "Waiting for" shows the chips `Alice` and `Bob`, "Since" shows 2026-12-10 and "Answer received" is offered

#### Scenario: Follow up in the drawer
- **GIVEN** today is 2026-12-19 and the drawer of `- [ ] a 📅 2026-12-15 [waiting::Bob] [since::2026-12-10]` is open
- **WHEN** the user clicks "Follow up" and chooses "Tomorrow"
- **THEN** the line becomes `- [ ] a 📅 2026-12-20 [waiting::Bob] [since::2026-12-10]` and the drawer stays open

#### Scenario: Change the since date
- **WHEN** the user sets "Since" to 2026-12-08
- **THEN** the line contains `[since::2026-12-08]`

#### Scenario: Remove one person
- **WHEN** the user clicks `×` on `Bob`
- **THEN** the line becomes `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Remove the last person
- **GIVEN** the task `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`
- **WHEN** the user clicks `×` on `Alice`
- **THEN** the line becomes `- [ ] a` and the drawer shows neither "Since" nor "Answer received"

#### Scenario: Task that does not wait
- **WHEN** the user opens the drawer of `- [ ] a`
- **THEN** "Waiting for" shows only the input

### Requirement: Waiting mark on rows

The row of a waiting task or subtask SHALL show, in its meta information on every board, an
hourglass icon with the people's names separated by commas and, when the task has a since date, the
number of days it has waited ("Alice · 9 d"; "today" on the first day).

#### Scenario: Mark with age
- **GIVEN** today is 2026-12-19
- **WHEN** the row of `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]` is shown
- **THEN** its meta shows an hourglass with "Alice · 9 d"

#### Scenario: Several people without a since date
- **WHEN** the row of `- [ ] a [waiting::[[Alice]], Bob]` is shown
- **THEN** its meta shows an hourglass with "Alice, Bob"

#### Scenario: Completed task
- **WHEN** the row of `- [x] a [waiting::[[Alice]]] ✅ 2026-12-12` is shown
- **THEN** it shows no waiting mark

### Requirement: Waiting for board

The section "Waiting for" SHALL show one card per person some open task or subtask waits for. The
heading of a card SHALL show the person (a link to the note, for a person with a note), the number
of open tasks and the age of the oldest ("Alice · 3 tasks · oldest 9 days"; no age when no open task
has a since date). A card SHALL list the person's waiting tasks as task rows (see "Order and completed
tasks in Waiting for"); a subtask SHALL show the title of its parent in its meta. A
task that waits for several people SHALL appear in each of their cards. The cards SHALL be ordered
by their oldest task, longest waiting first, then by name. The search and the list and tag filters
SHALL apply as on the other boards. Without waiting tasks the board SHALL show an empty state that
says how to mark a task as waiting (while filtering see main-view "Nothing matches the search or filters").

#### Scenario: Cards by person
- **GIVEN** today is 2026-12-19 and the open tasks `- [ ] a [waiting::[[Alice]]] [since::2026-12-10]`, `- [ ] b [waiting::[[Alice]]] [since::2026-12-15]`, `- [ ] c [waiting::[[Alice]], Bob] [since::2026-12-17]`
- **WHEN** the user opens "Waiting for"
- **THEN** the card "Alice · 3 tasks · oldest 9 days" lists `a`, `b` and `c` in this order, followed by the card "Bob · 1 task · oldest 2 days" with `c`

#### Scenario: Waiting subtask
- **GIVEN** an open task `Trip` with the subtask `  - [ ] Ask for leave [waiting::Bob] [since::2026-12-18]`
- **WHEN** the user opens "Waiting for"
- **THEN** the card of `Bob` lists `Ask for leave` with `Trip` in its meta

#### Scenario: Completed tasks are left out
- **GIVEN** "Hide completed" is on and the only task that names `Bob` is `- [x] d [waiting::Bob] ✅ 2026-12-12`
- **WHEN** the user opens "Waiting for"
- **THEN** there is no card for `Bob`

#### Scenario: Open the person's note
- **GIVEN** the note `People/Alice.md`
- **WHEN** the user clicks `Alice` in the heading of the card
- **THEN** the note opens

#### Scenario: Task without a since date
- **GIVEN** the open tasks `- [ ] a [waiting::Bob]` and `- [ ] b [waiting::Bob] [since::2026-12-18]`
- **THEN** the card of `Bob` lists `b` before `a`

#### Scenario: Nobody to wait for
- **GIVEN** no open task is waiting
- **WHEN** the user opens "Waiting for"
- **THEN** an empty state says that a person added under "Waiting for" in a task's details marks it as waiting

#### Scenario: Answer received on the board
- **GIVEN** the card of `Bob` lists only the task `a`
- **WHEN** the user chooses "Answer received" in the menu of `a`
- **THEN** the card of `Bob` disappears

### Requirement: Order and completed tasks in Waiting for

The open tasks of a card SHALL follow the sort mode (see main-view "Sort mode"): in "Priority first" and
"Date first" tasks that are equal by its rules SHALL be listed the longest waiting first and those without a since date
last, in "Manual" the tasks SHALL be in the order of the list files. The sort mode SHALL NOT change the order of the cards.

"Hide completed" SHALL apply as in "Recurring", also during a search. While it is off, a card SHALL also hold the completed and failed
tasks and subtasks that still name the person, in a "Completed (n)" group below the open ones (see list-boards "Completed tasks in a
group"). They SHALL NOT count in the heading, and the cards of people with completed tasks only SHALL
come last.

#### Scenario: Priority first in a card
- **GIVEN** the sort mode is "Priority first" and the open tasks `- [ ] a [waiting::Bob] [since::2026-12-10]`, `- [ ] b 🔺 [waiting::Bob] [since::2026-12-15]` and `- [ ] c [waiting::Bob] [since::2026-12-08]`
- **THEN** the card of `Bob` lists `b`, `c`, `a`

#### Scenario: Sort button in Waiting for
- **GIVEN** the card of `Bob` lists `- [ ] a 🔺 📅 2026-12-20 [waiting::Bob]` before `- [ ] b 📅 2026-12-18 [waiting::Bob]`
- **WHEN** the user clicks the sort button, so that it reads "Date first"
- **THEN** the card lists `b`, `a`
- **WHEN** the user clicks it again, so that it reads "Manual"
- **THEN** the card lists the tasks in the order of the list file

#### Scenario: Show completed tasks in Waiting for
- **GIVEN** the tasks `- [ ] a [waiting::Bob]`, `- [x] b [waiting::Bob] ✅ 2026-12-12` and `- [x] c [waiting::Carol] ✅ 2026-12-12`, and "Hide completed" is on
- **WHEN** the user clicks the "Hide completed" button
- **THEN** the card "Bob · 1 task" lists `a` and a "Completed (1)" group, followed by a card "Carol · 0 tasks" with a "Completed (1)" group

### Requirement: Waiting for board on phones

In a view narrower than 760 pixels the cards of "Waiting for" SHALL be stacked in one column over
the full width, "Waiting for" SHALL be listed in the sidebar drawer with the other sections, and
"Follow up" and "Answer received" SHALL be reached through the long-press menu of a row.

#### Scenario: One column
- **GIVEN** a view 400 pixels wide and tasks waiting for `Alice` and `Bob`
- **WHEN** the user opens "Waiting for" from the sidebar drawer
- **THEN** the card of `Bob` is shown below the card of `Alice`, both as wide as the view

#### Scenario: Follow up by long-press
- **GIVEN** a touch device and today is 2026-12-19
- **WHEN** the user holds the row of a waiting task and chooses "Follow up" → "Today"
- **THEN** the task's date becomes 2026-12-19

### Requirement: Dragging in Waiting for

The rows of "Waiting for" SHALL be draggable to the sidebar, onto the cards of other people, and onto other
rows, which take them as subtasks (see task-operations "Manual order of subtasks" and "Making a task a subtask by drag
and drop"). A subtask that has a row of its own here SHALL take a dragged subtask as it does below its task:
before it on the upper half of its line, right after it on the lower half, under the same parent. A task
dropped on a card (its heading, the space around its rows or the left half of a top-level row's line) SHALL wait for
the card's person, written as the card's tasks write it, instead of the person whose card it was dragged from, or
of the only person it waits for; other people it waits for stay. Its since date SHALL become today when no other person
is left, else it stays. A subtask SHALL become a top-level task (see task-operations "Drops that set what a card stands
for"), and no notice is shown. The cards are ordered by waiting time, so the task gets no place among their rows.

#### Scenario: Subtask on a subtask's row
- **GIVEN** the task `p` with the subtasks `x [waiting::Bob]` and `y`, and the task `q` with the subtask `s [waiting::Bob]`
- **WHEN** the user drags `s` over the upper half of the row of `x`, then over its lower half
- **THEN** a line is shown above `x`, then below `x`
- **WHEN** the user drops it there
- **THEN** the subtasks of `p` are `x`, `s`, `y`

#### Scenario: Drop on another card
- **GIVEN** `a` waits for `Alice` and `b` for `Bob`
- **WHEN** the user drags `a` over the card of `Bob` and drops it there
- **THEN** the card is highlighted and the hint over a row reads "Wait for Bob instead of Alice", then `a` waits for `Bob` since today, and one undo restores `Alice` and the former since date

#### Scenario: One of several people
- **GIVEN** `a` waits for `Alice` and `Bob` since 2026-12-01
- **WHEN** the user drags its row on the card of `Bob` onto the card of `Carol`
- **THEN** `a` waits for `Alice` and `Carol`, still since 2026-12-01

#### Scenario: Subtask on a card
- **GIVEN** the subtask `s [waiting::Alice]` of the task `p`, and `b [waiting::Bob]`
- **WHEN** the user drops `s` on the left half of the line of `b`
- **THEN** `s` is a top-level task right after `p` that waits for `Bob`

### Requirement: Waiting status from the waiting actions

Marking a task as waiting for someone in the plugin (the drawer's "Waiting for" row and the batch details) SHALL also set the first status of the type Waiting/Blocked, if the task counts as
open and has no such status. "Answer received" and removing the last person in the plugin SHALL set
the status `open`, if the task's status has the type Waiting/Blocked. Both SHALL be part of the same
undo step. A waiting field or a box written in the file SHALL NOT change the other.

#### Scenario: Marked as waiting
- **GIVEN** today is 2026-12-10
- **WHEN** the user adds the note `Alice` in the "Waiting for" row of the drawer of `- [ ] Offer`
- **THEN** the line becomes `- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]`

#### Scenario: Answer received
- **WHEN** the user picks "Answer received" on `- [&] Offer [waiting::[[Alice]]] [since::2026-12-10]`
- **THEN** the line becomes `- [ ] Offer`

#### Scenario: Field typed in the file
- **WHEN** the plugin reads `- [ ] Offer [waiting::Bob]` and saves the list after another change
- **THEN** the line is still `- [ ] Offer [waiting::Bob]`

#### Scenario: Status set by hand
- **WHEN** the user sets `- [ ] Offer` to "Waiting" in the status menu
- **THEN** the line becomes `- [&] Offer`, without waiting fields
