## ADDED Requirements

### Requirement: Template folder setting

"General" SHALL offer "Template folder" after "Mark goals as neglected after" (see "General settings"). It SHALL behave like the other folder
inputs (see "Folder settings"): it suggests vault folders, saves when the input is left, Enter is
pressed or a suggestion is picked, an empty input means the default folder and `/` the vault root,
and the folder and its subfolders are only created when a template is saved. A folder equal to the
task folder, the memo folder or the goal folder SHALL be rejected with a notice and the previous
value restored. After a change the templates SHALL be read from the new folder, and no file SHALL
be moved or rewritten.

#### Scenario: Move the template folder
- **WHEN** the user types `Meta/Templates/Tasks` in "Template folder" and leaves the field
- **THEN** task templates are read from `Meta/Templates/Tasks/Tasks` and no folder is created

#### Scenario: Empty template folder means the default
- **GIVEN** the interface is English
- **WHEN** the user clears "Template folder" and leaves the field
- **THEN** the templates are read from `Projects/Templates`

#### Scenario: Same folder as the tasks is rejected
- **GIVEN** the task folder is `Projects/Tasks`
- **WHEN** the user types `Projects/Tasks` in "Template folder" and leaves the field
- **THEN** a notice says the template folder must differ from the task, memo and goal folders, and the previous folder is restored

#### Scenario: Template folders created on first save
- **GIVEN** the template folder `Projects/Templates` does not exist
- **WHEN** the user saves a task as the template `Trip`
- **THEN** `Projects/Templates/Tasks/Trip.md` is created with its folders

### Requirement: Initial template folder

When the plugin starts and "Template folder" or the names of its two subfolders have no saved
value, the plugin SHALL choose initial values and save them right away (see "Initial values of
unsaved settings"). The initial "Template folder" SHALL be `时序/模板` if that folder or `时序/事项`
exists in the vault, otherwise the default of the interface language (`Projects/Templates` in
English, `项目/模板` in Chinese). The subfolder names SHALL be `事项` and `清单` if the initial
template folder is a Chinese one, otherwise `Tasks` and `Lists`. Later changes of the interface
language or of "Template folder" SHALL NOT change the saved subfolder names.

#### Scenario: New English vault gets the template folder
- **GIVEN** Obsidian is in English, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the template folder `Projects/Templates` and the subfolder names `Tasks` and `Lists` are saved

#### Scenario: Existing Chinese vault gets the template folder
- **GIVEN** the settings file has no template folder and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** the template folder `时序/模板` and the subfolder names `事项` and `清单` are saved

#### Scenario: Subfolder names survive a language change
- **GIVEN** the saved subfolder names are `Tasks` and `Lists`
- **WHEN** Obsidian is switched to Chinese and the plugin starts
- **THEN** task templates are still read from `<template folder>/Tasks`

## MODIFIED Requirements

### Requirement: General settings

The settings tab SHALL offer under "General": "Language" (the interface language, see localization),
"Default view" (the section shown when the view opens), "Task folder", "Memo folder", "Goal folder" (see
"Goal folder setting"), "Mark goals as neglected after" (see "Neglected goals setting"), "Template folder"
(see "Template folder setting"), "Default sort
order" ("Priority first", "Date first", "Manual"), "Auto-postpone overdue tasks" (on by default), "Warn
before a deadline" (see "Deadline warning setting"), "Swipe actions on task rows" (on by default; described
as "On touch devices: swipe a task to the right to complete it, to the left for its menu"; see mobile "Where
swipes apply"), "Dialogs" (see "Dialogs page") and "Show usage hints" (see "Usage hint settings").
Changes SHALL be saved immediately; a changed sort order SHALL update an open view, and turning
"Swipe actions on task rows" on or off SHALL apply to an open view at once.

#### Scenario: Change the default view
- **WHEN** the user sets "Default view" to "My week" and reopens the view
- **THEN** "My week" is shown

#### Scenario: General section
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" offers "Language", "Default view", "Task folder", "Memo folder", "Goal folder", "Mark goals as neglected after", "Template folder", "Default sort order" with "Priority first", "Date first" and "Manual", "Auto-postpone overdue tasks", "Warn before a deadline", "Swipe actions on task rows", "Dialogs" and "Show usage hints"

#### Scenario: Toggle defaults
- **GIVEN** a new installation
- **THEN** "Auto-postpone overdue tasks" and "Swipe actions on task rows" are on

#### Scenario: Sort order updates the open view
- **GIVEN** the Quiet Tasks view is open on "All" with the sort mode "Priority first"
- **WHEN** the user sets "Default sort order" to "Date first"
- **THEN** the open view is sorted "Date first" without reopening it

#### Scenario: Saved immediately
- **WHEN** the user turns "Auto-postpone overdue tasks" off and restarts Obsidian right away
- **THEN** the setting is still off

#### Scenario: Swipe setting from an earlier version
- **GIVEN** settings saved by a version without "Swipe actions on task rows"
- **WHEN** the user opens the settings tab
- **THEN** "Swipe actions on task rows" is on

#### Scenario: Swipe setting updates the open view
- **GIVEN** a touch device with the Quiet Tasks view open
- **WHEN** the user turns "Swipe actions on task rows" off and returns to the view
- **THEN** swiping a row no longer completes the task, without reopening the view
