## ADDED Requirements

### Requirement: Dropping text on the view

Plain text dragged from a note or another app and dropped on the plugin view SHALL be treated as pasted at that place, as
one undo step: its task lines become tasks as "Pasting task lines from outside" describes, the text stays where it came
from, and the notice names the number of tasks. While it is dragged over the view, the place SHALL be marked:

- on a task row: after that task, as a paste with the task selected (a line below it);
- on an hour of "Schedule" or the timeline, a day card or calendar day, a list section, a kanban column or a matrix quadrant, outside its
  rows: with that day, hour, list or priority (the card highlighted);
- on a list in the sidebar: in that list;
- elsewhere on the board: as a paste with no task selected.

Other text SHALL create nothing, with the notice "The dropped text holds no tasks". Text that equals the tasks cut or
copied in the plugin is still new text: it SHALL NOT move or end a pending cut. Text fields, the detail drawer and boards
that take no paste SHALL be left alone, and so SHALL files and links that are dragged.

#### Scenario: After a task
- **GIVEN** the list `Home` with the tasks `a` and `b`
- **WHEN** the user drags the lines `- [ ] x 📅 2026-12-09` and `  - [ ] y` from a note onto the row of `a`
- **THEN** a line is shown below `a`, then `Home` holds `a`, `x` with the subtask `y`, and `b`, the notice reads "Pasted 1 task", and one undo removes them

#### Scenario: On a card
- **WHEN** the user drops task lines on the 14:00 slot of "Schedule", on the list `Work` in the sidebar, or on the heading of a matrix quadrant
- **THEN** the tasks get the shown day and 14:00, are written to `Work`, or get the quadrant's priority

#### Scenario: Other text
- **GIVEN** the task `a` is cut
- **WHEN** the user drops the lines `milk` and `eggs` on the row of `b`
- **THEN** no task is created, the notice "The dropped text holds no tasks" is shown, and `a` is still cut

#### Scenario: Not taken
- **WHEN** the user drags a link over a task row, or text over the search field or "Statistics"
- **THEN** the view does not take it
