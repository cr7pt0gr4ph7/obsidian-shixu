## ADDED Requirements

### Requirement: Usage hint settings

The settings tab SHALL end "General" with "Show usage hints", with a description, as a toggle (on by
default) and, in the same row, a "Reset hints" button. Turning the toggle off SHALL close a shown hint
and show no more hints until it is turned on again. "Reset hints" SHALL open a confirmation dialog
"Reset hints?" with the message "Hints you dismissed or turned off will be shown again when they
apply." and the buttons "Cancel" and "Reset". Confirming SHALL make every hint enabled and never shown
again, as in a new installation, without changing the toggle; cancelling SHALL change nothing.
Changes SHALL be saved immediately.

#### Scenario: Hint settings row
- **WHEN** the user opens the plugin's settings tab of a new installation
- **THEN** the last row of "General" is "Show usage hints", with a description, turned on, and a "Reset hints" button next to the toggle

#### Scenario: Turning hints off
- **GIVEN** a hint is shown in the view
- **WHEN** the user turns "Show usage hints" off
- **THEN** the card closes, no hint is shown afterwards, and the toggle is still off after a restart

#### Scenario: Reset after confirmation
- **GIVEN** the user chose "Don't show again" on the batch actions hint
- **WHEN** the user clicks "Reset hints" and confirms with "Reset"
- **THEN** the batch actions hint is shown again the next time its pattern happens

#### Scenario: Cancelled reset
- **GIVEN** the user chose "Don't show again" on the batch actions hint
- **WHEN** the user clicks "Reset hints" and then "Cancel"
- **THEN** the batch actions hint stays off

#### Scenario: Reset keeps the toggle
- **GIVEN** "Show usage hints" is off
- **WHEN** the user resets the hints
- **THEN** "Show usage hints" is still off

## MODIFIED Requirements

### Requirement: General settings

The settings tab SHALL offer under "General": "Language" (the interface language, see localization),
"Default view" (the section shown when the view opens), "Task folder", "Memo folder", "Default sort
order" ("Priority first", "Date first", "Manual"), "Auto-postpone overdue tasks" (on by default) and
"Show usage hints" (see "Usage hint settings").
Changes SHALL be saved immediately; a changed sort order SHALL update an open view.

#### Scenario: Change the default view
- **WHEN** the user sets "Default view" to "My week" and reopens the view
- **THEN** "My week" is shown

#### Scenario: General section
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" offers "Language", "Default view", "Task folder", "Memo folder", "Default sort order" with "Priority first", "Date first" and "Manual", "Auto-postpone overdue tasks" and "Show usage hints"

#### Scenario: Toggle defaults
- **GIVEN** a new installation
- **THEN** "Auto-postpone overdue tasks" is on

#### Scenario: Sort order updates the open view
- **GIVEN** the Quiet Tasks view is open on "All" with the sort mode "Priority first"
- **WHEN** the user sets "Default sort order" to "Date first"
- **THEN** the open view is sorted "Date first" without reopening it

#### Scenario: Saved immediately
- **WHEN** the user turns "Auto-postpone overdue tasks" off and restarts Obsidian right away
- **THEN** the setting is still off
