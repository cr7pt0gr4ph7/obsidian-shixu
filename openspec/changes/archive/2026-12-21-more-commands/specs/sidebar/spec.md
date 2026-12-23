## ADDED Requirements

### Requirement: Hiding the sidebar

In the desktop layout the command "Toggle sidebar" SHALL hide the sidebar, giving its width to the
board, and show it again. While the sidebar is hidden, a narrow handle at the left edge of the view
with the tooltip "Show sidebar" SHALL show it again when clicked. The plugin SHALL remember whether
the sidebar is hidden across restarts. In the phone layout the command SHALL instead open or close
the sidebar drawer, and the remembered state SHALL have no effect.

#### Scenario: Hide and show on desktop
- **GIVEN** the Quiet Tasks view is the active tab in the desktop layout
- **WHEN** the user runs "Toggle sidebar"
- **THEN** the sidebar is hidden and the board uses the full width
- **WHEN** the user runs "Toggle sidebar" again
- **THEN** the sidebar is shown with its previous width

#### Scenario: Show from the edge handle
- **GIVEN** the sidebar is hidden
- **WHEN** the user clicks the handle at the left edge of the view
- **THEN** the sidebar is shown

#### Scenario: Remembered
- **GIVEN** the user hid the sidebar
- **WHEN** Obsidian restarts and the user opens the view
- **THEN** the sidebar is hidden

#### Scenario: Phone layout
- **GIVEN** the view is 400 pixels wide and the sidebar drawer is closed
- **WHEN** the user runs "Toggle sidebar"
- **THEN** the drawer opens
- **WHEN** the user runs "Toggle sidebar" again
- **THEN** the drawer closes

#### Scenario: Hidden state does not affect the phone layout
- **GIVEN** the user hid the sidebar in the desktop layout
- **WHEN** the view becomes 400 pixels wide
- **THEN** the phone header's menu button opens the drawer as usual and no edge handle is shown
