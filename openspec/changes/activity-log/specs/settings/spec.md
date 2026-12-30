## MODIFIED Requirements

### Requirement: History settings

The settings page "History & backups" SHALL offer under "History": "Keep deleted tasks", a dropdown with "7 days",
"30 days" (the default), "90 days", "∞" and "Off" (see recently-deleted "Retention period"), and
"Deleted tasks file", a path input whose placeholder shows the default path (see recently-deleted
"Deleted tasks file"), "Keep activity log", a dropdown with the same choices and the same default
(see activity-log "Log retention"), and "Activity log file", a path input for the log (see
activity-log "Activity log file"). Both files are also offered under "Special files" on the page "Folders & files". In a Chinese interface the choice "∞" SHALL be shown as "永久". Each path
input SHALL save only when it is left or Enter is pressed; an empty input SHALL mean the default
path, and `.md` SHALL be appended to a path without that extension. The tooltip of each path input SHALL
show the whole path in it, or the default path while it is empty, since a path can be wider than the input; the
input's accessible name SHALL stay the name of the setting. A description at the
start of "History" SHALL say once for both files that the default is the plugin's folder, which is deleted
when the plugin is uninstalled and not synced by every sync tool.

#### Scenario: History section
- **WHEN** the user opens "History & backups" in the plugin's settings with an English interface
- **THEN** "History" offers "Keep deleted tasks" and "Keep activity log", each with "7 days", "30 days", "90 days", "∞" and "Off", "Deleted tasks file" and "Activity log file"

#### Scenario: Defaults
- **GIVEN** a new installation
- **THEN** "Keep deleted tasks" and "Keep activity log" are "30 days", and "Deleted tasks file" and "Activity log file" are empty, with their default paths as placeholders

#### Scenario: Chinese label for forever
- **GIVEN** the interface is Chinese
- **THEN** both dropdowns show "永久" where the English interface shows "∞"

#### Scenario: Path without extension
- **WHEN** the user types `Projects/Deleted` in "Deleted tasks file" and leaves the field
- **THEN** the setting is saved as `Projects/Deleted.md`

#### Scenario: Path in the tooltip
- **GIVEN** "Deleted tasks file" is empty
- **THEN** the tooltip of its input shows the default path
- **WHEN** the user types `Projects/Archive/Deleted` and leaves the field
- **THEN** the tooltip shows `Projects/Archive/Deleted.md`

#### Scenario: Half-typed path is not used
- **WHEN** the user types `Projects/Del` in "Deleted tasks file" without leaving the field
- **THEN** deleted tasks are still kept in the previous file

#### Scenario: Empty means the default
- **WHEN** the user clears "Deleted tasks file" and leaves the field
- **THEN** deleted tasks are kept in `deleted-tasks.md` in the plugin's folder again

#### Scenario: Older installation
- **GIVEN** settings saved by a version without these settings
- **THEN** "Keep deleted tasks" is "30 days" and "Deleted tasks file" is empty

#### Scenario: Log file in the vault
- **WHEN** the user types `Projects/Log` in "Activity log file" and leaves the field
- **THEN** the setting is saved as `Projects/Log.md` and later changes are logged there
