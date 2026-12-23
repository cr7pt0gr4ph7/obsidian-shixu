## MODIFIED Requirements

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search; `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around) and open it in the detail drawer, except in batch mode; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Space completes or reopens the
selected task; `F` starts focus on the selected open task, or pauses and resumes the session if that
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

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, close the detail drawer opened from the "What now?" screen, close the "What now?" screen (see
what-now "Leaving the screen"), leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
close the detail drawer (saving pending edits), leave batch mode, or clear the search and tag filter.
While the view is the active tab, Escape SHALL NOT make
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

#### Scenario: Escape closes the drawer before leaving batch mode
- **GIVEN** batch mode is on with two tasks selected and "Edit details" opened one of them in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the drawer closes and batch mode and the selection stay; a second Escape leaves batch mode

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

#### Scenario: Escape closes What now before anything on the board
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the "What now?" screen is shown
- **WHEN** the user presses Escape
- **THEN** the screen closes, and batch mode, the selection and the search are unchanged

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
appearance", and its name; for "My month": the month and year) and, depending on the section:
date navigation (see the boards), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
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

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows the "Undo" button, with its icon and label, between "Groups" and "Batch", with the tooltip "Undo (Ctrl+Z)"

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home`
- **WHEN** the user clicks the icon
- **THEN** "List appearance" opens for `Home`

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

### Requirement: Header stays on one line

Outside the phone layout the header SHALL stay on one line by collapsing controls, in this order,
as far as needed: first the "Report", sort, "Groups", "Undo", "Batch" and "What now?" buttons show only their icon, then
the day span buttons read "1", "3" and "7", then the `⋯` button appears with the full menu of
mobile "Mobile overflow menu" while "Report", sort, "Batch", "Groups", the "Hide completed", tags
and lists buttons, "Completed only" and "Undo" leave the header and only the
search box, the date navigation, the day span buttons, the layout switch, the icon-only "What now?"
button and `+` stay, and last the
header becomes the phone header (see mobile "Phone layout"). Each step keeps the earlier ones, and
the steps are undone as soon as the header fits without them. Collapsed buttons keep their label as
their tooltip.

#### Scenario: Narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header's full labels
- **THEN** "Report", the sort button, "Groups", "Undo", "Batch" and "What now?" show only their icons, before the day span buttons change

#### Scenario: Very narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header even with icon-only "Report", sort, "Groups", "Undo" and "Batch" buttons
- **THEN** the day span buttons read "1", "3" and "7"

#### Scenario: Menu button before the phone header
- **GIVEN** "My day" is shown in a pane too narrow for the header even with the first two steps, but wide enough for its search box, date navigation and day spans
- **THEN** the header shows ‹, "Today", ›, the day span buttons, the search box, `⋯`, the "What now?" icon and `+`, and no "Report", sort, "Batch", "Groups", "Hide completed", tags, lists or "Undo"
- **WHEN** the user opens `⋯`
- **THEN** it offers the same entries as on a phone, including the date navigation and the day spans

#### Scenario: Phone header when nothing else helps
- **GIVEN** "My day" is shown in a pane too narrow for the header even with all other steps
- **THEN** the header becomes the single-row phone header with search and `⋯` buttons

#### Scenario: Wider pane
- **GIVEN** the header is collapsed
- **WHEN** the pane becomes wide enough for the full labels
- **THEN** the header shows them again

#### Scenario: Sidebar resized
- **GIVEN** "My day" is shown with the sidebar beside the header
- **WHEN** the user drags the sidebar's border, narrowing or widening the header
- **THEN** the header takes or drops collapse steps for the width it has with the sidebar's new width while the border is dragged and after it is released, never wrapping onto a second line

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`);
"Show deadline-only tasks" (`calendar-clock`, only in "Unscheduled"; see unscheduled-board); and the
lists button (`folder`, like the icon before a row's list name; only in "My day", "My week" and "My month", whose rows name their
list; see task-rows "Tag and list visibility"). Each button's icon is blue while what it controls is
shown (completed tasks, tags, deadline-only tasks or list names) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide deadline-only tasks" / "Show deadline-only tasks", "Hide lists" /
"Show lists". "Memos" SHALL only show its own search box, "Goals" its search box, "Undo" while undo is
possible and "New goal" (see goals "Goals section"), and "Statistics" none of these controls. The "What now?" button
(see "Header") is shown in every section, also in "Memos", "Goals" and "Statistics".

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title and the "What now?" button

#### Scenario: Plus opens New task
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** the "New task" dialog opens

#### Scenario: Completed only in My month
- **WHEN** "My month" is shown
- **THEN** the header shows "Completed only" instead of "Hide completed"

#### Scenario: Hide completed button
- **GIVEN** completed tasks are shown
- **THEN** the "Hide completed" button shows a blue checked box with the tooltip "Hide completed"
- **WHEN** the user clicks it
- **THEN** completed tasks are hidden and it shows a gray empty box with the tooltip "Show completed"

#### Scenario: No lists button where rows name no list
- **WHEN** "All" is shown
- **THEN** the header shows the "Hide completed" and tags buttons, but no lists button

#### Scenario: Memos header
- **WHEN** "Memos" is shown
- **THEN** the header shows the memos' own search box, but no "Hide completed", tags or lists button and no `+` button for tasks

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
daily report") and the "What now?" button ("What now?"). The hotkey SHALL be written with the modifiers Ctrl, Alt and Shift in this order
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
- **THEN** "Cancel" in the confirmation, text prompt and "List appearance" dialogs has the tooltip "Cancel (Esc)"
- **AND** the confirming button of the confirmation and text prompt dialogs names Enter, e.g. "OK (Enter)" or "Delete (Enter)"

#### Scenario: Cmd on macOS
- **GIVEN** Obsidian runs on macOS
- **THEN** the "Create task" button of "New task" has the tooltip "Create task (Cmd+Enter)"

#### Scenario: User hotkey after the fixed key
- **GIVEN** the user bound Alt+N to "Quiet Tasks: New task in current section" and Ctrl+Shift+F to "Quiet Tasks: Search tasks"
- **THEN** the tooltip of the header's `+` button is "New task (N, Alt+N)" and the search box has the tooltip "Search (/, Ctrl+Shift+F)"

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
