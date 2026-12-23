## MODIFIED Requirements

### Requirement: Moving tasks with the keyboard

While the view has focus and no text field is focused, Alt+↓ SHALL move the selected open task
below the next open top-level task its card shows, and Alt+↑ above the previous one. The result
SHALL be that of dropping the task there with the mouse: in list boards the order in the list file
changes (see "Manual order within lists"), in the day cards of "My day" and "My week" the day's
`[order::n]` numbers (see "Manual order within a day"), and the sort mode switches to "Manual". When
the move switches the sort mode, the notice "Sort mode: Manual" SHALL be shown. The task SHALL stay
selected and be scrolled into view. On boards without a manual order ("Recurring", "My month",
"Schedule", "Waiting for", "Goals" and the board layout of "My day" and "My week") nothing SHALL change and the notice "Tasks can't be reordered on this board" SHALL
be shown; in "Matrix" the keys change the quadrant instead (see matrix-board "Changing priority with
the keyboard"). A completed or failed task SHALL NOT be moved. Keys typed with an input method
editor SHALL be ignored.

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

#### Scenario: Notice in the timeline, Waiting for and Goals
- **GIVEN** a task is selected in the board layout of "My day", in "Waiting for" or on a goal card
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
