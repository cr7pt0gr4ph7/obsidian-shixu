## MODIFIED Requirements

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
elsewhere the whole line reorders or moves a top-level task and nests a subtask. After it, the section SHALL offer
"Double-click a task's title to edit it", with a description, as a selector with the same four choices, saved the
same way ("On" by default). Where it is on, a double-click on a task's title edits it in place; elsewhere a click on
the title opens the task's details at once (see task-rows, "Editing a title by double-click"). It SHALL end with the two
rows of "Date chip settings". Changes SHALL be saved immediately and
apply to an open view.

#### Scenario: Customizations section
- **WHEN** the user opens the plugin's settings tab
- **THEN** a "Customizations" heading with a description, between "General" and "Markdown settings", offers "Click selects only one task in batch mode", which has a description and the choices "On", "Desktop only", "Mobile only" and "Off", with "Desktop only" chosen, then "Batch selection" with the choices "Per view" and "All views" and "Per view" chosen, followed by "Animate checking a task" and "Fill checked batch checkboxes in the list color" with the same choices, the toggle "Ask before dragged subtasks become top-level tasks", which is on, and "Drop on the right half of a task to make it a subtask" and "Double-click a task's title to edit it" with the same four choices and "On" chosen, "Date chips in "New task"" and "Date chips in the task details"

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

#### Scenario: Title editing on some devices
- **GIVEN** "Double-click a task's title to edit it" is "Mobile only"
- **WHEN** the user double-clicks a task's title in the desktop app
- **THEN** the task's details open at the first click and the title is not edited, and the setting is still "Mobile only" after a restart
- **WHEN** the user does the same with a mouse in Obsidian's mobile app
- **THEN** the title is edited in place

#### Scenario: Saved value of the former toggle
- **GIVEN** the settings file saves "Click selects only one task in batch mode" as `true` or `false`
- **WHEN** the plugin starts
- **THEN** the setting is "On" or "Off"
