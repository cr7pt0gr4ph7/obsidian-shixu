## ADDED Requirements

### Requirement: Date chip settings

At the end of "Customizations" the settings tab SHALL offer "Date chips in "New task"" and "Date chips
in the task details", each with a description and one toggle per date chip, in the order in which the
chips are shown: "Today", "Tomorrow", "In 2 days", "Weekend", "Next Monday", "Next week", "Next month" and
"No date". By default "New task" SHALL show "Today", "Tomorrow", "In 2 days", "Next Monday" and "No date", and
the details "Today", "Tomorrow", "Weekend", "Next week", "Next month" and "No date", where "No date" is the
button "Clear". The two choices SHALL be independent of each other, saved immediately (as `newTaskDateChips`
and `detailDateChips`) and apply to open details at once and to the "New task" dialog when it is next
opened. Any number of chips, also none, MAY be chosen; unknown saved names SHALL be ignored.

#### Scenario: Defaults of the date chips
- **WHEN** the user opens the settings tab of a new installation
- **THEN** both rows have the eight toggles, and those of the chips each dialog shows by default are on

#### Scenario: Chips chosen for each dialog
- **WHEN** the user turns "Weekend" on and "In 2 days" off under "Date chips in "New task"" and "Next month" off under "Date chips in the task details"
- **THEN** "New task" shows "Today", "Tomorrow", "Weekend", "Next Monday" and "No date", the details of a task with a date show "Today", "Tomorrow", "Weekend", "Next week" and "Clear", and both choices are kept after a restart

#### Scenario: Open details follow
- **GIVEN** the details of an open task are shown
- **WHEN** the user turns "In 2 days" on under "Date chips in the task details"
- **THEN** the details show "In 2 days" after "Tomorrow"

#### Scenario: No chips
- **WHEN** the user turns every toggle of "Date chips in "New task"" off
- **THEN** the dialog shows no date chips, also after a restart, and its date inputs still work

## MODIFIED Requirements

### Requirement: Markdown format settings

The section SHALL also have "Use emoji shorthands", "Space after date emojis", the
"Date emoji" ("📅 Date" or "⏳ Scheduled date") and "Subtask indentation" ("2 spaces", "4 spaces" or
"1 tab"; see task-file-format "Subtask indentation"). Changing these SHALL NOT rewrite files; changing the
first three SHALL re-read the lists. The section SHALL end with "Set creation date on new tasks" (off by default; see
task-file-format "Created date").

#### Scenario: Switch the date emoji
- **WHEN** the user picks "⏳ Scheduled date"
- **THEN** tasks are shown unchanged and a list is written with `⏳` the next time it is saved

#### Scenario: Format settings offered
- **WHEN** the user opens "Markdown settings"
- **THEN** it offers "Use emoji shorthands", "Space after date emojis", "Date emoji" with "📅 Date" and "⏳ Scheduled date", and "Subtask indentation" with "2 spaces", "4 spaces" and "1 tab"

#### Scenario: Creation date setting last
- **GIVEN** a new installation
- **WHEN** the user opens "Markdown settings"
- **THEN** its last setting is "Set creation date on new tasks", which is off

#### Scenario: Emoji shorthands do not rewrite files
- **GIVEN** a list file contains `- [ ] a [important::yes]`
- **WHEN** the user turns "Use emoji shorthands" on
- **THEN** the file is unchanged until the list is saved again

#### Scenario: Indentation setting does not rewrite files
- **GIVEN** a list file contains `- [ ] p` and `  - [ ] c`
- **WHEN** the user sets "Subtask indentation" to "4 spaces"
- **THEN** the file is unchanged until the list is saved again, which writes `    - [ ] c`

#### Scenario: Space setting does not rewrite files
- **GIVEN** a list file contains `- [ ] a 📅 2026-12-05`
- **WHEN** the user turns "Space after date emojis" off
- **THEN** the file is unchanged until the list is saved again

### Requirement: Customizations

