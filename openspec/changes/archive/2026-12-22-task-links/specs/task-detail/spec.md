## ADDED Requirements

### Requirement: Menu of a subtask row

Right-clicking a subtask row in the drawer SHALL save a title being edited in it and open the task menu
of the subtask (see task-rows "Task menu").

#### Scenario: Right-click a subtask
- **GIVEN** the user changed the title of the subtask `A` to `A2` without leaving the field
- **WHEN** the user right-clicks its row
- **THEN** the subtask is saved as `A2` and its task menu opens, with "Convert to link"

## MODIFIED Requirements

### Requirement: Subtasks in the drawer

The drawer SHALL list the task's subtasks (open first, completed ones behind a "Completed subtasks
(n)" toggle) with a checkbox (complete/reopen), an editable title (saved when leaving; empty reverts)
and a `×` button (delete). An input at the end SHALL add a subtask on Enter, with quick-add parsing,
and keep focus for the next one. A count `done/total` SHALL be shown in the heading. The task's links
SHALL stand among the open subtasks (see `task-links`).

#### Scenario: Add several subtasks
- **WHEN** the user types `Buy paint`, presses Enter, types `Paint wall` and presses Enter
- **THEN** both subtasks are added and the input still has focus

#### Scenario: Completed subtasks toggle
- **GIVEN** a task with the open subtask `A` and the completed subtasks `B` and `C`
- **WHEN** it is opened in the drawer
- **THEN** the heading shows `2/3`, `A` is listed and "Completed subtasks (2)" hides `B` and `C`
- **WHEN** the user clicks "Completed subtasks (2)"
- **THEN** `B` and `C` are shown

#### Scenario: Complete a subtask
- **WHEN** the user ticks the checkbox of the subtask `A`
- **THEN** `A` is completed, and ticking it again reopens it

#### Scenario: Rename and revert a subtask
- **WHEN** the user changes the subtask title `A` to `A2` and leaves it
- **THEN** the subtask is saved as `A2`
- **WHEN** the user clears the title and leaves it
- **THEN** the subtask is titled `A2` again

#### Scenario: Delete a subtask
- **WHEN** the user clicks `×` on the subtask `A`
- **THEN** `A` is deleted

#### Scenario: Quick-add parsing in subtasks
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds the subtask `Call shop tomorrow`
- **THEN** the subtask `Call shop` is added with the date 2026-12-06

### Requirement: Collapsible subtasks section

The "Subtasks & Links" heading SHALL be followed by a small chevron; clicking the heading or the chevron
SHALL collapse or expand the subtasks, the links, the "Completed subtasks (n)" toggle and the add input. The
`done/total` count and the number of links SHALL stay visible while the section is collapsed. When the
drawer opens for a task, the section SHALL be collapsed if the task has no subtasks and no links, and
expanded otherwise.

While the heading has the focus, typing a character (any key that types text, Space excluded, without
Ctrl/Cmd) SHALL expand the section, move the focus to the subtask input and put the character at the
end of its text. Enter and Space SHALL still toggle the section, Tab and Shift+Tab SHALL move the
focus on, and Ctrl/Cmd+Enter SHALL keep its meaning in the drawer.

#### Scenario: Task without subtasks
- **WHEN** a task without subtasks is opened in the drawer
- **THEN** the "Subtasks & Links" section is collapsed
- **WHEN** the user clicks "Subtasks & Links"
- **THEN** the add input is shown

#### Scenario: Task with only links
- **WHEN** a task without subtasks but with a link is opened in the drawer
- **THEN** the "Subtasks & Links" section is expanded

#### Scenario: Collapse a task's subtasks
- **GIVEN** a task with the open subtask `A` and the completed subtask `B`, opened in the drawer
- **THEN** the section is expanded
- **WHEN** the user clicks the chevron after "Subtasks & Links"
- **THEN** `A` and the "Completed subtasks (1)" toggle are hidden and the heading still shows `1/2`

#### Scenario: Type on the heading
- **GIVEN** a task without subtasks is open in the drawer and the "Subtasks & Links" heading has the focus
- **WHEN** the user types `x`
- **THEN** the section is expanded, the subtask input has the focus and holds `x`, and no subtask is added yet
