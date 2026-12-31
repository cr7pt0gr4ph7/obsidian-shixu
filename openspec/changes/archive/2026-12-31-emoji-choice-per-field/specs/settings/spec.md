## ADDED Requirements

### Requirement: Emoji choice per field

On the page "Field names", each field that has an emoji (see task-file-format "Emoji or field per
attribute") SHALL show that emoji and a toggle beside its name input, the goal field under "Goals" too. With the
toggle on, the field SHALL be written as its emoji, otherwise with its name. The date field SHALL show
the selected date emoji. All toggles SHALL be on by default.

"Task fields" SHALL start with "Use emoji shorthands", whose buttons "Enable for all" and "Disable for
all" set all these toggles. Changing the choice SHALL NOT rewrite files; a list takes over the new form
the next time it is saved. "Reset to defaults" SHALL NOT change the choice.

#### Scenario: Toggles of the fields
- **GIVEN** a new installation
- **WHEN** the user opens "Field names"
- **THEN** the created (`➕`), start date (`🛫`), date (`📅`), deadline (`🗓️`), time (`⏰`), repeat (`🔁`), important (`⏫`), urgent (`🔺`), shelved (`📑`), goal (`🎯`), blocked-by (`⛔`), link (`🔗`), source (`↪️`), completed (`✅`) and failed (`❌`) fields have a toggle with their emoji, which is on, and the other fields have none

#### Scenario: Turn off one field
- **GIVEN** a list file contains `- [ ] a 📅 2026-12-05 🗓️ 2026-12-09 ⏫`
- **WHEN** the user turns off the toggle of the deadline field
- **THEN** the file is unchanged until the list is saved again, and then contains `- [ ] a 📅 2026-12-05 [due::2026-12-09] ⏫`

#### Scenario: Disable and enable for all
- **WHEN** the user clicks "Disable for all"
- **THEN** every toggle is off, the one of the goal field too
- **WHEN** the user clicks "Enable for all"
- **THEN** every toggle is on

#### Scenario: Emoji of the date field
- **GIVEN** "Date emoji" is "⏳ Scheduled date"
- **WHEN** the user opens "Field names"
- **THEN** the date field shows `⏳`

## MODIFIED Requirements

### Requirement: Markdown field settings

The page "Folders & files" SHALL have, after "Special files", the group "Markdown format" with the entries "Task statuses" (see task-statuses "Task statuses
page") and "Field names". "Field names" opens a page of its own (see
"Settings pages"), the way Obsidian's "Excluded files" does. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
proposed, postponed, order, blocked-by, waiting, since, estimate, spent, link and source fields, of the fields for the
created date, start date, date, deadline, time, repeat rule, completion date and failure date, and the word for "yes" under "Task fields" (each description lists the defaults),
the names of the goal field, the goal properties and the state words under "Goals" (see "Goal field and
property name settings"), and the names of the list icon, list color, list goal, list default date and
list default tags frontmatter properties under "List properties" (see "List property names" and "List
goal property name"),
with a "Reset to defaults" button that restores the defaults after confirmation. The description at the
start of the page SHALL say once for all names that renaming rewrites no file, that a replaced custom
name is no longer read, and that the English and Chinese defaults are always read except for list
properties. "List properties" SHALL say which of its names are used only while "Store list appearance in
frontmatter" is on.

#### Scenario: Field names link
- **WHEN** the user opens "Folders & files" on a new installation
- **THEN** "Markdown format" offers "Task statuses" and "Field names", which shows "Default", and has no inputs for field names

#### Scenario: Custom names on the link
- **GIVEN** the important field name is `prio` and the list color property is `qx-color`
- **WHEN** the user opens "Folders & files"
- **THEN** "Field names" shows "2 custom names"

#### Scenario: Open and leave the field names
- **WHEN** the user clicks "Field names"
- **THEN** only the page "Field names" is shown, with "Task fields", "Goals" and "List properties"
- **WHEN** the user goes back
- **THEN** "Folders & files" is shown again

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the confirmation lists every name it restores, and the field names and goal names of the interface
  language and the list property names `icon`, `color`, `goal`, `default-date` and `default-tags` are restored

#### Scenario: Field inputs
- **WHEN** the user opens "Field names"
- **THEN** "Task fields" has inputs for the created, start date, date, deadline, time, repeat, important, urgent, shelved, proposed time, postponed days, order, blocked-by, waiting, since, estimate, spent, link, source, completed and failed fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

#### Scenario: List property inputs
- **WHEN** the user opens "Field names"
- **THEN** "List properties" has inputs for the list icon, list color, list goal, list default date and list
  default tags property names, and the description of the default date property lists the values
  `today`, `tomorrow`, `in N days`, the weekday names and a date such as `2027-01-31`

#### Scenario: Rename the spent field
- **WHEN** the user sets the spent field name to `used` and leaves the input
- **THEN** spent time is written as `[used::25m]` the next time a task's list is saved

### Requirement: Markdown format settings

After the links, the page SHALL have the group "Task lines" with the "Date emoji" ("📅 Date" or "⏳ Scheduled
date"), "Space after date emojis" and "Subtask indentation" ("Like Obsidian", "2 spaces",
"4 spaces" or "1 tab"; see task-file-format "Subtask indentation"). Changing these SHALL NOT rewrite files, which the
description at the start of the group SHALL say once for all of them; changing the
first two SHALL re-read the lists. The group SHALL end with "Add creation date to new tasks" (off by default; see
task-file-format "Created date").

#### Scenario: Switch the date emoji
- **WHEN** the user picks "⏳ Scheduled date"
- **THEN** tasks are shown unchanged and a list is written with `⏳` the next time it is saved

#### Scenario: Format settings offered
- **WHEN** the user opens "Folders & files"
- **THEN** "Task lines" offers "Date emoji" with "📅 Date" and "⏳ Scheduled date", "Space after date emojis" and "Subtask indentation" with "Like Obsidian", "2 spaces", "4 spaces" and "1 tab"

#### Scenario: Creation date setting off by default
- **GIVEN** a new installation
- **WHEN** the user opens "Folders & files"
- **THEN** "Task lines" ends with "Add creation date to new tasks", which is off

#### Scenario: Indentation setting does not rewrite files
- **GIVEN** a list file contains `- [ ] p` and `  - [ ] c`
- **WHEN** the user sets "Subtask indentation" to "4 spaces"
- **THEN** the file is unchanged until the list is saved again, which writes `    - [ ] c`

#### Scenario: Space setting does not rewrite files
- **GIVEN** a list file contains `- [ ] a 📅 2026-12-05`
- **WHEN** the user turns "Space after date emojis" off
- **THEN** the file is unchanged until the list is saved again

### Requirement: Completing partly saved field names

If some field names are saved, missing names SHALL be taken from the built-in set whose word for
"yes" equals the saved one, otherwise (custom word for "yes") from the names of the interface
language. If a name filled in this way equals another field's saved name (case-insensitive), the
other built-in set's name for that field SHALL be used instead, or, for a date, time or repeat field, whose name is the
same in both sets, its name with `task-` in front.

#### Scenario: Settings saved before the order field
- **GIVEN** the saved field names are `重要`, `紧急`, `顺延`, `是`
- **WHEN** the plugin starts
- **THEN** the order field name `排序` is added and the other names stay unchanged

#### Scenario: Settings saved before the shelved field
- **GIVEN** the saved field names are `important`, `urgent`, `postponed`, `order` and `yes`
- **WHEN** the plugin starts
- **THEN** the shelved field name `shelved` is added and the other names stay unchanged

#### Scenario: English names completed
- **GIVEN** the saved field names are `important`, `urgent`, `postponed`, `yes`
- **WHEN** the plugin starts
- **THEN** the order field name `order` is added

#### Scenario: Custom word for yes
- **GIVEN** Obsidian is in English and the saved field names are `prio`, `rush`, `delay` and the word for "yes" `y`
- **WHEN** the plugin starts
- **THEN** the order field name `order` is added

#### Scenario: Filled-in name already taken
- **GIVEN** Obsidian is in English and the saved field names are `order` for important, `rush` for urgent, `delay` for postponed and `y` for "yes"
- **WHEN** the plugin starts
- **THEN** the order field name `排序` is added, because `order` is already used

#### Scenario: Date name already taken
- **GIVEN** the saved field names were completed before the time field existed, and the spent field is named `time`
- **WHEN** the plugin starts
- **THEN** the spent field keeps `time` and the time field is named `task-time`

#### Scenario: Settings saved before the proposed field
- **GIVEN** the saved field names are `重要`, `紧急`, `搁置`, `顺延`, `排序` and `是`
- **WHEN** the plugin starts
- **THEN** the proposed field name `建议` is added and the other names stay unchanged

### Requirement: Settings changed outside the plugin

When the settings file (`data.json`) is changed outside the plugin while it runs, e.g. by a sync
service or on another device, the plugin SHALL load the changed settings without a restart. The open
view and the open settings tab or page SHALL show the new values. The task lists SHALL be read again when
the task folder, the memo folder, the field names, the emoji choice of a field or the date emoji changed, and
the interface texts SHALL switch when the language changed. A
changed settings file that cannot be read, e.g. because it is empty or only partly written, SHALL
leave the current settings in place, and the next save SHALL write these. Initial values picked for
settings missing from the changed file SHALL NOT be saved.

#### Scenario: Synced sort order
- **GIVEN** the view is open with the sort order "Priority first"
- **WHEN** the settings file changes the sort order to "Date first"
- **THEN** the view sorts tasks by date without a restart

#### Scenario: Synced task folder
- **GIVEN** the view is open on the lists of the task folder `Tasks`
- **WHEN** the task folder in the settings file changes to `Areas`
- **THEN** the sidebar shows the lists in `Areas`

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

#### Scenario: Open settings page
- **GIVEN** the settings page "Folders & files" is open
- **WHEN** the setting "Subtask indentation" is changed outside the plugin
- **THEN** the page stays open and shows the new value

#### Scenario: Unreadable change
- **GIVEN** the sort order is "Date first"
- **WHEN** the settings file changes but cannot be read
- **THEN** the sort order stays "Date first" and nothing is saved

#### Scenario: Save after an unreadable change
- **GIVEN** automatic postponing is off and the settings file was emptied by another program
- **WHEN** the plugin saves its settings
- **THEN** the settings file says that automatic postponing is off, and holds all other settings too

#### Scenario: Complete again
- **GIVEN** the settings file was read while another program had written only part of it
- **WHEN** the file is complete, with a daily goal of 3
- **THEN** the daily goal is 3
