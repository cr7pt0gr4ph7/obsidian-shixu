# settings Specification

## Purpose

Defines the plugin's settings tab, how settings are saved, and how initial values are chosen on
first launch so that existing vaults keep their data and new vaults get defaults in the
interface language.

## Requirements

### Requirement: General settings

The settings tab SHALL offer under "General", in this order: "Language" (the interface language, see localization),
"Quick add languages" (see "Quick add settings and help"),
"Default view" (the section shown when the view opens), "Week starts on" (see "Week start setting"),
"Move overdue tasks to today" (on by default), "One-time questions" (see "One-time questions page") and "Usage hints" (see "Usage hint settings"). Changes SHALL be saved immediately. The
sort order SHALL NOT be offered here, since the view's header offers it (see main-view, "Sort mode").

#### Scenario: Change the default view
- **WHEN** the user sets "Default view" to "My week" and reopens the view
- **THEN** "My week" is shown

#### Scenario: General section
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" offers "Language", "Quick add languages", "Default view", "Week starts on", "Move overdue tasks to today", "One-time questions" and "Usage hints"

#### Scenario: Toggle defaults
- **GIVEN** a new installation
- **THEN** "Move overdue tasks to today" is on, as is "Swipe actions" on the page "Adding & editing tasks"

#### Scenario: Saved immediately
- **WHEN** the user turns "Move overdue tasks to today" off and restarts Obsidian right away
- **THEN** the setting is still off

### Requirement: Settings pages

The settings tab SHALL show "General" and "Quirks & workarounds" itself and hold the
settings of each other area on a page of its own, linked from the group "More settings" after "General". A link SHALL show the name of the page and one line on
what it holds. A page SHALL open in place of the tab and offer a way back, one page at a time where a page is linked from
another page. A page with one group SHALL NOT repeat its name as the group's heading. Adding, moving or deleting an entry of a list, and any other change that
shows the settings anew, SHALL leave the page open. Obsidian's settings search (Obsidian 1.13 and later) SHALL find the
settings on the pages and lead to the page a setting is on. The pages are, in this order:

- "Accessibility" (see "Accessibility page")
- "Folders & files" (see "Folder settings", "Goal folder setting", "Template folder setting", "Special files", "Focus log file setting", "Markdown field settings", "Markdown format settings", "Storing the list appearance", "List figures setting" and task-statuses "Task statuses page"), whose link shows the folders
- "History & backups" (see "History settings" and "Settings backups"), whose link shows how long deleted tasks and the activity log are kept and how many backups of the settings file, one per line
- "Adding & editing tasks" (see "Capture settings", "Date chip settings" and "Working with tasks")
- "Planning, focus & motivation" (see "Deadline warning setting", "Day planning settings", "What now settings", "Focus settings", "Focus log file setting", "Motivation settings", "Daily goal setting", "Neglected goals setting", "Streak settings" and "Status bar settings")
- "Task groups" (see "Grouping rule settings"), whose link shows how many task groups there are, disabled ones included
- "Hidden tags" (see "Hidden tag settings"), whose link shows how many tags are hidden
- "External apps" on computers (see "External apps settings"), whose link shows "On" or "Off" and below it how many apps are connected
- "External calendars" (see calendar-events "Calendar feeds"), whose link shows how many calendars there are

#### Scenario: Links to the pages
- **WHEN** the user opens the plugin's settings tab
- **THEN** "More settings" after "General" links to the pages in this order, each link with a description

#### Scenario: Link to History & backups
- **GIVEN** "Keep deleted tasks" is "∞", "Keep activity log" is "30 days" and "Backups of the settings file" is 2
- **THEN** the link shows "Keep deleted tasks forever", "Keep activity log for 30 days" and "Keep 2 backups of settings file"
- **WHEN** the user sets all three to "Off"
- **THEN** the link shows "Do not keep deleted tasks", "Do not keep an activity log" and "Do not backup the settings file"

#### Scenario: Back through nested pages
- **GIVEN** the user opened "Task statuses" from "Folders & files"
- **WHEN** the user goes back
- **THEN** "Folders & files" is shown, with the focus on the link "Task statuses"
- **WHEN** the user goes back again
- **THEN** the settings tab is shown, with the focus on the link "Folders & files"

#### Scenario: Page stays open
- **GIVEN** the user opened "Task statuses"
- **WHEN** the user clicks "Add status"
- **THEN** the page stays open, shows the new status and its label has the focus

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

### Requirement: Section names in saved settings

The plugin SHALL save the section chosen as "Default view" under one of these names: `all` ("All"),
`matrix` ("Matrix"), `schedule` ("Schedule"), `unscheduled` ("Unscheduled"), `recurring`
("Recurring"), `waiting` ("Waiting for"), `memos` ("Memos"), `day` ("My day"), `week` ("My week"), `month` ("My month"),
`goals` ("Goals") and `stats` ("Statistics"). A name saved by an earlier version SHALL be read as the same section: `list`
as `all`, `quadrant` as `matrix`, `undated` as `unscheduled`, `repeat` as `recurring` and `memo` as
`memos`; the plugin SHALL write the new name the next time it saves the settings. A name the plugin
does not know SHALL be treated like an unset "Default view".

#### Scenario: New name is saved
- **WHEN** the user sets "Default view" to "Matrix"
- **THEN** the saved settings hold `"defaultSection": "matrix"`

#### Scenario: Waiting for as the default view
- **WHEN** the user sets "Default view" to "Waiting for" and opens the view
- **THEN** "Waiting for" is shown

#### Scenario: Old name is still understood
- **GIVEN** the saved settings of an earlier version hold `"defaultSection": "quadrant"`
- **WHEN** the user updates the plugin and opens the view
- **THEN** "Matrix" is shown and "Default view" in the settings shows "Matrix"

#### Scenario: Old name is replaced on the next save
- **GIVEN** the saved settings hold `"defaultSection": "undated"`
- **WHEN** the user changes any setting
- **THEN** the saved settings hold `"defaultSection": "unscheduled"`

#### Scenario: Old name of All
- **GIVEN** the saved settings hold `"defaultSection": "list"`
- **WHEN** the user opens the view
- **THEN** "All" is shown

#### Scenario: Unknown name
- **GIVEN** the saved settings hold `"defaultSection": "kanban"`
- **WHEN** the user opens the view
- **THEN** "My day" is shown

### Requirement: Day planning settings

The page "Planning, focus & motivation" SHALL have, after "Reminders", the group "Day planning": "Working hours" (one or
more periods `HH:MM-HH:MM` separated by commas, default `09:00-12:30, 14:00-18:00`),
"Default task length in minutes" (5 to 240, default 30) and "Break duration between tasks in minutes" (0 to 60, default 10).
The description of "Default task length in minutes" SHALL say that it is planned for a task without an estimate or duration
tag (see planning-boards "Timetable placement rule").
A value SHALL be committed when its input is left. Working hours that are not periods of this form,
or whose periods end before they start or overlap, and numbers outside their range, SHALL be
rejected with a notice and the previous value restored; empty SHALL mean the default. Changing
these settings SHALL NOT change any list file.

#### Scenario: Day planning section
- **WHEN** the user opens "Planning, focus & motivation" in the plugin's settings on a new installation
- **THEN** "Day planning" comes after "Reminders" and offers "Working hours" with `09:00-12:30, 14:00-18:00`, "Default task length in minutes" with 30 and "Break duration between tasks in minutes" with 10

#### Scenario: Change the working hours
- **WHEN** the user sets "Working hours" to `8:00-16:00` and leaves the input
- **THEN** the setting is saved as `08:00-16:00` and the next "Fit my day" proposes times between 08:00 and 16:00

#### Scenario: Invalid working hours
- **GIVEN** "Working hours" is `09:00-12:30, 14:00-18:00`
- **WHEN** the user enters `9-25` or `14:00-12:00` or `09:00-13:00, 12:00-18:00` and leaves the input
- **THEN** a notice explains the format and the setting stays `09:00-12:30, 14:00-18:00`

#### Scenario: Empty means default
- **WHEN** the user clears "Working hours" and leaves the input
- **THEN** the setting is `09:00-12:30, 14:00-18:00`

#### Scenario: Description of the default length
- **WHEN** the user looks at "Default task length in minutes"
- **THEN** its description reads "Minutes planned for a task without an estimate or duration tag (5 to 240 minutes)."

#### Scenario: Length out of range
- **GIVEN** "Default task length in minutes" is 30
- **WHEN** the user enters `0` and leaves the input
- **THEN** a notice names the range and the setting stays 30

#### Scenario: No break
- **GIVEN** "Break duration between tasks in minutes" is 0 and a free working day from 09:00
- **WHEN** two 30-minute tasks are proposed
- **THEN** they are proposed for 09:00–09:30 and 09:30–10:00

#### Scenario: Settings do not touch files
- **GIVEN** the line `- [ ] a 📅 2026-12-21 ⏰ 10:10 [proposed::yes]`
- **WHEN** the user changes "Working hours" to `13:00-17:00`
- **THEN** the line is unchanged

### Requirement: Folder settings

The page "Folders & files" SHALL start with the group "Folders", which SHALL offer "Task folder", "Memo folder", "Goal folder"
(see "Goal folder setting") and "Template folder" (see "Template folder setting"). The link to the page SHALL show these
four folders in this order, one per line, so that they can be read without opening it, and SHALL follow a change. The folder inputs SHALL suggest existing vault folders while typing and SHALL save only when the
input is left, Enter is pressed or a suggestion is picked, so that no half-typed folder is used. An
empty input SHALL mean the default folder; `/` SHALL mean the vault root. A description at the start of "Folders" SHALL say that tasks and other items are stored there, what `/` means and that
changing a folder does not move its files. After a change, the lists
SHALL be re-read from the new folder. Folders SHALL only be created when content is written there.

