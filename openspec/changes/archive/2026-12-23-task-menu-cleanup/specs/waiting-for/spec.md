## MODIFIED Requirements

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

### Requirement: Dragging in Waiting for

The rows of "Waiting for" SHALL be draggable to the lists in the sidebar (top-level tasks) and onto other rows,
which take them as subtasks (see task-operations "Manual order of subtasks" and "Making a task a subtask by drag
and drop"). A subtask that has a row of its own here SHALL take a dragged subtask as it does below its task:
before it on the upper half of its line, right after it on the lower half, under the same parent. The cards are
ordered by waiting time, so their headings and the gaps between rows SHALL refuse a dragged task, without a mark;
the person is changed under "Waiting for" in the detail drawer.

#### Scenario: Subtask on a subtask's row
- **GIVEN** the task `p` with the subtasks `x [waiting::Bob]` and `y`, and the task `q` with the subtask `s [waiting::Bob]`
- **WHEN** the user drags `s` over the upper half of the row of `x`, then over its lower half
- **THEN** a line is shown above `x`, then below `x`
- **WHEN** the user drops it there
- **THEN** the subtasks of `p` are `x`, `s`, `y`

#### Scenario: Drop on another card
- **GIVEN** `a` waits for `Alice` and `b` for `Bob`
- **WHEN** the user drags `a` over the heading of the card of `Bob`
- **THEN** nothing is marked, and dropping it there changes nothing
