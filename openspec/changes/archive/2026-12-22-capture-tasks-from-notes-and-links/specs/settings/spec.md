## MODIFIED Requirements

### Requirement: General settings

The settings tab SHALL offer under "General": "Language" (the interface language, see localization),
"Default view" (the section shown when the view opens), "Task folder", "Memo folder", "Default sort
order" ("Priority first", "Date first", "Manual"), "Auto-postpone overdue tasks" (on by default),
"Dialogs" (see "Dialogs page") and "Show usage hints" (see "Usage hint settings").
Changes SHALL be saved immediately; a changed sort order SHALL update an open view.

#### Scenario: Change the default view
- **WHEN** the user sets "Default view" to "My week" and reopens the view
- **THEN** "My week" is shown

#### Scenario: General section
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" offers "Language", "Default view", "Task folder", "Memo folder", "Default sort order" with "Priority first", "Date first" and "Manual", "Auto-postpone overdue tasks", "Dialogs" and "Show usage hints"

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

## ADDED Requirements

### Requirement: Capture settings

The settings tab SHALL have a group "Capture" after "Quick add parsing" with two toggles: "Add tasks
from links without asking" (off by default; see obsidian-links "Adding without asking"), whose
description says that links can come from any app or web page, and "Replace selection with link" (off
by default; see task-capture "Replace selection with link"), which the dialog's checkbox of the same
name changes too. Changes SHALL be saved immediately.

#### Scenario: Capture group
- **GIVEN** a new installation
- **WHEN** the user opens the plugin's settings tab
- **THEN** "Capture" offers "Add tasks from links without asking" and "Replace selection with link", both off

#### Scenario: Dialog checkbox changes the setting
- **GIVEN** "Replace selection with link" is off
- **WHEN** the user checks "Replace selection with link" in the "New task" dialog and creates the task
- **THEN** "Replace selection with link" is on in the settings

### Requirement: Dialogs page

"General" SHALL have the entry "Dialogs" before "Show usage hints", which opens a page of its own in
place of the other settings, like "Field names" (see "Markdown field settings"), with a way back. The
entry SHALL show "None answered" or how many dialogs were answered. The page SHALL list each dialog the
plugin shows only once, at first "Adding from links" (see obsidian-links "First link that adds a
task"): its name, what it asks, the answer given ("Not shown yet", "Always ask" or "Add without
asking") and a toggle "Show again". Turning "Show again" on SHALL make the dialog unanswered, so that
it is shown the next time it applies, without changing the setting its answer set. "Reset all" SHALL
do so for every dialog after a confirmation. Which dialogs were answered and how SHALL be kept in the
plugin's settings.

#### Scenario: Dialogs entry
- **GIVEN** a new installation
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" has the entry "Dialogs", which shows "None answered", right before "Show usage hints"

#### Scenario: Answered dialog listed
- **GIVEN** the user answered "Add without asking" to the first adding link
- **WHEN** the user opens "Dialogs"
- **THEN** the page lists "Adding from links" with the answer "Add without asking" and "Show again" off, and the entry showed "1 answered"

#### Scenario: Show again
- **GIVEN** "Adding from links" was answered with "Add without asking"
- **WHEN** the user turns "Show again" on and then opens a link that adds a task
- **THEN** the confirmation is shown again, and until it is answered "Add tasks from links without asking" stays on

#### Scenario: Reset all
- **WHEN** the user clicks "Reset all" on the page and confirms
- **THEN** every dialog on the page shows "Not shown yet"
