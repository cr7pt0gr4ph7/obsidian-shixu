## MODIFIED Requirements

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
layout switch ("Switch between list and board layout") and the "Report" button of "My day" ("Copy
daily report"). The hotkey SHALL be written with the modifiers Ctrl, Alt and Shift in this order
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
