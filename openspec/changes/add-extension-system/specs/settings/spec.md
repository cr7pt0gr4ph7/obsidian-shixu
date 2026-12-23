## ADDED Requirements

### Requirement: Features settings

The settings tab SHALL have a group "Features" with one switch each for "Focus timer" and "Memos",
with a short description, both initially on. The settings of a feature SHALL be shown only while it is
on: the group "Focus" for "Focus timer", and "Memo folder" for "Memos". The switches SHALL be saved in the
plugin's settings and so apply on every device that syncs them. A saved switch of a feature that this
version of the plugin does not know SHALL be kept.

#### Scenario: On by default
- **GIVEN** the settings were saved by a version without the group "Features"
- **WHEN** the user updates the plugin
- **THEN** "Focus timer" and "Memos" are on

#### Scenario: Settings of a feature that is off
- **WHEN** the user switches "Focus timer" off
- **THEN** the settings tab no longer has the group "Focus"

#### Scenario: Switched off on another device
- **GIVEN** Shixu runs on a phone and on a computer that sync the plugin's settings
- **WHEN** the user switches "Memos" off on the computer and the settings reach the phone
- **THEN** the phone no longer shows "Memos"

#### Scenario: Switch of a newer version
- **GIVEN** a newer version saved that the feature "Goals" is off
- **WHEN** this version saves the settings
- **THEN** the saved settings still hold that "Goals" is off
