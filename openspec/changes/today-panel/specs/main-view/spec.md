## MODIFIED Requirements

### Requirement: Opening the view

The plugin SHALL add a ribbon icon and the command "Open task panel" that open the Shixu view, and
commands that open it on a given section: "Open My day", "Open All tasks", "Open Eisenhower
matrix", "Open My week", "Open My month", "Open schedule timeline" and "Open statistics & review".
Only one Shixu view SHALL exist: if one is open it SHALL be revealed, otherwise a new tab SHALL be opened. The view SHALL become the
active, focused tab, so that keys such as Escape act on it.

The Today panel (see today-panel) is not a Shixu view: it MAY be open at the same time, and opening
the Shixu view SHALL leave it as it is. A right-click on the ribbon icon SHALL open a menu with
"Open task panel" and "Open Today panel".

#### Scenario: Open a section by command
- **GIVEN** the Shixu view is open on "My day" in a background tab
- **WHEN** the user runs "Open Eisenhower matrix"
- **THEN** the same tab comes to the front, becomes active and shows the matrix

#### Scenario: Open from the ribbon
- **GIVEN** no Shixu view is open
- **WHEN** the user clicks the plugin's ribbon icon or runs "Open task panel"
- **THEN** the Shixu view opens in a new tab, which becomes the active, focused tab

#### Scenario: Section commands
- **WHEN** the user runs "Open My day", "Open All tasks", "Open Eisenhower matrix", "Open My week", "Open My month", "Open schedule timeline" or "Open statistics & review"
- **THEN** the Shixu view shows "My day", "All", "Matrix", "My week", "My month", "Schedule" or "Statistics", respectively

#### Scenario: Only one view
- **GIVEN** the Shixu view is open in a tab
- **WHEN** the user clicks the ribbon icon
- **THEN** that tab is revealed and no second Shixu view is opened

#### Scenario: Escape acts on the opened view
- **GIVEN** the user opened the Shixu view by a command and the search box holds `invoice`
- **WHEN** the user presses Escape
- **THEN** the search is cleared and Obsidian does not switch to another tab

#### Scenario: Ribbon menu
- **WHEN** the user right-clicks the plugin's ribbon icon
- **THEN** a menu offers "Open task panel" and "Open Today panel"

#### Scenario: View and Today panel together
- **GIVEN** the Today panel is open in the right sidebar
- **WHEN** the user clicks the ribbon icon
- **THEN** the Shixu view opens in a tab and the Today panel stays open
