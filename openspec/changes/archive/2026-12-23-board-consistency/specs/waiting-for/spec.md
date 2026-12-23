## ADDED Requirements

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

## MODIFIED Requirements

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
- **THEN** an empty state says that "Waiting for…" in a task's menu marks a task as waiting

#### Scenario: Answer received on the board
- **GIVEN** the card of `Bob` lists only the task `a`
- **WHEN** the user chooses "Answer received" in the menu of `a`
- **THEN** the card of `Bob` disappears
