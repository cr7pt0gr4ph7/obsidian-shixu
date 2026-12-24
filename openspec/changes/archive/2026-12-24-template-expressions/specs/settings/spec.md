## ADDED Requirements

### Requirement: Week start setting

"General" SHALL offer, after "Default view", the selector "Week starts on" with the seven weekdays from Monday to Sunday;
"Monday" is the default. The chosen day SHALL be the first day of the week for `startofweek` and `endofweek` in template
expressions (see template-expressions "Start and end functions"). The description SHALL say that boards and statistics
always show weeks from Monday to Sunday, which the setting does not change. A saved value that is no weekday SHALL be read
as "Monday".

#### Scenario: Monday by default
- **WHEN** the user opens the settings tab of a new installation
- **THEN** "Week starts on" offers "Monday" to "Sunday" and "Monday" is chosen

#### Scenario: Week starts on Sunday
- **WHEN** the user sets "Week starts on" to "Sunday"
- **THEN** `startofweek(date)` is 2026-12-20 for the date 2026-12-24, also after a restart

#### Scenario: Unreadable week start
- **GIVEN** the settings file saves the first day of the week as `"someday"` or `7`
- **WHEN** the plugin starts
- **THEN** "Week starts on" is "Monday"

## MODIFIED Requirements

### Requirement: General settings

The settings tab SHALL offer under "General": "Language" (the interface language, see localization),
"Default view" (the section shown when the view opens), "Week starts on" (see "Week start setting"), "Task
folder", "Memo folder", "Goal folder" (see "Goal folder setting"), "Mark goals as neglected after" (see
"Neglected goals setting"), "Template folder" (see "Template folder setting"), "Default sort order" ("Priority first", "Date first", "Manual"), "Auto-postpone overdue tasks" (on by default), "Warn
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
- **THEN** "General" offers "Language", "Default view", "Week starts on", "Task folder", "Memo folder", "Goal folder", "Mark goals as neglected after", "Template folder", "Default sort order" with "Priority first", "Date first" and "Manual", "Auto-postpone overdue tasks", "Warn before a deadline", "Swipe actions on task rows", "Dialogs" and "Show usage hints"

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
