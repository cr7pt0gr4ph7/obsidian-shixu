## ADDED Requirements

### Requirement: Swipe hint

On touch devices, while "Swipe actions on task rows" is on, the plugin SHALL show a hint about
swiping when the user has completed three tasks within 10 minutes by tapping their circles on
rows where swipes apply (see mobile "Where swipes apply"). The hint SHALL read "Swipe a task to
the right to complete it, or to the left for its menu." and have no "Show me" button. Completing
or reopening a task by a swipe, or opening a swipe tray, SHALL count as knowing the feature. On
devices with a fine pointer the hint SHALL never be shown.

#### Scenario: Three taps on circles
- **GIVEN** a touch device showing "My day"
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** a hint says to swipe a task to the right to complete it, or to the left for its menu

#### Scenario: Taps spread over time
- **GIVEN** a touch device
- **WHEN** the user completes three tasks by tapping their circles, 15 minutes apart each
- **THEN** no hint is shown

#### Scenario: Swiping retires the hint
- **GIVEN** a touch device where the user completed one task by swiping
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** no hint is shown

#### Scenario: Swiping closes the shown hint
- **GIVEN** the swipe hint is shown
- **WHEN** the user opens the swipe tray of a row
- **THEN** the hint's card closes

#### Scenario: No swipe hint with a mouse
- **GIVEN** a device with a fine pointer
- **WHEN** the user completes five tasks by clicking their circles
- **THEN** no swipe hint is shown

#### Scenario: Swipes turned off
- **GIVEN** a touch device and "Swipe actions on task rows" is off
- **WHEN** the user completes three tasks by tapping their circles within two minutes
- **THEN** no swipe hint is shown
