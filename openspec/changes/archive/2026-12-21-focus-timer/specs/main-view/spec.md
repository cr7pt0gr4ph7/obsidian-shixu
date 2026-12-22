## ADDED Requirements

### Requirement: Focus chip in the header

While a focus session or break exists, the view SHALL show a chip right below the header in every
section, outside the header row so that the header's collapse steps (see "Header stays on one line")
do not change, with the same time and title as the status bar item (see focus-timer "Status bar
item") and buttons for "Pause" or "Resume" and "Stop" ("Skip break" during a break, "Start break"
while a break waits to be started, "While you were away…" while a session waits for that dialog).
Clicking the title SHALL open the focused task in the detail drawer. Only the chip SHALL change every
second. The buttons SHALL name their shortcut in the tooltip where one exists.

#### Scenario: Chip of a running session
- **GIVEN** a countdown for `Write report` has 18 minutes and 42 seconds left
- **WHEN** the user switches from "My day" to "Matrix"
- **THEN** the header of both shows `18:42 · Write report` with "Pause" and "Stop"

#### Scenario: Open the focused task
- **WHEN** the user clicks the title in the chip
- **THEN** the focused task is shown in the detail drawer

#### Scenario: Pause from the chip
- **WHEN** the user clicks "Pause" in the chip
- **THEN** the session is paused and the button reads "Resume"

#### Scenario: No chip while idle
- **GIVEN** no session or break exists
- **THEN** the header shows no chip

## MODIFIED Requirements

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around) and open it in the detail drawer, except in batch mode; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Space completes or reopens the
selected task; `F` starts focus on the selected open task, or pauses and resumes the session if that
task is the focused one (see focus-timer "Starting focus"); Ctrl/Cmd+X, C and V cut, copy and paste tasks (see task-clipboard); Ctrl/Cmd+Z undoes. While the view is the active tab and no element has the focus (after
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
