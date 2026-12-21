## MODIFIED Requirements

### Requirement: Drop indicators

While a task, a list or a memo is dragged, the place where it would land if released SHALL be
marked, on every board and in the light and dark themes: a line where it would be inserted between
rows or sidebar lists, an outline around a task row that a dragged subtask would join as its last
subtask (or a dragged top-level task, on the right half of a top-level task's line, see task-operations
"Making a task a subtask by drag and drop"), and a highlight on a day card, calendar day, list section, kanban column, matrix quadrant,
hour slot, sidebar list or memo category that takes the drop as a whole. Only the innermost place
under the pointer SHALL be marked, so at most one place is marked at a time. Places that refuse the
drop, and a dragged list's own sidebar entry or column, SHALL NOT be marked. Over its own row, a dragged
task SHALL show the line above that row, and dropping it there SHALL change nothing. The mark SHALL go
away when the pointer leaves the place, and when the item is dropped or the drag is cancelled.

In the body of a card whose open tasks have a manual order (the day cards of "My day" and "My week",
the list sections of "All" and of a single list, and kanban columns), a dragged task SHALL always land
between two of the card's open tasks, never on the card as a whole: outside a row it goes before the
first open task whose middle is below the pointer, after the last open task (the line below it, or on
the list's end zone) when there is none, or at the top of a body without open tasks. The card's header
still takes a drop on the card as a whole. A dragged subtask SHALL be refused in such a body outside
the rows.

In the same way, within a task row that shows its subtasks but outside the row's own line, a dragged
subtask SHALL always land between two of the shown subtasks, never on the task itself: before the first
subtask whose middle is below the pointer, or after the last one, at the end of the task's subtasks.
On a subtask's own line, the upper half SHALL place a dragged subtask before it and the lower half
after it. A dragged top-level task SHALL be refused there, and not taken by the row or card around.

#### Scenario: Subtask over another day card
- **GIVEN** "My day" with today's task `A` with the subtask `a` and tomorrow's task `C` with the subtask `c`, both expanded
- **WHEN** the user drags `a` over the row of `c`, then over the row of `C`, then over an empty part of tomorrow's card
- **THEN** a line is shown above `c`, then `C` is outlined, then tomorrow's card is highlighted, each time with no other mark

#### Scenario: Today's card in the dark theme
- **GIVEN** the dark theme and a task of tomorrow
- **WHEN** the user drags it over today's card in "My day"
- **THEN** today's card is outlined in the accent color

#### Scenario: Calendar day
- **WHEN** the user drags a task over December 21 in the calendar of "My month"
- **THEN** that day is outlined until the task leaves it

#### Scenario: One mark at a time
- **GIVEN** the list `Home` in "All" with the open tasks `a` and `b`
- **WHEN** the user drags `a` across the section of `Home` onto its end zone
- **THEN** only the end zone shows a line, and the section of `Home` is not highlighted

#### Scenario: Back from a row to a quadrant
- **GIVEN** a subtask dragged in the matrix
- **WHEN** the user drags it over a task row in quadrant Ⅳ and then over an empty part of quadrant Ⅳ
- **THEN** the row is outlined, then quadrant Ⅳ is highlighted

#### Scenario: Own row
- **WHEN** the user drags the task `a` over its own row
- **THEN** a line is shown above `a`, nothing else is marked, and dropping it there changes nothing

#### Scenario: Between rows in a card body
- **GIVEN** today's card in "My day" shows the open tasks `a` and `b`, and tomorrow's card the task `c`
- **WHEN** the user drags `c` into today's card body above `a`, then into the gap between `a` and `b`, then below `b` onto the "Add task" line
- **THEN** a line is shown above `a`, then above `b`, then below `b`, and today's card is never highlighted
- **WHEN** the user drops it there
- **THEN** `c` is due today as the last of today's tasks

#### Scenario: Between subtasks
- **GIVEN** the expanded task `p` with the subtasks `x` and `y`, and the subtask `s` of another task
- **WHEN** the user drags `s` into `p` between `x` and `y`, then over the lower half of `y`
- **THEN** a line is shown above `y`, then below `y`, and `p` is never marked
- **WHEN** the user drops it there
- **THEN** `s` is the last subtask of `p`

#### Scenario: Right half of a task's line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** a line is shown above `p`, then `p` is outlined, each time with no other mark

#### Scenario: Top-level task among subtasks
- **GIVEN** the expanded task `p` with the subtask `x`
- **WHEN** the user drags the top-level task `q` over the subtasks of `p`
- **THEN** nothing is marked, and dropping it there changes nothing

#### Scenario: Refused place
- **WHEN** the user drags a subtask over the list `Home` in the sidebar
- **THEN** `Home` is not highlighted

#### Scenario: Memo category
- **WHEN** the user drags a memo over the category "Ideas"
- **THEN** "Ideas" is highlighted until the memo leaves it
