## ADDED Requirements

### Requirement: Today panel and status bar settings

The settings tab SHALL offer a group "Today panel and status bar" with "Show today's progress in the
status bar" (a toggle, on by default) and "Click on the status bar item" (a dropdown with "Today
panel", the default, and "My day"). Both SHALL be saved immediately and take effect without a
restart. On phones, which have no status bar, the group SHALL say so and both settings SHALL be
disabled. The day span chosen in the Today panel SHALL be saved as a view preference of its own.

#### Scenario: Group in the settings tab
- **WHEN** the user opens the plugin's settings tab on the desktop
- **THEN** "Today panel and status bar" offers the toggle "Show today's progress in the status bar", turned on, and the dropdown "Click on the status bar item" with "Today panel" selected and "My day" as the other choice

#### Scenario: Click action saved
- **WHEN** the user sets "Click on the status bar item" to "My day" and restarts Obsidian
- **THEN** a click on the status bar item opens "My day"

#### Scenario: Panel day span survives a restart
- **GIVEN** the user chose "3 days" in the Today panel
- **WHEN** Obsidian restarts
- **THEN** the Today panel shows 3 days

#### Scenario: Phones
- **WHEN** the user opens the plugin's settings tab on a phone
- **THEN** both settings are disabled and a note says that phones have no status bar
