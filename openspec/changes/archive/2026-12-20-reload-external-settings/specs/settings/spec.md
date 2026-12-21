## ADDED Requirements

### Requirement: Settings changed outside the plugin

When the settings file (`data.json`) is changed outside the plugin while it runs, e.g. by a sync
service or on another device, the plugin SHALL load the changed settings without a restart. The open
view and the open settings tab SHALL show the new values. The task lists SHALL be read again when
the task folder, the memo folder, the field names, emoji shorthands or the date emoji changed, and
the interface texts SHALL switch when the language changed. A
changed settings file that cannot be read SHALL leave the current settings in place, and initial
values picked for settings missing from the changed file SHALL NOT be saved.

#### Scenario: Synced sort order
- **GIVEN** the view is open with "Smart" sort order
- **WHEN** the settings file changes to "By time" sort order
- **THEN** the view sorts tasks by time without a restart

#### Scenario: Synced task folder
- **GIVEN** the view is open on the lists of the task folder `Tasks`
- **WHEN** the task folder in the settings file changes to `Projects`
- **THEN** the sidebar shows the lists in `Projects`

#### Scenario: Synced field names
- **GIVEN** a list has a task with `[wichtig:: ja]`
- **WHEN** the settings file changes the field names for important and yes to `wichtig` and `ja`
- **THEN** the task is shown as important

#### Scenario: Synced interface language
- **GIVEN** the view is open in English
- **WHEN** the settings file changes the language to Chinese
- **THEN** the view and the commands are shown in Chinese without a restart

#### Scenario: Open settings tab
- **GIVEN** the settings tab is open
- **WHEN** the settings file changes the default view
- **THEN** the tab shows the new default view

#### Scenario: Unreadable change
- **GIVEN** the sort order is "By time"
- **WHEN** the settings file changes but cannot be read
- **THEN** the sort order stays "By time" and nothing is saved