The settings tab SHALL have a "Customizations" section, with a description, right after "General" and
before "Markdown settings", for optional changes to how the view responds to mouse and keyboard input and to the date chips of the
task dialogs. It SHALL offer "Click selects only one task in batch mode",
with a description, as a selector with the choices "On", "Desktop only", "Mobile only" and "Off" (saved as
`on`, `desktop`, `mobile` and `off`; "Desktop only" by default). Where it is on (every device for "On", the
desktop app for "Desktop only", Obsidian's mobile app for "Mobile only"), a plain click on a task in batch mode
selects only that task, as in file managers (see task-rows, "Batch range selection"); elsewhere a click adds or
removes the task like Ctrl+Click. A saved value from when the setting was a toggle SHALL be read as "On"
(`true`) or "Off" (`false`). After it, the section SHALL offer "Batch selection", with a description, as a
selector with the choices "Per view" and "All views" (saved as `view` and `global`; "Per view" by default): whether
each view keeps a batch selection of its own or all views share one (see task-rows, "Batch selection per view" and
"Global batch selection"). After it, the section SHALL offer "Animate checking a task", with a description,
as a selector with the same four choices, saved the same way ("On" by default). Where it is off, a task
checked with its circle is completed at once, without the checking animation (see task-rows, "Checking
animation"). After it, the section SHALL offer "Fill checked batch checkboxes in the list color", with a
description, as a selector with the same four choices, saved the same way ("On" by default). Where it is on, a
checked batch checkbox is filled with its task's list color (gray for a failed task); elsewhere it is filled
with the theme's accent color. After it, the section SHALL offer "Ask before dragged subtasks become top-level
tasks", with a description, as a toggle (on by default). Where it is on, dropping a batch selection where its
subtasks would become top-level tasks asks first (see task-rows, "Dragging a batch selection"); the dialog's "Do
not ask in the future" turns it off. After it, the section SHALL offer "Drop on the right half of a task to
make it a subtask", with a description, as a selector with the same four choices, saved the same way ("On" by
default). Where it is on, the row of a top-level task is split while a task is dragged over it: a task dropped
on its right half becomes its subtask, and a subtask dropped on the left half of its line becomes a top-level
task (see task-operations, "Making a task a subtask by drag and drop", and task-rows, "Drop area hints");
elsewhere the whole line reorders or moves a top-level task and nests a subtask. It SHALL end with the two
rows of "Date chip settings". Changes SHALL be saved immediately and
apply to an open view.

#### Scenario: Customizations section
- **WHEN** the user opens the plugin's settings tab
- **THEN** a "Customizations" heading with a description, between "General" and "Markdown settings", offers "Click selects only one task in batch mode", which has a description and the choices "On", "Desktop only", "Mobile only" and "Off", with "Desktop only" chosen, then "Batch selection" with the choices "Per view" and "All views" and "Per view" chosen, followed by "Animate checking a task" and "Fill checked batch checkboxes in the list color" with the same choices, the toggle "Ask before dragged subtasks become top-level tasks", which is on, and "Drop on the right half of a task to make it a subtask" with the same four choices and "On" chosen, "Date chips in "New task"" and "Date chips in the task details"

#### Scenario: Turning on single selection by click
- **GIVEN** the Quiet Tasks view is open in batch mode with two tasks selected
- **WHEN** the user sets "Click selects only one task in batch mode" to "On" and clicks a third task
- **THEN** only the third task is selected, and the setting is still "On" after a restart

#### Scenario: Single selection by click on some devices
- **GIVEN** "Click selects only one task in batch mode" is "Desktop only"
- **WHEN** the user clicks two tasks in batch mode in the desktop app
- **THEN** only the second task is selected
- **WHEN** the user does the same in Obsidian's mobile app
- **THEN** both tasks are selected

#### Scenario: Checking animation on by default
- **WHEN** the user opens the settings tab of a new installation
- **THEN** "Animate checking a task" has a description and "On" is chosen

#### Scenario: Turning off the checking animation
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user sets "Animate checking a task" to "Off" and checks a task with its circle
- **THEN** the task is completed at once, and the setting is still "Off" after a restart

#### Scenario: Checking animation on some devices
- **GIVEN** "Animate checking a task" is "Desktop only"
- **WHEN** the user checks a task with its circle in the desktop app
- **THEN** the animation plays before the task is completed
- **WHEN** the user does the same in Obsidian's mobile app
- **THEN** the task is completed at once

#### Scenario: Checkbox fill on by default
- **WHEN** the user opens the settings tab of a new installation
- **THEN** "Fill checked batch checkboxes in the list color" has a description and "On" is chosen

#### Scenario: Turning off the checkbox fill
- **GIVEN** the Quiet Tasks view is open in batch mode
- **WHEN** the user sets "Fill checked batch checkboxes in the list color" to "Off" and checks a task
- **THEN** the checkbox is filled with the theme's accent color, and the setting is still "Off" after a restart

#### Scenario: Checkbox fill on some devices
- **GIVEN** "Fill checked batch checkboxes in the list color" is "Desktop only"
- **WHEN** the user checks a task in batch mode in the desktop app
- **THEN** its checkbox is filled with the list color
- **WHEN** the user does the same in Obsidian's mobile app
- **THEN** its checkbox is filled with the theme's accent color

#### Scenario: Nesting by drop on some devices
- **GIVEN** "Drop on the right half of a task to make it a subtask" is "Mobile only"
- **WHEN** the user drags a task onto the right half of another task's line in the desktop app
- **THEN** it is placed before that task and stays a top-level task, and the setting is still "Mobile only" after a restart

#### Scenario: Saved value of the former toggle
- **GIVEN** the settings file saves "Click selects only one task in batch mode" as `true` or `false`
- **WHEN** the plugin starts
- **THEN** the setting is "On" or "Off"

### Requirement: List figures setting

"Markdown settings" SHALL have the toggle "Write list figures to frontmatter", off by default, right
after "Store list appearance in frontmatter", with the description "Keeps the number of open and
completed tasks, the progress, the next date and the last completion date as `tasks-…`
properties in each list file, for Bases and Dataview. They are updated when you change a list in
Quiet Tasks, not when you edit its file by hand; values you change by hand are overwritten." Right under it, and before "Set creation date on new tasks", the row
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

### Requirement: Date emoji hint for deadlines

The description of "Date emoji" SHALL say that the date is the day a task is planned for, that a
deadline is always written as `🗓️`, and that with "📅 Date" the Tasks plugin reads both the date
and the deadline of a task as its due date, so "⏳ Scheduled date" is the choice for vaults that
also use the Tasks plugin.

#### Scenario: Hint shown
- **WHEN** the user opens the plugin's settings tab
- **THEN** under "Markdown settings" the description of "Date emoji" names `🗓️` as the deadline emoji and recommends "⏳ Scheduled date" for use with the Tasks plugin
