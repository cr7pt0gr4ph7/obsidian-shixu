# host-features Specification

## Purpose

What the plugin leaves out when the program that runs it is not Obsidian and lacks some of what
Obsidian offers. Inside Obsidian every feature is there and nothing described here applies.

## Requirements

### Requirement: Features of the host

A host MAY say before it creates the plugin which of these features it supports; the plugin SHALL leave
out all others. A host that says nothing, such as Obsidian, SHALL get every feature.

- **Note editor**: "Add to Quiet Tasks", "Add task about this note" and dropping tasks on notes
- **Opening notes**: opening a list file, a goal, memo or person note, a template or a linked note
- **Links**: `obsidian://quiet-tasks` links
- **Bases**: the list dashboard
- **Plugin API**: `api` and `queries` of the plugin instance
- **External apps**: the local server and the connected apps
- **Calendars**: calendar feeds and their events
- **Status bar**: today's progress and the focus timer in the status bar
- **Sidebars**: the Today panel
- **Files of the vault**: the page "Folders & files", the paths of special files, "Update list figures" and the backups of the settings
- **Notifications**: the system notification when a focus session or break ends

#### Scenario: Nothing said
- **WHEN** the plugin loads in a host that said nothing
- **THEN** all commands, settings and menu entries are there

#### Scenario: One feature missing
- **WHEN** the plugin loads in a host that supports everything but calendars
- **THEN** only the command "Refresh calendars" is missing

### Requirement: Nothing left of a missing feature

A feature the host does not support SHALL have no command, button, menu entry, usage hint or setting, and
SHALL register no handler, listener or timer and read nothing from the network. Menus SHALL NOT start or end with a
separator or show two in a row because of it, and the settings SHALL NOT have an empty group or page. A
description that names a missing feature SHALL be worded without it.

#### Scenario: Commands
- **GIVEN** a host that supports none of the features
- **THEN** the commands for capturing, the list dashboard, refreshing calendars, "Open template…", opening the selected task in its file and the Today panel are not registered, and all others are

#### Scenario: Handlers and timers
- **GIVEN** a host that supports none of the features and settings with a calendar feed
- **WHEN** the plugin runs for an hour
- **THEN** it registered no link handler, editor menu, file menu or drop handler, showed no status bar item and read no calendar

#### Scenario: Settings
- **GIVEN** a host that supports none of the features
- **WHEN** the user opens the settings
- **THEN** "External apps", "External calendars", "One-time questions", "Adding tasks from the outside" and "Status bar" are missing, and no group or page is empty

#### Scenario: Menus
- **GIVEN** a host that supports none of the features
- **WHEN** the user opens the menu of a task, list, goal or memo
- **THEN** it has no "Open file" or "Open note" and no stray separator

#### Scenario: Today panel
- **GIVEN** a host with a status bar and without sidebars
- **THEN** the ribbon button's menu and the settings don't offer the Today panel, and a click on the status bar item opens "My day"

#### Scenario: Events button
- **GIVEN** a host without calendars and settings with a calendar feed
- **THEN** "My week" has no events button

#### Scenario: Files out of reach
- **GIVEN** a host that supports everything but the files of the vault
- **WHEN** the user opens the settings
- **THEN** "Task statuses" is a page of its own in place of "Folders & files", and "History" in place of "History & backups" only sets how long deleted tasks and the activity log are kept
- **AND** saving the settings makes no backup

#### Scenario: Notifications
- **GIVEN** a host that supports everything but notifications
- **WHEN** a focus session starts
- **THEN** no permission for notifications is asked for, and the settings have no "System notification"

### Requirement: Links without opening notes

Where notes cannot be opened, a link to a note SHALL be shown as its text and SHALL NOT react to a click:
wikilinks in titles and notes, linked notes, goals, persons and blockers in other notes. Web addresses SHALL
still open in the browser, and blockers in the lists SHALL still open in the task details.

#### Scenario: Wikilink in a title
- **GIVEN** a host that cannot open notes and the task `Read [[Plan|the plan]]`
- **THEN** its row shows "Read the plan" without a link

#### Scenario: Links in the task details
- **GIVEN** a host that cannot open notes and a task with a linked note, a web link, a goal and a person with a note
- **THEN** only the web link can be opened

### Requirement: Settings of a missing feature stay

The stored settings of a feature the host does not support SHALL be kept unchanged when the plugin saves its
settings, so they apply again where the feature is supported.

#### Scenario: Saved values
- **GIVEN** a calendar feed, a turned-off status bar item and a default list for incoming tasks in the settings
- **WHEN** a host that supports none of the features loads the plugin and the user changes another setting
- **THEN** the saved settings still hold these values