#### Scenario: Folders on their page
- **WHEN** the user opens "Folders & files"
- **THEN** its first group "Folders" offers "Task folder", "Memo folder", "Goal folder" and "Template folder"

#### Scenario: Folders on the link
- **GIVEN** a new English installation
- **THEN** the link "Folders & files" shows `Projects/Tasks`, `Projects/Memos`, `Projects/Goals` and `Projects/Templates`, one per line
- **WHEN** the user changes "Memo folder" to `Notes` and goes back
- **THEN** the link shows `Notes` in place of `Projects/Memos`

#### Scenario: Move the task folder
- **WHEN** the user types `Areas/Tasks` and leaves the field
- **THEN** the lists are read from `Areas/Tasks` and no folder is created yet

#### Scenario: Folder suggestions
- **GIVEN** the vault has the folders `Areas` and `Areas/Tasks`
- **WHEN** the user types `Area` in "Task folder"
- **THEN** both folders are suggested, and picking `Areas/Tasks` saves it

#### Scenario: Half-typed folder is not used
- **WHEN** the user types `Area` in "Task folder" without leaving the field
- **THEN** the lists are still read from the previous folder

#### Scenario: Save with Enter
- **WHEN** the user types `Areas/Tasks` in "Task folder" and presses Enter
- **THEN** the lists are read from `Areas/Tasks`

#### Scenario: Empty means the default
- **GIVEN** the interface is English
- **WHEN** the user clears "Memo folder" and leaves the field
- **THEN** the memos are read from `Projects/Memos`

#### Scenario: Vault root
- **WHEN** the user enters `/` in "Memo folder" and leaves the field
- **THEN** the Markdown files in the vault root and its subfolders are the memos

#### Scenario: Folder created on write
- **GIVEN** the task folder was changed to `Areas/Tasks`, which does not exist
- **WHEN** the user creates a list
- **THEN** the folder `Areas/Tasks` is created with the list file in it

### Requirement: Grouping rule settings

The settings SHALL have the page "Task groups" that edits the grouping
rules (see list-boards "Grouping rules"): one row per rule, in order, without a visible name and with
the "Header" and "Match" fields starting at the left edge, then an "Enabled" toggle and controls to move
and delete the rule: in Obsidian 1.13 and later the list's drag handle (or Alt+Up/Down) and delete button; in
older versions "Move up", "Move down" and "Delete" buttons. The description above the rules SHALL have a button "Add
group", which adds a rule at the end and focuses its "Header"; the rules SHALL follow it in the same box. Without rules, the list SHALL say
what a rule does. While the user types in
"Match", the tags of the tasks and their parent tags SHALL be suggested as in the task drawer (see
task-detail "Tag suggestions"); picking one SHALL fill in `#tag`. Each row SHALL show a hint that names
the `#tag` form; a "Match" value that is not a supported expression SHALL mark the field and the hint,
without moving the row's fields and buttons. Changes SHALL be saved immediately and SHALL update an
open view.

#### Scenario: Add a rule
- **WHEN** the user clicks "Add group", types "Work" as header and `#Work` as match
- **THEN** the setting `groupingRules` is `[{ enabled: true, header: "Work", match: "#Work" }]` and an open view with "Group by grouping rules" chosen shows "Work" above tasks tagged `#Work`

#### Scenario: Reorder, disable and delete rules
- **GIVEN** the rules "A" and "B"
- **WHEN** the user moves "B" up
- **THEN** the rules are "B", "A"
- **WHEN** the user turns "Enabled" off for "B" and deletes "A"
- **THEN** the only rule is "B", disabled

#### Scenario: Number of task groups on the link
- **GIVEN** two grouping rules, one of them disabled
- **WHEN** the user opens the plugin's settings tab
- **THEN** the link "Task groups" shows "2 task groups"
- **WHEN** the user deletes one and goes back
- **THEN** the link shows "1 task group"
- **WHEN** the user deletes the other and goes back
- **THEN** the link shows "0 task groups"

#### Scenario: Tag suggestions for the match
- **GIVEN** tasks are tagged `#work` and `#Projects/External`
- **WHEN** the user types `#` in a rule's "Match" field
- **THEN** `#work`, `#Projects/External` and its parent `#Projects` are suggested
- **WHEN** the user types `#pro` and picks `#Projects`
- **THEN** the field holds `#Projects` and the rule is saved with that match

#### Scenario: Unsupported match
- **WHEN** the user types `Work` as match
- **THEN** the field and the row's hint ("Match a tag, such as #Work …") are marked, and the fields and buttons stay where they were

### Requirement: Hidden tag settings

The settings SHALL have the page "Hidden tags" that edits the tags left out of the sidebar's "Tags" and of task rows (see
sidebar "Hidden tags" and task-rows "Hidden tags on rows"): one row per tag with a field for the tag, the toggle "Include
sub-tags" (on for a new row), which also hides the tags nested below it, and a delete button. The description above the rows
SHALL have a button "Add tag", which adds a row at the end and focuses its field. The field SHALL suggest the tags of the
tasks and their parent tags, as a grouping rule's "Match" does; the tag may be typed with or without `#`. A row with an
invalid tag, or with the tag of an earlier row (case ignored), SHALL be marked with the reason and hide nothing; an empty
row hides nothing either. Changes SHALL be saved immediately and SHALL update an open view. No tag is hidden at first.

The link to the page SHALL show how many tags are hidden, not counting rows that hide nothing: "0 hidden tags", "1 hidden
tag", "2 hidden tags".

#### Scenario: Hide a tag
- **WHEN** the user clicks "Add tag" and types `#work`
- **THEN** the setting `hiddenTags` is `[{ tag: "work", includeSubtags: true }]` and an open view shows neither `#work` nor `#work/calls` in "Tags" and on task rows
- **WHEN** the user turns "Include sub-tags" off
- **THEN** `#work/calls` is shown again
- **WHEN** the user deletes the row
- **THEN** `#work` is shown again as well

#### Scenario: Number on the link
- **GIVEN** no tag is hidden
- **THEN** the link "Hidden tags" shows "0 hidden tags"
- **WHEN** the user hides one tag, then a second one
- **THEN** it shows "1 hidden tag", then "2 hidden tags"

#### Scenario: Invalid or repeated tag
- **GIVEN** the rows `#work`, `#Work` and an empty one
- **THEN** only the second row is marked, as a repeat
- **WHEN** the user changes the first row to `#123`
- **THEN** the first row is marked as not a valid tag, and the second one no longer is

### Requirement: Special files

The page "Folders & files" SHALL have, after "Folders", the group "Special files" with the paths of the files that the
plugin writes itself: "Focus log file" (see "Focus log file setting"), "Activity log file" and "Deleted tasks file" (see
"History settings"), in this order: first the file kept among the notes, then the two in the plugin's folder by default. Each SHALL
also be offered with the settings of its area, "Focus log file" under "Focus timer" and the other two under "History"; both places SHALL show and change the same setting. A description at
its start SHALL say that these files are never shown as lists, that changing a path does not move the old file, and that the
plugin's folder is deleted when the plugin is uninstalled and not synced by every sync tool. The tooltip of each input SHALL show the whole path in it, or its default path
while it is empty, since a path can be wider than the input; the input's accessible name SHALL stay the name of the setting.

#### Scenario: Special files section
- **WHEN** the user opens "Folders & files"
- **THEN** "Special files" after "Folders" has a description and offers "Focus log file", "Activity log file" and "Deleted tasks file"

#### Scenario: Same setting in both places
- **WHEN** the user sets "Activity log file" under "Special files" to `Projects/Log`
- **THEN** "Activity log file" under "History" shows `Projects/Log.md`
- **WHEN** the user sets "Focus log file" under "Focus timer" to `Journal/Focus`
- **THEN** "Focus log file" under "Special files" shows `Journal/Focus.md`

#### Scenario: Path of the focus log in the tooltip
- **GIVEN** "Focus log file" is `Projects/Focus log.md`
- **THEN** the tooltip of its input shows `Projects/Focus log.md`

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

### Requirement: Validating field names

A name SHALL be committed when the
input is left; empty means the default. Names containing `[`, `]`, `::` or a line break, and names
that duplicate another field's configured name (case-insensitive), SHALL be rejected with a notice and
the previous value restored. A name that is only another field's built-in name SHALL be accepted (see
task-file-format "Configurable field names").

#### Scenario: Duplicate field name
- **WHEN** the user sets the urgent field name to `Important`
- **THEN** a notice explains the rule and the urgent field name is restored

#### Scenario: Another field's built-in name
- **GIVEN** the important field is named `important`
- **WHEN** the user sets the urgent field name to `重要`
- **THEN** the name is accepted and saved

#### Scenario: Empty means the default name
- **GIVEN** the interface is English and the important field name is `prio`
- **WHEN** the user clears the input and leaves it
- **THEN** the important field name is `important`

#### Scenario: Invalid characters
- **WHEN** the user sets the order field name to `pos]`, `a::b` or a name with a line break
- **THEN** the notice "Field names must not be empty, must differ from each other and must not contain [, ] or ::" is shown and the previous name is restored

#### Scenario: Committed when leaving the input
- **WHEN** the user types `prio` in the important field input without leaving it
- **THEN** the important field name is unchanged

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

### Requirement: Quick add settings and help

