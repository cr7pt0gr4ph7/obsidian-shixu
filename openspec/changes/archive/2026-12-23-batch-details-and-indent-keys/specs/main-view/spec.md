## MODIFIED Requirements

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around; in the sidebar they move the focus, see sidebar "Sidebar by keyboard") and open it in the detail drawer, except in batch mode, and
stop once at a task that is shown in several places, at the first of them; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Alt+`→`/`←` make it a subtask of
the task above and a top-level task again (see task-operations "Indenting tasks with the keyboard"); Space completes or reopens the
selected task, except on a focused button or another control that uses the key itself; `F` starts focus on the selected open task, or pauses and resumes the session if that
task is the focused one (see focus-timer "Starting focus"); `W` opens "What now?" (see what-now "Opening What now"); Ctrl/Cmd+X, C and V cut, copy and paste tasks (see task-clipboard); Ctrl/Cmd+Z undoes. While the view is the active tab and no element has the focus (after
opening it by a command, or when the focused element went away, e.g. the checkbox of a task that
completing it hid), the plugin SHALL handle these keys as well. Keys typed with an input method editor
SHALL be ignored.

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

#### Scenario: Task shown on several days
- **GIVEN** "My day" shows a task on today's and on tomorrow's card, followed by other tasks of tomorrow
- **WHEN** the user presses `↓` repeatedly
- **THEN** each task is selected once, down to the last one, before the first is selected again

#### Scenario: Space on the day progress bar
- **GIVEN** an open task is selected and today's progress bar in "My day" has the focus
- **WHEN** the user presses Space
- **THEN** the list of completed tasks is shown and the selected task stays open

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

#### Scenario: Undo right after completing from the checkbox
- **GIVEN** the user opened "My day" with the "Open my day" command and completed a task by clicking its
  checkbox, which hides the task
- **WHEN** the user presses Ctrl+Z (Cmd+Z on macOS) without clicking anywhere first
- **THEN** the task is open again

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

#### Scenario: Alt with an arrow key does not select
- **GIVEN** the sort mode is "Manual", the list `Home` shows a, b, c and a is selected
- **WHEN** the user presses Alt+`↓`
- **THEN** a is still the selected task and is shown below b

#### Scenario: Start focus with F
- **GIVEN** the open task `Write report` is selected and no focus session is running
- **WHEN** the user presses `F`
- **THEN** a focus session runs for `Write report`

#### Scenario: Pause with F
- **GIVEN** a focus session runs for the selected task
- **WHEN** the user presses `F`
- **THEN** the session is paused
- **WHEN** the user presses `F` again
- **THEN** the session runs again

#### Scenario: F on a completed task
- **GIVEN** a completed task is selected
- **WHEN** the user presses `F`
- **THEN** nothing happens

#### Scenario: What now with W
- **GIVEN** the view has focus and "Matrix" is shown
- **WHEN** the user presses `W`
- **THEN** the "What now?" screen is shown
