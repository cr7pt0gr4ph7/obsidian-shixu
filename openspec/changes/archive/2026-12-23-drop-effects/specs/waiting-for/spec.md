## MODIFIED Requirements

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
