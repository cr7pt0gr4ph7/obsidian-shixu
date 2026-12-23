## ADDED Requirements

### Requirement: Template folder setting

"General" SHALL offer "Template folder" after "Goal folder". It SHALL behave like the other folder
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
