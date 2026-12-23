## MODIFIED Requirements

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around) and open it in the detail drawer; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Space completes or reopens the
selected task; Ctrl/Cmd+X, C and V cut, copy and paste tasks (see task-clipboard); Ctrl/Cmd+Z undoes. While the view is the active tab and no element has the focus (after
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

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
leave batch mode, close the detail drawer (saving pending
edits), or clear the search and tag filter. While the view is the active tab, Escape SHALL NOT make
Obsidian switch to another tab.

#### Scenario: Escape closes the drawer
- **GIVEN** a task is open in the detail drawer and no field has focus
- **WHEN** the user presses Escape
- **THEN** pending edits are saved, the drawer closes and the Quiet Tasks tab stays active

#### Scenario: Escape in a field
- **GIVEN** the search box has focus
- **WHEN** the user presses Escape
- **THEN** the search box loses focus and nothing else changes

#### Scenario: Escape leaves the zoomed quadrant first
- **GIVEN** quadrant Ⅱ is zoomed, batch mode is on and a search is entered
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown, and batch mode and the search are unchanged

#### Scenario: Escape leaves batch mode
- **GIVEN** no field has focus, batch mode is on with two tasks selected and a search is entered
- **WHEN** the user presses Escape
- **THEN** batch mode ends, the selection is cleared and the search is unchanged

#### Scenario: Escape clears the filters
- **GIVEN** no field has focus, the drawer is closed, the search holds `invoice` and the tag `#billing` is active
- **WHEN** the user presses Escape
- **THEN** the search and the tag filter are cleared

#### Scenario: Escape cancels a cut first
- **GIVEN** no field has focus, the user cut the task a, and another task is open in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the row of a is no longer dimmed, a stays in its list and the drawer stays open
- **WHEN** the user presses Escape again
- **THEN** the drawer closes

### Requirement: Menu buttons for context menus

Everything in the view that opens a menu on right-click (or long-press) SHALL also show a `⋯` button
that opens the same menu, so the menu can be found without guessing and reached without a right
mouse button. The button MAY be shown only on hover or focus where the item is one of many (sidebar
entries, task rows). A header MAY go without one when every entry of its menu is also a visible
button next to it, as on the column headers of "Recurring", whose menu holds only "New task" (`+`).
The headers of day cards, of the days of "My month" and of matrix quadrants SHALL show a `⋯` button,
since their menu also holds "Paste" (see task-clipboard "Clipboard controls"). On phones, where long-press is the gesture, row buttons MAY be hidden.

#### Scenario: Items with a menu button
- **THEN** sidebar lists and tags, task rows, list sections of "All" and "Unscheduled", Kanban column headers, day cards, the days of "My month" and matrix quadrants each have a `⋯` button that opens their menu

#### Scenario: Section header whose menu repeats its buttons
- **GIVEN** the "Daily" column of "Recurring"
- **THEN** its header shows a `+` button and no `⋯` button, and right-clicking it offers "New task"

#### Scenario: Menu button of a day card
- **GIVEN** a day card in "My week" with manually ordered tasks
- **THEN** its header shows the `+`, "Reset manual order" and `⋯` buttons
- **WHEN** the user clicks `⋯`, or right-clicks the header
- **THEN** the menu offers "New task", "Reset manual order" and "Paste"

#### Scenario: Menu button of a quadrant
- **WHEN** the user clicks the `⋯` button of quadrant Ⅱ
- **THEN** the menu offers "New task" and "Paste"
