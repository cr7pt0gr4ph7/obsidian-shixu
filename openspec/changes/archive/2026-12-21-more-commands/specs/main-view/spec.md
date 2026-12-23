## MODIFIED Requirements

### Requirement: Opening the view

The plugin SHALL add a ribbon icon and the command "Open task panel" that open the Quiet Tasks view, and
commands that open it on a given section: "Open My day", "Open All tasks", "Open Eisenhower
matrix", "Open My week", "Open My month", "Open schedule timeline", "Open statistics & review",
"Open Unscheduled", "Open Recurring" and "Open Memos".
Only one Quiet Tasks view SHALL exist: if one is open it SHALL be revealed, otherwise a new tab SHALL be opened. The view SHALL become the
active, focused tab, so that keys such as Escape act on it.

#### Scenario: Open a section by command
- **GIVEN** the Quiet Tasks view is open on "My day" in a background tab
- **WHEN** the user runs "Open Eisenhower matrix"
- **THEN** the same tab comes to the front, becomes active and shows the matrix

#### Scenario: Open from the ribbon
- **GIVEN** no Quiet Tasks view is open
- **WHEN** the user clicks the plugin's ribbon icon or runs "Open task panel"
- **THEN** the Quiet Tasks view opens in a new tab, which becomes the active, focused tab

#### Scenario: Section commands
- **WHEN** the user runs "Open My day", "Open All tasks", "Open Eisenhower matrix", "Open My week", "Open My month", "Open schedule timeline" or "Open statistics & review"
- **THEN** the Quiet Tasks view shows "My day", "All", "Matrix", "My week", "My month", "Schedule" or "Statistics", respectively

#### Scenario: Commands for Unscheduled, Recurring and Memos
- **WHEN** the user runs "Open Unscheduled", "Open Recurring" or "Open Memos"
- **THEN** the Quiet Tasks view shows "Unscheduled", "Recurring" or "Memos", respectively

#### Scenario: Only one view
- **GIVEN** the Quiet Tasks view is open in a tab
- **WHEN** the user clicks the ribbon icon
- **THEN** that tab is revealed and no second Quiet Tasks view is opened

#### Scenario: Escape acts on the opened view
- **GIVEN** the user opened the Quiet Tasks view by a command and the search box holds `invoice`
- **WHEN** the user presses Escape
- **THEN** the search is cleared and Obsidian does not switch to another tab
