## MODIFIED Requirements

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓` select the previous/next
visible task (wrapping around) and open it in the detail drawer; Space completes or reopens the
selected task; Ctrl/Cmd+Z undoes. Keys typed with an input method editor SHALL be ignored.

#### Scenario: Select the next task
- **WHEN** the user presses `↓` with no task selected
- **THEN** the first visible task is opened in the detail drawer

#### Scenario: New task with N
- **GIVEN** the view has focus and "My day" is shown
- **WHEN** the user presses `N`
- **THEN** "New task" opens with today's date

#### Scenario: Wrap around
- **GIVEN** the last visible task is selected
- **WHEN** the user presses `↓`
- **THEN** the first visible task is selected and opened in the detail drawer
- **WHEN** the user presses `↑`
- **THEN** the last visible task is selected again

#### Scenario: Complete with Space
- **GIVEN** an open task is selected
- **WHEN** the user presses Space
- **THEN** the task is completed
- **WHEN** the user presses Space again
- **THEN** the task is open again

#### Scenario: Undo with Ctrl+Z
- **GIVEN** the user just deleted a task
- **WHEN** the user presses Ctrl+Z (Cmd+Z on macOS)
- **THEN** the task is restored

#### Scenario: Keys in a text field
- **GIVEN** the search box has focus
- **WHEN** the user types `n`
- **THEN** the letter is entered in the search box and "New task" does not open

#### Scenario: Input method editor
- **GIVEN** the user is composing text with an input method editor
- **WHEN** a key such as Space or `N` is used to compose
- **THEN** the plugin does not handle it as a shortcut

#### Scenario: Add task field with Shift+N
- **GIVEN** the view has focus and "My day" is shown
- **WHEN** the user presses Shift+`N`
- **THEN** the "Add task" field of today's card opens and "New task" does not open

#### Scenario: Shift+N without an Add task line
- **GIVEN** "Matrix" is shown
- **WHEN** the user presses Shift+`N`
- **THEN** nothing happens
