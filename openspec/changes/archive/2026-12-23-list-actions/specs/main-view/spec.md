## MODIFIED Requirements

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
details", and its name and a `⋯` button with the list's menu, see task-lists "List menu"; for "My month": the month and year) and, depending on the section:
date navigation (see the boards) whose ‹ and › buttons are named by the period they go to ("Previous
day", "Next week"), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
"My month"), the sort button (not in "Schedule"), the "Groups" toggle ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"; see list-boards "Groups toggle"), the "Undo" button (while undo is possible), with its icon
(`undo-2`) and label, and last the "Batch" button (not in "My month" and "Schedule"). In every section
the header SHALL also show the "What now?" button (see what-now "Opening What now"): right before `+`
in the sections with tasks, right before "New goal" in "Goals", and last in the other sections. In the board layout of
"My day" and "My week" (see planning-boards "Planning board layouts") the header SHALL show neither
"Batch" nor "Groups".

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch, "Report" (daily report), the sort button, "Groups", "Batch", the search box, the "Hide completed", tags and lists buttons and `+`

#### Scenario: Names of the date buttons
- **WHEN** "My day", "My week", "My month" or "Schedule" is shown
- **THEN** the tooltips of ‹ and › are "Previous day" and "Next day", "Previous week" and "Next week", "Previous month" and "Next month", or "Previous day" and "Next day", respectively

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows the "Undo" button, with its icon and label, between "Groups" and "Batch", with the tooltip "Undo (Ctrl+Z)"

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home` and a `⋯` button
- **WHEN** the user clicks the icon
- **THEN** "List details" opens for `Home`

#### Scenario: Header of My month
- **GIVEN** the interface is English
- **WHEN** "My month" is shown for December 2026
- **THEN** the header title is "Dec 2026", followed by the date navigation, the report buttons, the sort button, "Groups", the search box, "Completed only", the tags and lists buttons and `+`, but no "Batch" button

#### Scenario: Header of All
- **WHEN** "All" is shown
- **THEN** the header shows the layout switch, the sort button, "Groups" and "Batch", and no date navigation or report buttons

#### Scenario: Header of Schedule
- **WHEN** "Schedule" is shown
- **THEN** the header shows neither the sort button nor "Batch"

#### Scenario: No Undo button without undo
- **GIVEN** nothing can be undone
- **THEN** the header shows no "Undo" button

#### Scenario: Header of My day in the board layout
- **WHEN** "My day" is shown in the board layout
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch reading "List", "Report", the sort button, the search box, the "Hide completed", tags and lists buttons and `+`, but no "Batch" and no "Groups"

#### Scenario: Header of My week
- **WHEN** "My week" is shown in the list layout
- **THEN** the header has ‹, "This week", ›, the layout switch reading "Board", the sort button, "Groups" and "Batch"
- **WHEN** the user clicks "Board"
- **THEN** the layout switch reads "List" and "Batch" and "Groups" are no longer shown

#### Scenario: Groups choice is kept
- **GIVEN** "Groups" is on in the list layout of "My week"
- **WHEN** the user switches to the board layout and back
- **THEN** "Groups" is still on

#### Scenario: What now button
- **WHEN** "My day" or "Matrix" is shown
- **THEN** the header shows the "What now?" button right before `+`, and "Statistics" shows it as its last button

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around; in the sidebar they move the focus, see sidebar "Sidebar by keyboard") and open it in the detail drawer, except in batch mode, and
stop once at a task that is shown in several places, at the first of them; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Space completes or reopens the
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

### Requirement: Menu buttons for context menus

Everything in the view that opens a menu on right-click (or long-press) SHALL also show a `⋯` button
that opens the same menu, so the menu can be found without guessing and reached without a right
mouse button. The button MAY be shown only on hover or focus where the item is one of many (sidebar
entries, task rows, timed tasks). A header MAY go without one when every entry of its menu is also a visible
button next to it, as on the column headers of "Recurring", whose menu holds only "New task" (`+`).
The headers of day cards, of the days of "My month" and of matrix quadrants SHALL show a `⋯` button,
since their menu also holds "Paste" (see task-clipboard "Clipboard controls"); the narrow day headings of the
timeline show theirs on hover or focus. On phones, where long-press is the gesture, row buttons MAY be hidden.

#### Scenario: Items with a menu button
- **THEN** the title of a list's page, sidebar lists and tags, task rows (those of goal cards included), the rows of subtasks and links in the drawer, the rows of "Recently deleted", the chips, bars and events of the timeline and of "Schedule", list sections of "All" and "Unscheduled", Kanban column headers, day cards, the days of "My month" and matrix quadrants each have a `⋯` button that opens their menu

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

### Requirement: Shortcuts in tooltips

Every button or other control in the plugin's interface that has a keyboard shortcut SHALL name the
shortcut in its tooltip, in parentheses after the tooltip's text, e.g. "Create task (Ctrl+Enter)".
Ctrl SHALL read Cmd on macOS. A control whose shortcut only works while focus is in its group (such
as the number keys of pill groups) SHALL name it too. Menu items, which have no tooltips, are exempt.

A header control whose action is also a command SHALL in addition name the first hotkey the user
bound to that command in Obsidian's Hotkeys settings, after the fixed key and separated by a comma,
or alone if the control has no fixed key: the `+` button ("New task in current section"), the search
box and the phone layout's search button ("Search tasks"), the "Undo" button ("Undo last change"),
the "Batch" button ("Toggle batch mode"), the "Hide completed" toggle ("Toggle hide completed"), the
layout switch of "All", "My day" and "My week" ("Switch between list and board layout"), the "Report" button of "My day" ("Copy
daily report") and the "What now?" button ("What now?"). The "Undo" button of the sections without tasks SHALL name its hotkey as well. In
"Memos", "Goals", "Recently deleted" and "Activity" the search box SHALL name only `/`, since "Search
tasks" leaves these sections for "All". The hotkey SHALL be written with the modifiers Ctrl, Alt and Shift in this order
before the key, joined by "+". A hotkey changed in the settings SHALL be named the next time the
user returns to the view, or moves the pointer or the focus into the header. If Obsidian does not
make the user's hotkeys available, only the fixed keys SHALL be named.

#### Scenario: Header plus names N
- **THEN** the tooltip of the header's `+` button is "New task (N)"

#### Scenario: Header and board controls
- **GIVEN** the user just completed the task `a`
- **THEN** the "Undo" button's tooltip is "Undo (Ctrl+Z)" and the search box and the phone layout's search button have the tooltip "Search (/)"
- **AND** in batch mode the "Exit batch" button has the tooltip "Exit batch (Esc)"
- **AND** in a zoomed matrix quadrant the zoom button has the tooltip "Back to 2×2 (Esc)"
- **AND** in "Memos" the "Preview" button has the tooltip "Preview (Ctrl+E)", and "Edit (Ctrl+E)" while the preview is shown

#### Scenario: Dialog buttons
- **THEN** "Cancel" in the confirmation, text prompt and "List details" dialogs has the tooltip "Cancel (Esc)"
- **AND** the confirming button of the confirmation and text prompt dialogs names Enter, e.g. "OK (Enter)" or "Delete (Enter)"

#### Scenario: Cmd on macOS
- **GIVEN** Obsidian runs on macOS
- **THEN** the "Create task" button of "New task" has the tooltip "Create task (Cmd+Enter)"

#### Scenario: User hotkey after the fixed key
- **GIVEN** the user bound Alt+N to "Quiet Tasks: New task in current section" and Ctrl+Shift+F to "Quiet Tasks: Search tasks"
- **THEN** the tooltip of the header's `+` button is "New task (N, Alt+N)" and the search box has the tooltip "Search (/, Ctrl+Shift+F)"

#### Scenario: Search box in the other sections
- **GIVEN** the user bound Ctrl+Shift+F to "Quiet Tasks: Search tasks"
- **THEN** the search box has the tooltip "Search (/)" in "Memos", "Goals", "Recently deleted" and "Activity"

#### Scenario: User hotkey on a control without a fixed key
- **GIVEN** the user bound Alt+B to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Alt+B)"
- **AND** the "Hide completed" toggle, whose command has no hotkey, names no hotkey

#### Scenario: Layout switch, Hide completed and the daily report
- **GIVEN** the user bound Alt+L to "Quiet Tasks: Switch between list and board layout", Alt+H to "Quiet Tasks: Toggle hide completed" and Alt+R to "Quiet Tasks: Copy daily report"
- **THEN** in "All" the layout switch has the tooltip "Switch between list and board (Alt+L)" and the "Hide completed" toggle "Show completed (Alt+H)" or "Hide completed (Alt+H)"
- **AND** in "My day" the "Report" button has the tooltip "Copy daily report (Alt+R)"

#### Scenario: Exit batch names both
- **GIVEN** the user bound Alt+B to "Quiet Tasks: Toggle batch mode" and batch mode is on
- **THEN** the "Exit batch" button has the tooltip "Exit batch (Esc, Alt+B)"

#### Scenario: Undo with a user hotkey
- **GIVEN** the user bound Alt+U to "Quiet Tasks: Undo last change" and just completed the task `a`
- **THEN** the "Undo" button's tooltip is "Undo (Ctrl+Z, Alt+U)"

#### Scenario: Several hotkeys
- **GIVEN** the user bound Alt+B and then F6 to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Alt+B)"

#### Scenario: User hotkey on macOS
- **GIVEN** Obsidian runs on macOS and the user bound Cmd+Shift+B to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Cmd+Shift+B)"

#### Scenario: Changed hotkey
- **GIVEN** the "Batch" button's tooltip is "Batch (Alt+B)"
- **WHEN** the user removes the hotkey in Obsidian's Hotkeys settings, closes the settings and moves the pointer over the header
- **THEN** the "Batch" button names no hotkey
- **AND** a hotkey changed while another tab was active is named once the view is the active tab again

#### Scenario: Month report names no hotkey
- **GIVEN** the user bound Alt+M to "Quiet Tasks: Copy monthly report"
- **THEN** the "Report" button of "My month" names no hotkey

#### Scenario: Hotkeys not available
- **GIVEN** Obsidian does not make the user's hotkeys available to the plugin
- **THEN** the tooltip of the header's `+` button is "New task (N)", the "Batch" button names no hotkey and "Exit batch" has the tooltip "Exit batch (Esc)"

#### Scenario: What now button names its key and hotkey
- **GIVEN** the user bound Alt+W to "Quiet Tasks: What now?"
- **WHEN** the user hovers the "What now?" button
- **THEN** its tooltip reads "What now? (W, Alt+W)"
