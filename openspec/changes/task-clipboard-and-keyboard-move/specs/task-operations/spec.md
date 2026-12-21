## ADDED Requirements

### Requirement: Moving tasks with the keyboard

While the view has focus and no text field is focused, Alt+↓ SHALL move the selected open task
below the next open top-level task its card shows, and Alt+↑ above the previous one. The result
SHALL be that of dropping the task there with the mouse: in list boards the order in the list file
changes (see "Manual order within lists"), in the day cards of "My day" and "My week" the day's
`[order::n]` numbers (see "Manual order within a day"), and the sort mode switches to "Manual". When
the move switches the sort mode, the notice "Sort mode: Manual" SHALL be shown. The task SHALL stay
selected and be scrolled into view. On boards without a manual order ("Recurring", "My month"
and "Schedule") nothing SHALL change and the notice "Tasks can't be reordered on this board" SHALL
be shown; in "Matrix" the keys change the quadrant instead (see matrix-board "Changing priority with
the keyboard"). A completed or failed task SHALL NOT be moved. Keys typed with an input method
editor SHALL be ignored. The task menu's "Move up" and "Move down" (see task-rows "Task menu") SHALL
do the same.

#### Scenario: Move down in a list
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c in this order and a is selected
- **WHEN** the user presses Alt+↓
- **THEN** `Home.md` lists b, a, c and a is still selected

#### Scenario: Move up in a list
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c in this order and c is selected
- **WHEN** the user presses Alt+↑ twice
- **THEN** `Home.md` lists c, a, b

#### Scenario: Move within a day
- **GIVEN** the sort mode is "Manual", today's open tasks are shown as a, b, c in "My day" and a is selected
- **WHEN** the user presses Alt+↓
- **THEN** b gets `[order::1]`, a `[order::2]`, c `[order::3]` and the day is shown as b, a, c

#### Scenario: Switches to manual order
- **GIVEN** the sort mode is "Priority first" and today's open tasks are shown as a, b, c in "My day"
- **WHEN** the user selects c and presses Alt+↑
- **THEN** the day is shown as a, c, b, the sort mode is "Manual" and the notice "Sort mode: Manual" is shown

#### Scenario: Board without manual order
- **GIVEN** a task is selected in "Recurring"
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes and the notice "Tasks can't be reordered on this board" is shown

#### Scenario: Completed task
- **GIVEN** a completed task is selected in the list `Home`
- **WHEN** the user presses Alt+↑
- **THEN** nothing changes

#### Scenario: With group headers
- **GIVEN** groups are shown, and the list shows a and b in one group and c in the next
- **WHEN** the user selects b and presses Alt+↓
- **THEN** the file lists a, c, b and each task keeps the attribute it is grouped by

#### Scenario: Move up from the menu
- **GIVEN** the list `Home` contains a, b
- **WHEN** the user chooses "Move up" in the menu of b
- **THEN** `Home.md` lists b, a

### Requirement: Keyboard moves across cards

When the selected task is the last open task of its card and the user presses Alt+↓, the plugin
SHALL move it to the top of the next card the board shows; with Alt+↑ on the first open task, to the
end of the previous card's open tasks. Between day cards this SHALL reschedule the task as a drop on
that day does, with the notice "Rescheduled to …" (see "Postponed counter on rescheduling"); between
list sections, kanban list columns and the list groups of "Unscheduled" it SHALL move the task to
that list (see "Moving tasks between lists"). A collapsed card the task moves into SHALL be
expanded. The move SHALL only happen on a fresh key press: while the key is held down, the task
SHALL stop at the edge of its card. At the first and the last card, in a single list and in the
shelved tasks card nothing SHALL change.

#### Scenario: To the next day
- **GIVEN** today is 2026-12-18, the sort mode is "Manual" and "My day" shows 2026-12-18 with a, b and 2026-12-19 with c
- **WHEN** the user selects b and presses Alt+↓
- **THEN** b is dated 2026-12-19 and shown above c, and a notice "Rescheduled to …" names the new date

#### Scenario: To the previous day
- **GIVEN** today is 2026-12-18, the sort mode is "Manual" and "My day" shows 2026-12-18 with a and 2026-12-19 with c, d
- **WHEN** the user selects c and presses Alt+↑
- **THEN** c is dated 2026-12-18 and shown below a

#### Scenario: To the next list
- **GIVEN** the sort mode is "Manual" and "All" shows the list `Home` with a, b followed by the list `Work` with c
- **WHEN** the user selects b and presses Alt+↓
- **THEN** b is removed from `Home.md` and `Work.md` lists b, c

#### Scenario: Held key stops at the edge
- **GIVEN** the sort mode is "Manual" and "My day" shows today with a, b and tomorrow with c
- **WHEN** the user selects a and holds Alt+↓ down
- **THEN** a moves below b and stays on today
- **WHEN** the user releases the key and presses Alt+↓ again
- **THEN** a is moved to tomorrow

#### Scenario: Into a collapsed card
- **GIVEN** "My day" shows 3 days and the second card is collapsed
- **WHEN** the user presses Alt+↓ on the last open task of the first card
- **THEN** the task is on the second day and the second card is expanded

#### Scenario: Last card
- **GIVEN** the selected task is the last open task of the last card
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

### Requirement: Keyboard moves of subtasks

With a subtask selected, Alt+↑ and Alt+↓ SHALL move it one place among the open subtasks of its
parent, on every board and in every sort mode, keeping its own subtasks, note and attributes (see
"Manual order of subtasks"). It SHALL stop at the first and the last place and SHALL NOT leave its
parent.

#### Scenario: Move a subtask down
- **GIVEN** the task p with the subtasks a, b, c, expanded, and a selected
- **WHEN** the user presses Alt+↓
- **THEN** p's subtasks are written and shown as b, a, c

#### Scenario: Subtask at the edge
- **GIVEN** the task p with the subtasks a, b and b selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

#### Scenario: In the matrix
- **GIVEN** "Matrix" shows the task p with the subtasks a, b, expanded, and b selected
- **WHEN** the user presses Alt+↑
- **THEN** p's subtasks are written as b, a and no notice is shown

### Requirement: Keyboard moves of a batch selection

In batch mode Alt+↑ and Alt+↓ SHALL move the selected open tasks of one card as a block: they are
placed together, in the order shown, above the row before the topmost selected task (Alt+↑) or below
the row after the bottommost one (Alt+↓). Batch mode SHALL stay on and the selection SHALL be kept.
The block SHALL stop at the edge of its card. When the selection spans several cards, nothing SHALL
change and the notice "Select tasks of one card to move them" SHALL be shown. The move SHALL be one
undo step.

#### Scenario: Move a block
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c, d and batch mode is on with b and c selected
- **WHEN** the user presses Alt+↓
- **THEN** `Home.md` lists a, d, b, c, batch mode is on and b and c are selected

#### Scenario: Selection with a gap
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c, d and batch mode is on with b and d selected
- **WHEN** the user presses Alt+↑
- **THEN** `Home.md` lists b, d, a, c

#### Scenario: Selection over two cards
- **GIVEN** batch mode is on with a task of today and a task of tomorrow selected in "My day"
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes and the notice "Select tasks of one card to move them" is shown

#### Scenario: Block at the edge
- **GIVEN** batch mode is on with the two last open tasks of a day card selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

### Requirement: Undo of keyboard moves

Keyboard moves of the same task, or of the same batch selection, that follow each other without
another task change in between SHALL be one undo step, moves to another card or quadrant included. Undoing it
SHALL restore the list files as they were before the first of these moves. The sort mode SHALL NOT be
restored (see "Undo access and scope").

#### Scenario: Several presses, one step
- **GIVEN** the sort mode is "Manual" and the list `Home` contains a, b, c, d
- **WHEN** the user selects a, presses Alt+↓ three times and undoes once
- **THEN** `Home.md` lists a, b, c, d again

#### Scenario: Another change starts a new step
- **GIVEN** the sort mode is "Manual" and the list `Home` contains a, b, c, d
- **WHEN** the user moves a down once, completes d, moves a down again and undoes once
- **THEN** `Home.md` lists b, a, c, d with d completed

#### Scenario: Across a card
- **GIVEN** the user moved a task down within today and then to tomorrow with Alt+↓
- **WHEN** the user undoes once
- **THEN** the task has its previous date and place again

#### Scenario: Sort mode stays
- **GIVEN** the sort mode was "Priority first" and a keyboard move switched it to "Manual"
- **WHEN** the user undoes the move
- **THEN** the sort mode is still "Manual"