"Quick add languages", in "General" right after "Language", SHALL open a page with one toggle per language (Chinese,
English, German) as described in quick-add-parsing. The link SHALL show the names of the languages turned on, or "None",
and on a second line how many more are available, unless all are turned on. At the end of the settings tab there SHALL be a "Help & quick syntax" section about quick syntax, tag filters,
search, mouse/touch actions and keyboard shortcuts.

#### Scenario: Turn off Chinese
- **WHEN** the user turns off Chinese
- **THEN** new tasks no longer recognize Chinese keywords

#### Scenario: Language toggles
- **WHEN** the user opens "Quick add languages"
- **THEN** the page has one toggle each for Chinese, English and German, each describing the keywords of its language

#### Scenario: Languages on the link
- **GIVEN** Chinese and English are turned on
- **THEN** the link "Quick add languages" shows "Chinese (中文), English" and below it "1 more available"
- **WHEN** the user turns off both
- **THEN** the link shows "None" and "3 more available"
- **WHEN** the user turns on all three
- **THEN** the link shows only their names

#### Scenario: Help section
- **WHEN** the user scrolls to the end of the settings tab
- **THEN** a "Help & quick syntax" section explains quick syntax, tag filters, search, mouse and touch actions and keyboard shortcuts

### Requirement: Quirks and workarounds

Before "Help & quick syntax", the settings tab SHALL have a "Quirks & workarounds"
section with a description, holding settings for workarounds of Obsidian behavior. Its setting "Keep
suggestion popups in place" SHALL choose on which devices suggestion popups keep their place (main-view
"Stable suggestion popups"): "On" (the default), "Desktop only", "Mobile only" or "Off", as for
"Click selects a single task in batch mode", taking effect for the next popup without reopening the view.

#### Scenario: Quirks section
- **WHEN** the user opens the settings tab
- **THEN** a described "Quirks & workarounds" section comes before "Help & quick syntax", with "Keep suggestion popups in place" set to "On"

#### Scenario: Turning off stable suggestion popups
- **WHEN** the user sets "Keep suggestion popups in place" to "Off"
- **THEN** suggestion popups are placed by Obsidian again for every change of their suggestions
- **AND** the setting is still "Off" after Obsidian restarts

#### Scenario: Stable suggestion popups per device
- **GIVEN** "Keep suggestion popups in place" is "Desktop only"
- **THEN** suggestion popups keep their place in Obsidian for desktop, and are placed by Obsidian in its mobile app

### Requirement: View preferences

Layout choices made in the view SHALL be saved as settings: sort mode, "Hide completed" per section
group, the "All" layout, the layouts of "My day" and "My week", the day span of "My day", list and tag tree display, collapsed sidebar
groups, sidebar width, list order, automatically assigned list colors and colors and icons saved by
earlier versions, pinned lists and tags, the grouping chosen with "Groups", whether task rows show tags, lists and dates, and whether calendar events are shown.

#### Scenario: Preferences survive a restart
- **GIVEN** the user collapsed "Tags" and chose "7 days" in "My day"
- **WHEN** Obsidian restarts
- **THEN** "Tags" is still collapsed and "My day" shows 7 days

#### Scenario: Board preferences survive a restart
- **GIVEN** the user chose the kanban layout for "All", the sort mode "Manual" and turned "Hide completed" off in "My day"
- **WHEN** Obsidian restarts
- **THEN** "All" uses the kanban layout, the sort mode is "Manual" and "My day" shows completed tasks

#### Scenario: Sidebar preferences survive a restart
- **GIVEN** the user resized the sidebar, showed lists as a tree, reordered the lists, changed the color and icon of `Work` and pinned `Work` and `#urgent`
- **WHEN** Obsidian restarts
- **THEN** the sidebar has the same width, tree display, list order, appearance of `Work` and favorites

#### Scenario: Planning board layouts survive a restart
- **GIVEN** the user chose the board layout in "My week" and left "My day" in the list layout
- **WHEN** Obsidian restarts
- **THEN** "My week" shows the timeline and "My day" shows day cards

#### Scenario: Events choice survives a restart
- **GIVEN** the user chose "Hide events" in "My day"
- **WHEN** Obsidian is restarted
- **THEN** the planning boards still hide calendar events

### Requirement: Accessibility page

The settings SHALL have the page "Accessibility", the first of the linked pages, with the settings that can get in
the way of screen readers or of using the keyboard alone. Each of them SHALL also stay on the page of its area, with the same
value and description on both pages, and its description SHALL end with a paragraph of its own on that effect. The
page SHALL start with the description that its link also shows, followed by these groups:

- "Keyboard": "Tab and Shift+Tab indent tasks"
- "Motion": "Animate completing a task"
- "Touch and mouse": "Swipe actions", "Open task details by double-click", "Edit task titles by double-click" and "Click selects a single task in batch mode"

#### Scenario: Description on the page
- **WHEN** the user opens the page "Accessibility"
- **THEN** it starts with the description "Settings that can get in the way of screen readers or of using the keyboard alone. Each is also on the page of its area."

#### Scenario: Same settings on both pages
- **WHEN** the user sets "Tab and Shift+Tab indent tasks" to "On" on the page "Accessibility"
- **THEN** it is also "On" on the page "Adding & editing tasks", where its description has the same second paragraph

### Requirement: Working with tasks

The page "Adding & editing tasks" SHALL end with the settings for how the view responds to touch, mouse and keyboard input. They
SHALL have these groups, in this order, each setting with a description:

- "Task rows": "Swipe actions", "Open task details by double-click", "Edit task titles by double-click", "Tab and Shift+Tab indent tasks" and "Animate completing a task"
- "Task rows: Drag and drop": "Drop on the right half to make a subtask" and "Ask before subtasks become top-level tasks"
- "Task rows: Batch mode": "Click selects a single task in batch mode" and "Batch selection"

"Swipe actions" SHALL be a toggle (on by default), described as "On touchscreens, swipe a task to the
right to complete it or to the left to open its menu." (see mobile "Where swipes apply").

Where "Tab and Shift+Tab indent tasks" is on, Tab and Shift+Tab act as Alt+→ and
Alt+← on tasks (see task-operations, "Tab as an indent key").

"Open task details by double-click", "Edit task titles by double-click", "Tab and Shift+Tab indent tasks", "Animate completing a task",
"Drop on the right half to make a subtask" and "Click selects a single task in batch mode" SHALL be
selectors with the choices "On", "Desktop only", "Mobile only" and "Off" (saved as `on`, `desktop`, `mobile` and `off`):
every device for "On", the desktop app for "Desktop only", Obsidian's mobile app for "Mobile only".
"Click selects a single task in batch mode" SHALL be "Desktop only" by default, "Open task details by double-click" and "Tab and Shift+Tab indent tasks" "Off", the others "On".

