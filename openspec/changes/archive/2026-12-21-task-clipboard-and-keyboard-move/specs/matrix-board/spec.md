## ADDED Requirements

### Requirement: Changing priority with the keyboard

In "Matrix", with a top-level task selected, a press of Alt+↓ SHALL move it to the next quadrant in
the order Ⅰ, Ⅱ, Ⅲ, Ⅳ and a press of Alt+↑ to the previous one, setting its important and urgent
flags and showing the notice of a drop on that quadrant (see "Changing priority by drag and drop").
The task SHALL stay selected. Nothing SHALL change in quadrant Ⅳ with Alt+↓ and in quadrant Ⅰ with
Alt+↑, and while the key is held down the task SHALL move one quadrant only. In batch mode the
selected tasks SHALL each move to the next or previous quadrant, as one undo step, with batch mode
and the selection kept. The sort mode SHALL NOT change. A selected subtask SHALL be moved among its
siblings instead (see task-operations "Keyboard moves of subtasks").

#### Scenario: To the next quadrant
- **GIVEN** the task `- [ ] a [important::yes] [urgent::yes]` is selected in "Matrix"
- **WHEN** the user presses Alt+↓
- **THEN** the line is saved as `- [ ] a [important::yes]`, a is shown in quadrant Ⅱ, still selected, and a notice is shown

#### Scenario: Through all quadrants
- **GIVEN** a task of quadrant Ⅱ is selected
- **WHEN** the user presses Alt+↓ twice, releasing the key in between
- **THEN** the task is urgent and not important after the first press, and has neither flag after the second

#### Scenario: Back up
- **GIVEN** the task `- [ ] a` is selected in quadrant Ⅳ
- **WHEN** the user presses Alt+↑
- **THEN** the line is saved as `- [ ] a [urgent::yes]`

#### Scenario: Last quadrant
- **GIVEN** a task of quadrant Ⅳ is selected
- **WHEN** the user presses Alt+↓
- **THEN** nothing changes

#### Scenario: Held key
- **GIVEN** a task of quadrant Ⅰ is selected
- **WHEN** the user holds Alt+↓ down
- **THEN** the task is in quadrant Ⅱ and stays there

#### Scenario: Sort mode kept
- **GIVEN** the sort mode is "Priority first"
- **WHEN** the user moves a task to another quadrant with Alt+↓
- **THEN** the sort mode is still "Priority first"

#### Scenario: Batch selection
- **GIVEN** batch mode is on with a task of quadrant Ⅰ and a task of quadrant Ⅲ selected
- **WHEN** the user presses Alt+↓ and then undoes once
- **THEN** after the key press the tasks are in quadrants Ⅱ and Ⅳ with batch mode on, and after the undo both have their previous flags
