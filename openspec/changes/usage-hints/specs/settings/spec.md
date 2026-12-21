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