Where "Open task details by double-click" is on, a click on a task row only selects the task and a double-click opens its
details (see task-rows, "Opening details by double-click"). Where "Edit task titles by double-click" is on, a double-click on a task's title edits it in place; elsewhere a click
on the title opens the task's details at once (see task-rows, "Editing a title by double-click"). Where
"Animate completing a task" is off, a task checked with its circle is completed at once, without the checking animation (see task-rows, "Checking
animation").

Where "Drop on the right half to make a subtask" is on, the row of a top-level task is split while a task is
dragged over it: a task dropped on its right half becomes its subtask, and a subtask dropped on the left half of its line
becomes a top-level task (see task-operations, "Making a task a subtask by drag and drop", and task-rows, "Drop area
hints"); elsewhere the whole line reorders or moves a top-level task and nests a subtask.
"Ask before subtasks become top-level tasks" SHALL be a toggle (on by default). Where it is on, dropping a batch selection where its subtasks
would become top-level tasks asks first (see task-rows, "Dragging a batch selection"); the dialog's "Do not ask in the
future" turns it off.

Where "Click selects a single task in batch mode" is on, a plain click on a task in batch mode selects only that task, as
in file managers (see task-rows, "Batch range selection"); elsewhere a click adds or removes the task like Ctrl+Click. A
saved value from when the setting was a toggle SHALL be read as "On" (`true`) or "Off" (`false`), as SHALL one of "Tab and Shift+Tab indent tasks". "Batch selection" SHALL be
a selector with the choices "Per view" and "All views" (saved as `view` and `global`; "Per view" by default): whether each
view keeps a batch selection of its own or all views share one (see task-rows, "Batch selection per view" and "Global batch
selection").

Changes SHALL be saved immediately and apply to an open view.

#### Scenario: Groups for working with tasks
- **WHEN** the user opens "Adding & editing tasks" in the plugin's settings
- **THEN** "Task rows" offers "Swipe actions", which is on, "Edit task titles by double-click" and "Animate completing a task" with the choices "On", "Desktop only", "Mobile only" and "Off" and "On" chosen, and "Open task details by double-click" and "Tab and Shift+Tab indent tasks" with the same choices and "Off" chosen
- **AND** "Task rows: Drag and drop" offers "Drop on the right half to make a subtask" with the same choices and "On" chosen, and "Ask before subtasks become top-level tasks", which is on
- **AND** "Task rows: Batch mode" offers "Click selects a single task in batch mode" with the same choices and "Desktop only" chosen, and "Batch selection" with the choices "Per view" and "All views" and "Per view" chosen

#### Scenario: Turning on single selection by click
- **GIVEN** the Quiet Tasks view is open in batch mode with two tasks selected
- **WHEN** the user sets "Click selects a single task in batch mode" to "On" and clicks a third task
- **THEN** only the third task is selected, and the setting is still "On" after a restart

#### Scenario: Single selection by click on some devices
- **GIVEN** "Click selects a single task in batch mode" is "Desktop only"
- **WHEN** the user clicks two tasks in batch mode in the desktop app
- **THEN** only the second task is selected
- **WHEN** the user does the same in Obsidian's mobile app
- **THEN** both tasks are selected

#### Scenario: Checking animation on by default
- **WHEN** the user opens "Adding & editing tasks" on a new installation
- **THEN** "Animate completing a task" has a description and "On" is chosen

#### Scenario: Turning off the checking animation
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user sets "Animate completing a task" to "Off" and checks a task with its circle
- **THEN** the task is completed at once, and the setting is still "Off" after a restart

#### Scenario: Checking animation on some devices
- **GIVEN** "Animate completing a task" is "Desktop only"
- **WHEN** the user checks a task with its circle in the desktop app
- **THEN** the animation plays before the task is completed
- **WHEN** the user does the same in Obsidian's mobile app
- **THEN** the task is completed at once

#### Scenario: Nesting by drop on some devices
- **GIVEN** "Drop on the right half to make a subtask" is "Mobile only"
- **WHEN** the user drags a task onto the right half of another task's line in the desktop app
- **THEN** it is placed before that task and stays a top-level task, and the setting is still "Mobile only" after a restart

#### Scenario: Title editing on some devices
- **GIVEN** "Edit task titles by double-click" is "Mobile only"
- **WHEN** the user double-clicks a task's title in the desktop app
- **THEN** the task's details open at the first click and the title is not edited, and the setting is still "Mobile only" after a restart
- **WHEN** the user does the same with a mouse in Obsidian's mobile app
- **THEN** the title is edited in place

#### Scenario: Saved value of the former toggle
- **GIVEN** the settings file saves "Click selects a single task in batch mode" or "Tab and Shift+Tab indent tasks" as `true` or `false`
- **WHEN** the plugin starts
- **THEN** the setting is "On" or "Off"

#### Scenario: Swipe setting from an earlier version
- **GIVEN** settings saved by a version without "Swipe actions"
- **WHEN** the user opens "Adding & editing tasks" in the settings
- **THEN** "Swipe actions" is on

#### Scenario: Swipe setting updates the open view
- **GIVEN** a touch device with the Quiet Tasks view open
- **WHEN** the user turns "Swipe actions" off and returns to the view
- **THEN** swiping a row no longer completes the task, without reopening the view

### Requirement: Initial values of unsaved settings

A setting has no saved value when the settings file does not exist, cannot be read, or does not
contain that setting. When the plugin starts and "Task folder", "Memo folder", "Default list for incoming tasks"
(`Inbox`, in Chinese `收件箱`), a Markdown field name or the quick-add languages have no saved value, the plugin SHALL choose an initial value as the
following requirements describe and save it right away. Saved values SHALL NOT be changed, and later changes of Obsidian's language SHALL
NOT change them.

#### Scenario: New English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the folders `Projects/Tasks` and `Projects/Memos`, the English field names and both quick-add
  languages are saved

#### Scenario: Unreadable settings file
- **GIVEN** the settings file cannot be read, there is no backup of it, Obsidian is in English and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the folders `Projects/Tasks` and `Projects/Memos`, the English field names and both quick-add languages are saved

#### Scenario: Saved values are kept
- **GIVEN** the settings file contains all folders, field names and quick-add languages
- **WHEN** the plugin starts
- **THEN** none of them is changed

#### Scenario: Language change does not change saved values
- **GIVEN** the plugin started once in English and saved `Projects/Tasks`
- **WHEN** Obsidian is switched to Chinese and restarted
- **THEN** the task folder stays `Projects/Tasks`

### Requirement: Initial folders

The initial "Task folder" / "Memo folder" SHALL be `时序/事项` / `时序/备忘录` if that folder exists in
the vault, otherwise the default of the interface language (`Projects/Tasks` / `Projects/Memos` in English).

#### Scenario: Existing Chinese task folder
- **GIVEN** there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** "Task folder" is saved as `时序/事项` and the Chinese field names are saved

#### Scenario: Saved folder is kept
- **GIVEN** the settings file contains the task folder `Work/Tasks` but no memo folder, and
  Obsidian is in English
- **WHEN** the plugin starts
- **THEN** the task folder stays `Work/Tasks` and the memo folder `Projects/Memos` is saved

#### Scenario: New Chinese vault
- **GIVEN** Obsidian is in Chinese, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** "Task folder" is saved as `项目/事项` and "Memo folder" as `项目/备忘录`

#### Scenario: Existing Chinese memo folder in an English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/备忘录` but not `时序/事项`
- **WHEN** the plugin starts
- **THEN** "Memo folder" is saved as `时序/备忘录` and "Task folder" as `Projects/Tasks`

### Requirement: Initial field names

The field names (important, urgent, shelved, proposed, postponed, order, estimate, spent and the word for "yes") SHALL be treated as
unsaved one by one; a saved name that is not a valid field name SHALL count as unsaved. Missing names
SHALL be taken from a built-in set (English or Chinese). If no field name is saved, the plugin SHALL
use the Chinese names if an older installation is detected (the settings file contains any other
setting, or `时序/事项` or `时序/备忘录` exists in the vault), otherwise the names of the interface
language.

#### Scenario: Settings saved before field names existed
- **GIVEN** Obsidian is in English and the settings file contains other settings but no field names
- **WHEN** the plugin starts
- **THEN** the Chinese field names `重要`, `紧急`, `搁置`, `建议`, `顺延`, `排序`, `预计`, `耗时` and `是` are saved

#### Scenario: New vault uses the interface language
- **GIVEN** Obsidian is in English, there is no settings file and no `时序/事项` or `时序/备忘录` folder
- **WHEN** the plugin starts
- **THEN** the field names `important`, `urgent`, `shelved`, `proposed`, `postponed`, `order`, `estimate`, `spent` and `yes` are saved

#### Scenario: Older installation detected by folder
- **GIVEN** Obsidian is in English, there is no settings file and the vault contains `时序/事项`
- **WHEN** the plugin starts
- **THEN** the Chinese field names are saved

#### Scenario: Invalid saved name counts as unsaved
- **GIVEN** the saved field names are `important`, `urgent`, `shelved`, `proposed`, `postponed`, `order`, `estimate`, `spent` and `yes`, but the order name is saved as `po[s`
- **WHEN** the plugin starts
- **THEN** the order field name is saved as `order` and the other names stay unchanged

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

### Requirement: Initial and saved quick-add languages

The initial quick-add languages SHALL be Chinese and English; German SHALL start turned off. Unsupported values in the saved quick-add languages SHALL be dropped. A saved empty list (all
languages turned off) SHALL be kept.

#### Scenario: All languages turned off
- **GIVEN** the user turned off all quick-add languages
- **WHEN** Obsidian restarts
- **THEN** all languages are still off

#### Scenario: Unsupported value dropped
- **GIVEN** the saved quick-add languages are English and `fr`
- **WHEN** the plugin starts
- **THEN** the saved quick-add languages become English only

#### Scenario: No saved languages
- **GIVEN** the settings file contains other settings but no quick-add languages
- **WHEN** the plugin starts
- **THEN** Chinese and English are saved as quick-add languages

### Requirement: List property names

The list icon, list color, list goal, list default date and list default tags property names SHALL
default to `icon`, `color`, `goal`, `default-date` and `default-tags` in every interface language. Only the configured
property names SHALL be read; changing them SHALL NOT rewrite existing files. A property name SHALL
be committed when the input is left; empty means the default. Names containing `:` or a line break,
starting with `#` or `-`, or equal to another list property name (case-insensitive) SHALL be
rejected with a notice and the previous value restored.

#### Scenario: Rename the color property
- **GIVEN** a list file has `color: teal` and the color property is renamed to `qx-color`
- **THEN** the list no longer reads `color: teal` and the file is not changed

#### Scenario: Name used by the other property
- **GIVEN** the icon property is named `icon`
- **WHEN** the user enters `Icon` as the color property name and leaves the input
- **THEN** a notice is shown and the color property name stays `color`

#### Scenario: Rename the default tags property
- **GIVEN** a list file has `default-tags: [out]` and the default tags property is renamed to `task-tags`
- **THEN** the list has no default tags and the file is not changed

#### Scenario: Default date name used by another property
- **GIVEN** the color property is named `color`
- **WHEN** the user enters `color` as the default date property name and leaves the input
- **THEN** a notice is shown and the default date property name stays `default-date`

### Requirement: Storing the list appearance

"Folders & files" SHALL end with the group "List files", whose first setting is the toggle "Store list appearance in
frontmatter", off by default, right before "Write list figures to frontmatter".
While it is on, the plugin SHALL read list colors and icons from the list files' frontmatter and
write the ones applied in "Edit list" there (see task-lists "List appearance in the
frontmatter" and "Writing the list appearance"). It SHALL also read and write the layout and the columns of a list there (see task-lists "Layout and
columns in the frontmatter"), and its description SHALL say so. While it is off, "Apply" SHALL save the color and
icon in the settings only, list files SHALL NOT be changed for them, and the icon and color
properties in list files SHALL be ignored. Switching the toggle SHALL NOT rewrite files or move
values between the files and the settings. The toggle SHALL NOT affect a list's defaults for new
tasks, which are always read from and written to the list file (see task-lists "List defaults in
the frontmatter").

#### Scenario: Off by default
- **GIVEN** a new installation
- **WHEN** the user applies teal and the star icon to the list `Home`
- **THEN** `Home` is shown teal with the star icon, the choice is saved in the settings and
  `Home.md` is unchanged

#### Scenario: Frontmatter ignored while off
- **GIVEN** the toggle is off, the settings save green for `Work` and `Work.md` has `color: teal`
- **THEN** `Work` is green

#### Scenario: Turn it on
- **GIVEN** `Work.md` has `color: teal` and the settings save green for `Work`
- **WHEN** the user turns on "Store list appearance in frontmatter"
- **THEN** `Work` is teal and no file is changed

#### Scenario: Defaults are not covered
- **GIVEN** the toggle is off and `Work.md` has `default-date: today`
- **THEN** the list `Work` has the default date "Today"

#### Scenario: Description names the layout
- **THEN** the description of "Store list appearance in frontmatter" says that a list's color, icon, layout and grouping are kept in its file

### Requirement: List figures setting

"List files" on the page "Folders & files" SHALL have the toggle "Write list figures to frontmatter", off by default, right
after "Store list appearance in frontmatter", with the description "Open and
completed tasks, progress, next date and last completion as `tasks-…` properties, for Bases and
Dataview. Updated when a list changes in Quiet Tasks; values you change by hand are overwritten."
Right under it the row
"List figures in all lists" SHALL have the buttons "Update all lists" and "Create list dashboard",
both disabled while the toggle is off, and "Remove from all lists" (see list-figures "Figures in all
lists" and "List dashboard"). The toggle SHALL be independent of "Store list appearance in
frontmatter". Switching it SHALL NOT change a file unless the user confirms the question it asks.
"Reset to defaults" on the field names page SHALL NOT change the toggle.

#### Scenario: Off by default
- **GIVEN** a new installation
- **WHEN** the user adds a task to the list `Home`
- **THEN** `Home.md` has no property whose name starts with `tasks-`

#### Scenario: Buttons while off
- **GIVEN** the toggle is off
- **THEN** "Update all lists" and "Create list dashboard" are disabled and "Remove from all lists" is enabled

#### Scenario: Independent of the appearance toggle
- **GIVEN** "Store list appearance in frontmatter" is off and "Write list figures to frontmatter" is on
- **WHEN** the user completes a task of `Home`
- **THEN** `Home.md` gets its figures and no `icon` or `color` property

#### Scenario: Turning on asks before writing
- **WHEN** the user turns the toggle on
- **THEN** a dialog asks "Write figures to all N lists now?" and no file is changed before the user answers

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

### Requirement: Settings backups

The plugin SHALL keep numbered backups of the settings file (`data.json`) next to it:
`data.json.backup1` is the newest, higher numbers are older. When settings are saved and there is no
`data.json.backup1` or it is at least 3 hours old, the plugin SHALL back up the saved settings as
`data.json.backup1` after giving each older backup the next number. "Backups of the settings file"
under "Backups" on the settings page "History & backups" SHALL set how many are kept, from 1 to 9 (2 by default), or
"Off". When settings are saved, backups above that number SHALL be deleted. A backup that fails
SHALL NOT keep the settings from being saved. When feed addresses move to secret storage, all
backups SHALL be replaced by one of the settings without the addresses.

#### Scenario: First backup
- **GIVEN** there are no backups
- **WHEN** a setting is changed
- **THEN** `data.json.backup1` holds the same settings as `data.json`

#### Scenario: Saved again soon
- **GIVEN** `data.json.backup1` was made 2 hours ago
- **WHEN** a setting is changed
- **THEN** the backups stay as they are

#### Scenario: Oldest backup replaced
- **GIVEN** two backups are kept and exist, the newest made 3 hours ago
- **WHEN** a setting is changed
- **THEN** `data.json.backup1` holds the new settings, `data.json.backup2` those of the former `data.json.backup1`, and there is no third backup

#### Scenario: Fewer backups
- **GIVEN** there are three backups
- **WHEN** the user sets "Backups of the settings file" to 1
- **THEN** only `data.json.backup1` is left; with "Off" none is

#### Scenario: Backup fails
- **GIVEN** `data.json.backup1` cannot be written
- **WHEN** a setting is changed
- **THEN** the change is saved in `data.json`

#### Scenario: Addresses moved to secret storage
- **GIVEN** the backups contain the address of a calendar feed
- **WHEN** the user turns on "Keep addresses out of the settings file"
- **THEN** no backup contains the address

### Requirement: Restoring the settings from a backup

When the plugin starts and the settings file is missing, damaged or holds no settings, the plugin
SHALL save the newest readable backup as the settings file and use its settings, before it looks for
data of the former plugin. A notice that stays until it is clicked SHALL say so and name the date and
time of the backup. The backups SHALL stay. A settings file that exists but cannot be opened SHALL NOT
be replaced by a backup.

#### Scenario: Damaged settings file
- **GIVEN** the settings file is only partly written and `data.json.backup1` has a daily goal of 4
- **WHEN** the plugin starts
- **THEN** the daily goal is 4 and a notice names the date and time of the backup

#### Scenario: Missing settings file
- **GIVEN** there is no settings file and `data.json.backup1` has a daily goal of 4
- **WHEN** the plugin starts
- **THEN** the daily goal is 4 and is saved in the settings file

#### Scenario: Damaged backup
- **GIVEN** there is no settings file and `data.json.backup1` is damaged
- **WHEN** the plugin starts
- **THEN** the settings of the next readable backup are restored

#### Scenario: Readable settings file
- **GIVEN** the settings file is readable and differs from `data.json.backup1`
- **WHEN** the plugin starts
- **THEN** the settings of the settings file are used and no notice is shown

#### Scenario: Locked settings file
- **GIVEN** another program keeps the settings file from being opened
- **WHEN** the plugin starts
- **THEN** no backup is restored

#### Scenario: Backup before former data
- **GIVEN** the settings file is missing, there is a backup, and the folder of the former plugin `shixu` still exists
- **WHEN** the plugin starts
- **THEN** the settings of the backup are restored, not those of the former plugin

### Requirement: Status bar settings

The page "Planning, focus & motivation" SHALL end with the group "Status bar" with
"Show today's progress" (a toggle, on by default) and "Clicking the status bar item opens" (a dropdown with "Today
panel", the default, and "My day"). Both SHALL be saved immediately and take effect without a
restart. On phones, which have no status bar, the group SHALL say so and both settings SHALL be
disabled. The day span chosen in the Today panel SHALL be saved as a view preference of its own.

#### Scenario: Group on the page
- **WHEN** the user opens "Planning, focus & motivation" in the plugin's settings on the desktop
- **THEN** "Status bar" comes last and offers the toggle "Show today's progress", turned on, and the dropdown "Clicking the status bar item opens" with "Today panel" selected and "My day" as the other choice

#### Scenario: Click action saved
- **WHEN** the user sets "Clicking the status bar item opens" to "My day" and restarts Obsidian
- **THEN** a click on the status bar item opens "My day"

#### Scenario: Panel day span survives a restart
- **GIVEN** the user chose "3 days" in the Today panel
- **WHEN** Obsidian restarts
- **THEN** the Today panel shows 3 days

#### Scenario: Phones
- **WHEN** the user opens "Planning, focus & motivation" in the plugin's settings on a phone
- **THEN** both settings are disabled and a note says that phones have no status bar

### Requirement: Usage hint settings

The settings tab SHALL end "General" with "Usage hints", with a description, as a toggle (on by
default) and, in the same row, a "Reset hints" button. Turning the toggle off SHALL close a shown hint
and show no more hints until it is turned on again. "Reset hints" SHALL open a confirmation dialog
"Reset hints?" with the message "Hints you dismissed or turned off will be shown again when they
apply." and the buttons "Cancel" and "Reset". Confirming SHALL make every hint enabled and never shown
again, as in a new installation, without changing the toggle; cancelling SHALL change nothing.
Changes SHALL be saved immediately.

#### Scenario: Hint settings row
- **WHEN** the user opens the plugin's settings tab of a new installation
- **THEN** the last row of "General" is "Usage hints", with a description, turned on, and a "Reset hints" button next to the toggle

#### Scenario: Turning hints off
- **GIVEN** a hint is shown in the view
- **WHEN** the user turns "Usage hints" off
- **THEN** the card closes, no hint is shown afterwards, and the toggle is still off after a restart

#### Scenario: Reset after confirmation
- **GIVEN** the user chose "Don't show again" on the batch actions hint
- **WHEN** the user clicks "Reset hints" and confirms with "Reset"
- **THEN** the batch actions hint is shown again the next time its pattern happens

#### Scenario: Cancelled reset
- **GIVEN** the user chose "Don't show again" on the batch actions hint
- **WHEN** the user clicks "Reset hints" and then "Cancel"
- **THEN** the batch actions hint stays off

#### Scenario: Reset keeps the toggle
- **GIVEN** "Usage hints" is off
- **WHEN** the user resets the hints
- **THEN** "Usage hints" is still off

### Requirement: Goal folder setting

"Folders" SHALL offer "Goal folder" after "Memo folder". It SHALL behave like the other folder inputs
(see "Folder settings"): it suggests vault folders, saves when the input is left, Enter is pressed or
a suggestion is picked, an empty input means the default folder and `/` the vault root, and the folder
is only created when a goal is created. A folder equal to the task folder or the memo folder SHALL be
rejected with a notice and the previous value restored. After a change the goals SHALL be re-read
from the new folder, and no file SHALL be moved or rewritten.

#### Scenario: Move the goal folder
- **WHEN** the user types `Planning/Goals` in "Goal folder" and leaves the field
- **THEN** the goals are read from `Planning/Goals` and no folder is created yet

#### Scenario: Empty means the default
- **GIVEN** the interface is English
- **WHEN** the user clears "Goal folder" and leaves the field
- **THEN** the goals are read from `Projects/Goals`

#### Scenario: Same folder as the tasks
- **GIVEN** the task folder is `Projects/Tasks`
- **WHEN** the user types `Projects/Tasks` in "Goal folder" and leaves the field
- **THEN** a notice says the goal folder must differ from the task and memo folders, and the previous folder is restored

#### Scenario: Links after moving the folder
- **GIVEN** the task `- [ ] a [goal::[[Ship v2]]]` and the goal note `Projects/Goals/Ship v2.md`
- **WHEN** the user sets "Goal folder" to `Planning/Goals`, which holds no such note
- **THEN** the list file is unchanged and the task shows `Ship v2` as an unknown goal

### Requirement: Goal field and property name settings

"Field names" SHALL offer, after the task fields, under "Goals": the name of the goal field; the names of
the goal properties for the period, the start date, the end date and the state; directly under the
state property the three state words for active, reached and dropped; and the names of the target and
unit properties. Each description SHALL list the English and Chinese defaults. "Reset to defaults"
SHALL restore them as well.

The goal field name SHALL follow "Validating field names" together with the other field names. A goal
property name SHALL be committed when its input is left; empty means the default; a name containing
`:` or a line break, starting with `#` or `-`, or equal to another goal property name (ignoring case)
SHALL be rejected with a notice and the previous value restored. A state word SHALL be committed when
its input is left; empty means the default; a word containing a line break or equal to another
configured state word (ignoring case) SHALL be rejected with a notice and the previous value
restored. Changing a name or word SHALL NOT rewrite any file: list files and goal notes are written
with the new names the next time the plugin saves that line or property.

#### Scenario: Inputs
- **GIVEN** the interface is English
- **WHEN** the user opens "Field names"
- **THEN** after the task fields, which end with the word for yes, there are inputs for the goal field, the period, start, end and state properties, the words for active, reached and dropped, and the target and unit properties, the goal field described with "Default: goal (English), 目标 (Chinese)."

#### Scenario: State words under the state property
- **WHEN** the user opens "Field names"
- **THEN** the inputs for the words for active, reached and dropped follow the state property input directly, before the target property

#### Scenario: Rename the goal field
- **GIVEN** a list file contains `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user sets the goal field name to `aim` and leaves the input
- **THEN** the file is unchanged, the task is still linked to `Ship v2`, and the line is written as `- [ ] a [aim::[[Ship v2]]]` the next time its list is saved

#### Scenario: Goal field name taken
- **GIVEN** the important field name is `important`
- **WHEN** the user sets the goal field name to `Important` and leaves the input
- **THEN** a notice explains the rule and the goal field name is restored

#### Scenario: Duplicate property name
- **GIVEN** the start property is named `start`
- **WHEN** the user sets the end property name to `Start` and leaves the input
- **THEN** a notice is shown and the end property name is restored

#### Scenario: Rename a property
- **GIVEN** a goal note has `owner-period: 2027-Q1` and `period: 2027-Q2`
- **WHEN** the user sets the period property name to `owner-period`
- **THEN** the goal has the period 2027-Q1 and the note is not changed

#### Scenario: Duplicate state word
- **GIVEN** the word for reached is `reached`
- **WHEN** the user sets the word for dropped to `Reached` and leaves the input
- **THEN** a notice is shown and the word for dropped is restored

#### Scenario: Reset
- **GIVEN** the interface is English, the goal field name is `aim` and the word for reached is `done`
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the goal field name is `goal` and the word for reached is `reached`

### Requirement: Initial goal settings

When the plugin starts and "Goal folder", the goal field name, a goal property name or a state word
has no saved value, the plugin SHALL choose an initial value and save it right away (see "Initial
values of unsaved settings"). The initial "Goal folder" SHALL be `时序/目标` if that folder or
`时序/事项` exists in the vault, otherwise the default of the interface language (`Projects/Goals` in
English). The goal field name SHALL be completed like the other field names (see "Initial field
names" and "Completing partly saved field names"). The goal property names and the state words SHALL
be the Chinese ones if the goal field name is `目标` after that, otherwise the English ones.

#### Scenario: New English vault
- **GIVEN** Obsidian is in English, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the goal folder `Projects/Goals`, the goal field name `goal`, the property names `period`, `start`, `end`, `state`, `target` and `unit` and the state words `active`, `reached` and `dropped` are saved

#### Scenario: New Chinese vault
- **GIVEN** Obsidian is in Chinese, there is no settings file and the vault has no Quiet Tasks folders
- **WHEN** the plugin starts
- **THEN** the goal folder `项目/目标`, the goal field name `目标`, the property names `周期`, `开始`, `结束`, `状态`, `目标值` and `单位` and the state words `进行中`, `已达成` and `已放弃` are saved

#### Scenario: Existing vault with Chinese field names
- **GIVEN** Obsidian is in English, the saved field names are `重要`, `紧急`, `搁置`, `顺延`, `排序` and `是`, and the vault contains `时序/事项`
- **WHEN** the plugin starts after the update
- **THEN** the goal folder `时序/目标`, the goal field name `目标`, the Chinese property names and the Chinese state words are saved

#### Scenario: Existing vault with English field names
- **GIVEN** Obsidian is in Chinese, the saved field names are `important`, `urgent`, `shelved`, `postponed`, `order` and `yes`, and the task folder is saved as `Projects/Tasks`
- **WHEN** the plugin starts after the update
- **THEN** the goal field name `goal`, the English property names and the English state words are saved

#### Scenario: Saved values are kept
- **GIVEN** the goal field name `aim` and the goal folder `Planning/Goals` are saved
- **WHEN** Obsidian is switched to Chinese and restarted
- **THEN** both stay unchanged

### Requirement: Neglected goals setting

The group "Goals" (see "Motivation settings") SHALL offer, after 'Show "Day complete" line', "Mark goals as neglected after N days", a whole number of days from 0 to 365, 14 by
default; 0 turns the mark off. A change SHALL be saved when the input is left and update an open
view; a value that is not such a number SHALL be rejected with a notice and the previous value
restored.

#### Scenario: Default
- **GIVEN** a new installation
- **THEN** "Mark goals as neglected after N days" is 14

#### Scenario: Change the number
- **GIVEN** "Goals" is open and a goal's last work item was completed 10 days ago
- **WHEN** the user sets "Mark goals as neglected after N days" to 7 and leaves the input
- **THEN** the goal is marked as neglected without reopening the view

#### Scenario: Turn off
- **WHEN** the user sets "Mark goals as neglected after N days" to 0
- **THEN** no goal is marked as neglected

#### Scenario: Invalid value
- **WHEN** the user enters `-3` and leaves the input
- **THEN** a notice is shown and the previous value is restored

### Requirement: List goal property name

"Field names" SHALL offer the name of the list goal property after the list icon and list color
property names. It SHALL default to `goal` in every interface language and follow the rules of "List
property names": only the configured name is read, a change rewrites no file, empty means the
default, and a name containing `:` or a line break, starting with `#` or `-`, or equal to the icon or
color property name (ignoring case) is rejected with a notice. "Reset to defaults" SHALL restore it.

#### Scenario: Rename the property
- **GIVEN** `Website.md` has `goal: "[[Ship v2]]"`
- **WHEN** the user sets the list goal property name to `qx-goal`
- **THEN** the list `Website` is linked to no goal and the file is not changed

#### Scenario: Name used by another property
- **GIVEN** the list color property is named `color`
- **WHEN** the user enters `Color` as the list goal property name and leaves the input
- **THEN** a notice is shown and the name stays `goal`

### Requirement: Focus settings

The page "Planning, focus & motivation" SHALL have a group "Focus timer", after "What now?", with a description of the focus timer and: "Focus timer mode" ("Countdown" or "Stopwatch",
initially "Countdown"); "Focus timer length in minutes" (1 to 180, initially 25); "Short break duration in minutes" (1 to 60,
initially 5); "Long break duration in minutes" (1 to 120, initially 15); "Long break after N countdowns" (2 to 12, initially
4); "Start breaks automatically" (initially on); "Sound" (initially on); "System notification"
(initially on; shown on desktop only); "Show timer in status bar" (initially on; shown on desktop
only); and "Focus log file" (see "Focus log file setting"). A number outside its range SHALL be rejected with a notice and the
previous value restored. Changes SHALL apply to the next session or break, not to a running one, and
SHALL rewrite no file.

#### Scenario: Change the focus length
- **GIVEN** a countdown of 25 minutes is running
- **WHEN** the user sets "Focus timer length in minutes" to 50
- **THEN** the running countdown is unchanged and the next one starts at 50:00

#### Scenario: Value out of range
- **WHEN** the user sets "Focus timer length in minutes" to 0 and leaves the input
- **THEN** a notice names the range and the value is 25 again

#### Scenario: Estimates keep their meaning
- **GIVEN** a list file contains `- [ ] a [estimate::1h15m]`, entered as `3 pomodoros`
- **WHEN** the user sets "Focus timer length in minutes" to 50
- **THEN** the file is unchanged and the estimate is still 1h15m

#### Scenario: Desktop-only settings
- **WHEN** the user opens "Planning, focus & motivation" in the settings on a phone
- **THEN** "Focus timer" has no "System notification" and no "Show timer in status bar"

### Requirement: Focus log file setting

"Focus log file", under "Special files" and under "Focus timer", SHALL be the vault path of the focus log, committed when the input is left or Enter is pressed. Its
initial value SHALL be chosen and saved on first launch like the folders: `时序/专注记录.md` where
the older Chinese folder `时序/事项` is used, otherwise the default of the interface language
(`Projects/Focus log.md` in English, `项目/专注记录.md` in Chinese). A path SHALL be cleaned like a list
name, get `.md` if it has no extension, and an empty input SHALL restore the initial value. Changing
it SHALL NOT move or rewrite the old file; statistics SHALL read only the file set.

#### Scenario: New vault
- **GIVEN** Obsidian is in English and the plugin is started for the first time in a new vault
- **THEN** "Focus log file" is `Projects/Focus log.md` and the file does not exist yet

#### Scenario: Older installation
- **GIVEN** the task folder was initially set to `时序/事项`
- **THEN** "Focus log file" is `时序/专注记录.md`

#### Scenario: Change the path
- **GIVEN** `Projects/Focus log.md` holds three sessions
- **WHEN** the user sets "Focus log file" to `Journal/Focus`
- **THEN** the setting is `Journal/Focus.md`, `Projects/Focus log.md` is unchanged, and "Statistics" counts no session until one is recorded

### Requirement: Motivation settings

The page "Planning, focus & motivation" SHALL have the group "Goals", with a description, after "Focus timer", for optional encouragement in the view. It SHALL offer the toggle
'Show "Day complete" line' (on by default), with a description: when on, today's card in "My day" marks a
finished day with one line (see planning-boards, "Day complete"). Changes SHALL be saved immediately
and apply to an open view.

#### Scenario: Goals group
- **WHEN** the user opens "Planning, focus & motivation" in the settings of a new installation
- **THEN** "Goals" has a description and offers 'Show "Day complete" line', which has a description and is on

#### Scenario: Turning the line off
- **GIVEN** the Quiet Tasks view is open on "My day" and today's card shows "Day complete · 2 done"
- **WHEN** the user turns 'Show "Day complete" line' off
- **THEN** the line is no longer shown, and the toggle is still off after a restart

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the page is named "规划、专注与激励" and the toggle "显示「今日已完成」一行"

### Requirement: Date chip settings

The page "Adding & editing tasks" SHALL have the group "Date chips" after "Adding tasks from the outside", which links to the pages "Date chips in "New task"" and "Date chips
in the task details". Each link SHALL have a description and show the names of the chips turned on, or "None". Each page SHALL
start with that description and have one toggle per date chip, in the order in which the chips are shown: "Today", "Tomorrow", "In 2 days", "Weekend", "Next Monday", "Next week", "Next month" and
"No date". By default "New task" SHALL show "Today", "Tomorrow", "In 2 days", "Next Monday" and "No date", and
the details "Today", "Tomorrow", "Weekend", "Next week", "Next month" and "No date", where "No date" is the
button "Clear". The two choices SHALL be independent of each other, saved immediately (as `newTaskDateChips`
and `detailDateChips`) and apply to open details at once and to the "New task" dialog when it is next
opened. Any number of chips, also none, MAY be chosen; unknown saved names SHALL be ignored.

#### Scenario: Defaults of the date chips
- **WHEN** the user opens each of the two pages on a new installation
- **THEN** both have the eight toggles, and those of the chips each dialog shows by default are on

#### Scenario: Chips on the links
- **GIVEN** a new installation
- **THEN** the link "Date chips in "New task"" shows "Today, Tomorrow, In 2 days, Next Monday, No date"
- **WHEN** the user turns every toggle on its page off
- **THEN** the link shows "None"

#### Scenario: Chips chosen for each dialog
- **WHEN** the user turns "Weekend" on and "In 2 days" off on the page "Date chips in "New task"" and "Next month" off on the page "Date chips in the task details"
- **THEN** "New task" shows "Today", "Tomorrow", "Weekend", "Next Monday" and "No date", the details of a task with a date show "Today", "Tomorrow", "Weekend", "Next week" and "Clear", and both choices are kept after a restart

#### Scenario: Open details follow
- **GIVEN** the details of an open task are shown
- **WHEN** the user turns "In 2 days" on on the page "Date chips in the task details"
- **THEN** the details show "In 2 days" after "Tomorrow"

#### Scenario: No chips
- **WHEN** the user turns every toggle on the page "Date chips in "New task"" off
- **THEN** the dialog shows no date chips, also after a restart, and its date inputs still work

### Requirement: Streak settings

The page "Planning, focus & motivation" SHALL have, after "Goals", the group "Streak", with a description of what a streak is. It offers, each with a
description: "Rest days", a link to a page with one toggle per weekday from Monday to Sunday (none chosen by default); "Day-off tag", a text field (empty by default)
with tag suggestions as for a grouping rule's "Match"; "Allow one missed day a week" (off by default); and "Evening streak reminder" (on by default).
The link "Rest days" SHALL show the names of the chosen weekdays, or "None", and its page SHALL start with the link's
description, which SHALL say that the streak, also of past days, follows the current choice. "Day-off tag" SHALL accept a tag with or without a leading `#` and save it without; a value
that is not a tag by Obsidian's rules SHALL be rejected with a notice and the old value restored;
an empty value SHALL mean that no task is a day-off task. Changes SHALL be saved immediately, apply
to an open view and SHALL NOT rewrite any list file.

#### Scenario: Defaults
- **WHEN** the user opens "Planning, focus & motivation" in the settings of a new installation
- **THEN** "Streak" has a description and offers "Rest days", which shows "None" and whose page has seven toggles from Monday to Sunday, all off, an empty "Day-off tag", "Allow one missed day a week", off, and "Evening streak reminder", on

#### Scenario: Choose the weekend
- **GIVEN** "Statistics" is open, today is Monday 2026-12-21 and tasks were completed on December 17, 18 and 21 only
- **WHEN** the user turns on Saturday and Sunday under "Rest days"
- **THEN** the streak card shows 3 days without reopening the view, and both are still on after a restart
- **AND** the link "Rest days" shows "Saturday, Sunday"

#### Scenario: Set the day-off tag
- **WHEN** the user enters `#off` under "Day-off tag" and leaves the field
- **THEN** the setting is saved as `off` and the task `- [ ] Sick #off 📅 2026-12-16` makes December 16 a day off

#### Scenario: Invalid tag
- **GIVEN** "Day-off tag" is `off`
- **WHEN** the user enters `day off!` and leaves the field
- **THEN** a notice says that this is not a tag, and the field shows `off` again

#### Scenario: Clear the tag
- **GIVEN** "Day-off tag" is `off` and the task `- [ ] Sick #off 📅 2026-12-16`
- **WHEN** the user clears the field and leaves it
- **THEN** December 16 is no longer a day off, and the line in the file is unchanged

#### Scenario: Tag suggestions
- **GIVEN** tasks are tagged `#off` and `#work`
- **WHEN** the user types `o` under "Day-off tag"
- **THEN** `#off` is suggested

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the settings are named "休息日", "每周允许中断一天", "休息日标签" and "傍晚提醒延续连续记录"

### Requirement: Daily goal setting

The group "Goals" (see "Motivation settings") SHALL offer first "Show daily goal", with a description, as a
selector with the choices "Off" (the default) and "1 task a day", "2 tasks a day" … "10 tasks a
day". The description SHALL say that top-level tasks count on the day they are completed and that
past days follow the goal as it is set now. The choice SHALL be saved immediately and apply to an
open view; a saved value that is not a whole number from 1 to 10 SHALL be read as "Off".

#### Scenario: Off by default
- **WHEN** the user opens "Planning, focus & motivation" in the settings of a new installation
- **THEN** "Show daily goal" has a description and "Off" is chosen

#### Scenario: Set a goal
- **GIVEN** the Quiet Tasks view is open on "My day" and 1 task was completed today
- **WHEN** the user sets "Show daily goal" to "3 tasks a day"
- **THEN** today's card shows the ring with "Daily goal: 1 of 3 done" without reopening the view, and the goal is still 3 after a restart

#### Scenario: Turn the goal off
- **GIVEN** the daily goal is 3
- **WHEN** the user sets "Show daily goal" to "Off"
- **THEN** the ring, the heatmap markers and the goal streak line are no longer shown

#### Scenario: Unreadable saved value
- **GIVEN** the settings file saves the daily goal as `50` or `"many"`
- **WHEN** the plugin starts
- **THEN** "Show daily goal" is "Off"

#### Scenario: Chinese interface
- **GIVEN** the interface is Chinese
- **THEN** the setting is named "显示每日目标" with the choices "关闭" and "每天完成 1 项" … "每天完成 10 项"

### Requirement: Deadline warning setting

The page "Planning, focus & motivation" SHALL start with the group "Reminders", which SHALL offer the number setting
"Warn N days before deadline" with the description "Highlight a task's deadline this many days before it. 0 turns the
warning off." It SHALL accept whole numbers from 0 to 30, default 2; other input SHALL be reset to the previous
value with the notice "Enter a whole number of days from 0 to 30".
A change SHALL be saved immediately and update an open view.

#### Scenario: Default
- **GIVEN** a new installation
- **THEN** "Reminders" comes first on the page "Planning, focus & motivation" and "Warn N days before deadline" is 2

#### Scenario: Change the warning
- **GIVEN** today is 2026-12-05 and the task `- [ ] Report 📅 2026-12-05 🗓️ 2026-12-10` is shown
- **WHEN** the user sets "Warn N days before deadline" to 5
- **THEN** the task's deadline mark is highlighted as a warning in the open view

#### Scenario: Invalid input
- **WHEN** the user enters `-1` or `abc`
- **THEN** the setting keeps its previous value and the notice "Enter a whole number of days from 0 to 30" is shown

### Requirement: Date emoji hint for deadlines

The description of "Date emoji" SHALL say that the date is the day a task is planned for, that a
deadline is always written as `🗓️`, and that with "📅 Date" the Tasks plugin reads both the date
and the deadline of a task as its due date, so "⏳ Scheduled date" is the choice for vaults that
also use the Tasks plugin.

#### Scenario: Hint shown
- **WHEN** the user opens "Folders & files" in the plugin's settings
- **THEN** the description of "Date emoji" names `🗓️` as the deadline emoji and recommends "⏳ Scheduled date" for use with the Tasks plugin

### Requirement: What now settings

The page "Planning, focus & motivation" SHALL have a group "What now?", after "Day planning", with a description of the screen and: "Manual order", a
choice between "Only as a tie-breaker" (the initial value) and "Always first", with a description
of both (see what-now "Suggested task"); and "Duration tags", an ordered list of rows with a tag
field with tag suggestions and a number of minutes (1 to 480), initially `5min` 5, `15min` 15,
`30min` 30 and `1h` 60. A leading `#` in a tag SHALL be ignored, tags SHALL be compared without
case, and a row whose tag is not a valid tag or is repeated, or whose minutes are outside the
range, SHALL be marked and ignored. Rows SHALL be moved and deleted like the grouping rules (see "Grouping rule
settings") and added with the button "Add duration tag" beside "Duration tags"; the rows SHALL follow it in the same box. Changes SHALL be saved at once, SHALL apply to an open "What now?"
screen and SHALL rewrite no list file. The skips of "Not now" and "Later today" SHALL be saved in
the settings file but SHALL NOT be shown in the settings tab.

#### Scenario: Initial values
- **GIVEN** a new installation
- **WHEN** the user opens "Planning, focus & motivation" in the settings
- **THEN** the group "What now?" shows "Manual order" set to "Only as a tie-breaker" and the duration tags `5min` (5), `15min` (15), `30min` (30) and `1h` (60)

#### Scenario: Add a duration tag
- **WHEN** the user adds the row `#quick` with 10 minutes
- **THEN** a task tagged `#quick` without an estimate has a length of 10 minutes on the "What now?" screen, and no list file is rewritten

#### Scenario: Invalid row
- **WHEN** the user enters the tag `#123` or 0 minutes in a row
- **THEN** the row is marked and ignored, and the other rows still apply

#### Scenario: Change the manual order setting
- **GIVEN** the "What now?" screen would suggest `c` before the ordered tasks `a` and `b`
- **WHEN** the user sets "Manual order" to "Always first"
- **THEN** the screen suggests `a` first

- **WHEN** the user opens "Folders & files"
- **THEN** the description of "Date emoji" names `🗓️` as the deadline emoji and recommends "⏳ Scheduled date" for use with the Tasks plugin

### Requirement: Capture settings

The page "Adding & editing tasks" SHALL start with the group "Adding tasks from the outside". Its first
setting, "Default list for incoming tasks", SHALL be a list input with suggestions that shows the chosen list, `Inbox` by default,
also while that list does not exist; clearing it SHALL choose the default again (see task-lists "Default list for incoming tasks").
It SHALL be offered on phones too. The toggle "Replace selection with link" (off by default; see
task-capture "Replace selection with link") SHALL follow, which the dialog's toggle of the same name changes too.
Changes SHALL be saved immediately. Whether links add tasks without the dialog SHALL be chosen on another page (see
"One-time questions page").

#### Scenario: Capture group
- **GIVEN** a new installation
- **WHEN** the user opens "Adding & editing tasks" in the plugin's settings
- **THEN** "Adding tasks from the outside" offers "Default list for incoming tasks" with `Inbox` and "Replace selection with link", which is off

#### Scenario: Choose the list for tasks from outside
- **GIVEN** the lists `Inbox` and `Work`
- **WHEN** the user enters `Work` in "Default list for incoming tasks"
- **THEN** `Work` is saved, and new tasks from apps, links and scripts that name no list go to `Work`

#### Scenario: Clear the list for tasks from outside
- **GIVEN** "Default list for incoming tasks" is `Work`
- **WHEN** the user empties the input
- **THEN** it shows `Inbox`, and `Inbox` is saved

#### Scenario: Dialog toggle changes the setting
- **GIVEN** "Replace selection with link" is off
- **WHEN** the user turns "Replace selection with link" on in the "New task from selection" dialog and creates the task
- **THEN** "Replace selection with link" is on in the settings

### Requirement: One-time questions page

"General" SHALL have the entry "One-time questions" before "Usage hints", which opens a page of its own in
place of the other settings, like "Field names" (see "Markdown field settings"), with a way back. The
entry SHALL show "None yet" or how many dialogs were answered. The page SHALL list each dialog the
plugin shows only once, at first "Adding from links" (see obsidian-links "First link that adds a
task"): its name, what it decides and a selector with the answer. The selector SHALL offer "Decide next time", which is chosen
while the dialog is unanswered, and the dialog's answers, for "Adding from links" "Always ask" and "Add without asking". The
answer SHALL be the only place that decides: choosing another one SHALL apply from the next time on, and "Decide next time"
SHALL make the dialog unanswered, so that it is shown the next time it applies. The description of "Adding from links" SHALL
say that any app or web page can open such links. "Reset all" SHALL make every dialog unanswered after a confirmation. Which
dialogs were answered and how SHALL be kept in the plugin's settings.

Earlier versions saved the setting "Add tasks from links without asking" besides the answer. Where the settings hold it, at
the start or in a file changed outside the plugin, links SHALL keep doing what they did: with an answer, the setting being on
SHALL be read as "Add without asking" and off as "Always ask", whatever the answer is. Without an answer the dialog SHALL stay
unanswered, also with the setting on. The setting SHALL NOT be saved again.

#### Scenario: Dialogs entry
- **GIVEN** a new installation
- **WHEN** the user opens the plugin's settings tab
- **THEN** "General" has the entry "One-time questions", which shows "None yet", right before "Usage hints"

#### Scenario: Answered dialog listed
- **GIVEN** the user answered "Add without asking" to the first adding link
- **WHEN** the user opens "One-time questions"
- **THEN** the page lists "Adding from links" with "Add without asking" chosen, and the entry showed "1 answered"

#### Scenario: Changing an answer
- **GIVEN** "Adding from links" was answered with "Add without asking"
- **WHEN** the user chooses "Always ask" and then opens a link that adds a task
- **THEN** the prefilled "New task" dialog opens and nothing is added yet

#### Scenario: Taking an answer back
- **GIVEN** "Adding from links" was answered with "Add without asking"
- **WHEN** the user chooses "Decide next time" and then opens a link that adds a task
- **THEN** the confirmation is shown again, and nothing is added before it is answered

#### Scenario: Reset all
- **WHEN** the user clicks "Reset all" on the page and confirms
- **THEN** every dialog on the page shows "Decide next time"

#### Scenario: Setting of an earlier version
- **GIVEN** an earlier version saved the answer "Always ask", and the user turned "Add tasks from links without asking" on later
- **WHEN** the plugin starts
- **THEN** "Adding from links" shows "Add without asking"

#### Scenario: Synced from an earlier version
- **GIVEN** the plugin is running
- **WHEN** the settings file changes to one with the answer "Add without asking" and "Add tasks from links without asking" off
- **THEN** "Adding from links" shows "Always ask", and the next link that adds a task opens the dialog

### Requirement: Template folder setting

"Folders" SHALL offer "Template folder" after "Goal folder" (see "General settings"). It SHALL behave like the other folder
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

### Requirement: External apps settings

On computers the settings SHALL have the page "External apps", whose link shows "On" or "Off" and on a second line how many apps
are connected, or "No apps connected". Its toggle "Allow
external apps", off by default, SHALL be described with "Programs on this computer can
read, complete and add tasks while Obsidian is running, after you approve each one. Web pages and other
computers have no access. Applies to this device only." and SHALL start and
stop the server at once (see external-apps "Local server for apps"). The toggle SHALL be kept on the device, not in the synced
settings.

While it is on, the page SHALL show the server's address, `127.0.0.1:27184`, or why it does not run, and
the connected apps, each with its name, when it was connected and last used, and the button "Disconnect". Without
connected apps it SHALL say "No apps are connected. Start connecting in the app." It SHALL also name the list for new tasks from
apps and say where to change it (see "Capture settings"). The page SHALL NOT be
offered on phones and tablets.

#### Scenario: Turn on
- **GIVEN** a new installation on a computer
- **WHEN** the user turns "Allow external apps" on
- **THEN** the page shows `127.0.0.1:27184` and "No apps are connected. Start connecting in the app."

#### Scenario: Disconnect in the settings
- **GIVEN** the app `Chrome` is connected
- **WHEN** the user clicks "Disconnect" next to it
- **THEN** `Chrome` leaves the page and its token is no longer valid

#### Scenario: Connected apps on the link
- **GIVEN** "Allow external apps" is on and the app `Chrome` is connected
- **THEN** the link "External apps" shows "On" and below it "1 app connected"
- **WHEN** the user disconnects `Chrome` and goes back
- **THEN** the link shows "On" and "No apps connected"

#### Scenario: Another device
- **GIVEN** the settings are synced between two computers
- **WHEN** the user turns "Allow external apps" on on one of them
- **THEN** it stays off on the other

#### Scenario: Phone
- **WHEN** the user opens the settings tab on a phone
- **THEN** it has no link "External apps"

### Requirement: Layout property names

The settings SHALL have the property names "List layout property", "List grouping property" and
"Board grouping property" with the other list property names, with the defaults `layout`,
`list-group-by` and `board-group-by` in every interface language and the same rules (see "List
property names").

#### Scenario: Rename the layout property
- **GIVEN** a list file has `layout: board` and the layout property is renamed to `qx-layout`
- **THEN** the list no longer reads `layout: board` and the file is not changed
