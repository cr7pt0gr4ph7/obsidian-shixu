## ADDED Requirements

### Requirement: Header mode menus

The header buttons that cycle through modes (the layout button, the grouping button and the sort
button) SHALL go to the next mode on a click and SHALL offer all their modes in a menu, with the
current one ticked, when the mouse button is held on them for half a second, on a long press on a
touch device and on a right-click. Choosing a mode in the menu SHALL switch to it directly; the
click that ends a long press SHALL NOT cycle. The tooltip of the layout and the grouping button
SHALL name the current mode and say so.

#### Scenario: Hold the layout button
- **GIVEN** "All" is shown in the List layout
- **WHEN** the user holds the mouse button on the layout button
- **THEN** a menu offers "List", "Board" and "Matrix" with "List" ticked, and the layout is still List
- **WHEN** the user chooses "Matrix"
- **THEN** the Matrix layout is shown

#### Scenario: Hold the other mode buttons
- **WHEN** the user holds the grouping button of "All", the sort button and the layout button of "My week"
- **THEN** they offer "By status" and "By list", "Priority first", "Date first" and "Manual", and "List" and "Board"

## MODIFIED Requirements

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring",
"Waiting for"; on by default) and planning boards ("My day", "My week"; on by default). While a search query is
entered, the list boards, "Unscheduled" and "Matrix" SHALL show completed and failed tasks
regardless, in the "Completed (n)" group where the board has one (see list-boards "Expanding the completed
group"); a tag filter or quick filter SHALL NOT have this effect. On a board grouped by
status the control SHALL NOT be shown and SHALL have no effect (see list-boards "Status groups").

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

#### Scenario: Failed tasks are hidden too
- **GIVEN** "Hide completed" is on in "All"
- **THEN** neither completed tasks nor failed tasks such as `- [-] Call back` are shown

#### Scenario: On by default
- **GIVEN** a new installation
- **THEN** "Hide completed" is on in the task boards and in "My day" and "My week"

#### Scenario: Shared within a group
- **WHEN** the user turns "Hide completed" off in "My day"
- **THEN** "My week" shows completed tasks too, and "All" still hides them

#### Scenario: Search in Matrix and Unscheduled
- **GIVEN** "Hide completed" is on
- **WHEN** the user searches for `invoice` in "Matrix" or "Unscheduled"
- **THEN** completed and failed tasks mentioning "invoice" are shown

#### Scenario: Quick filter does not show completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user picks the quick filter "Important"
- **THEN** only open important tasks are shown

#### Scenario: Not when grouped by status
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the list `Home` is shown as a board grouped by status
- **THEN** the header has no "Hide completed" control
- **WHEN** the user switches `Home` to "By list"
- **THEN** the control is shown again and is on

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
layout switch of "All", lists, "My day" and "My week" ("Switch to the next layout"), the "Report" button of "My day" ("Copy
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
- **GIVEN** the user bound Alt+L to "Quiet Tasks: Switch to the next layout", Alt+H to "Quiet Tasks: Toggle hide completed" and Alt+R to "Quiet Tasks: Copy daily report"
- **THEN** in "All" the layout switch has the tooltip "Layout: List. Click for the next layout, hold to choose one (Alt+L)" and the "Hide completed" toggle "Show completed (Alt+H)" or "Hide completed (Alt+H)"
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
