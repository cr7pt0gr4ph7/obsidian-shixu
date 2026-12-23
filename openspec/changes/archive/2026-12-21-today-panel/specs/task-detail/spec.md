## ADDED Requirements

### Requirement: Details dialog

Outside the Quiet Tasks view (from the Today panel) the plugin SHALL show a task's details in an Obsidian
dialog with the content of the detail drawer: the same fields, sections, footer
buttons, keys and saving rules as the detail drawer ("List selector" to "Completing on another
day"). The dialog SHALL close with its close button, a click outside it and Escape (when no field of
it handles Escape first), saving pending edits first; Ctrl/Cmd+Enter SHALL save and close it and
Ctrl/Cmd+Shift+Enter SHALL save, complete and close it, as in the drawer; the footer's "Complete" button
completes the task and leaves the dialog open, as in the drawer. "Delete" and a task that
no longer exists SHALL close it. "Open file" SHALL close it and open the task's list file at the
task. Opening the dialog SHALL NOT select the task in the Quiet Tasks view; edits made in it SHALL show in
an open Quiet Tasks view and its detail drawer at once. On phones the dialog SHALL be shown full screen
with a "‹ Back" button, as the drawer is.

#### Scenario: Same content as the drawer
- **WHEN** the details of a task open in the dialog
- **THEN** the dialog shows the list selector, title, note, subtasks, dates, time, repeat, priority, tags and the footer with "Complete", "Failed", "Open file" and "Delete"

#### Scenario: Close saves
- **GIVEN** the user typed in the note in the dialog
- **WHEN** the user clicks outside the dialog
- **THEN** the note is saved and the dialog closes

#### Scenario: Escape
- **GIVEN** no field in the dialog has focus
- **WHEN** the user presses Escape
- **THEN** the dialog closes and Obsidian does not switch tabs

#### Scenario: Save and close with the keyboard
- **GIVEN** the user typed in the title in the dialog
- **WHEN** the user presses Ctrl+Enter
- **THEN** the title is saved and the dialog closes

#### Scenario: Complete from the dialog
- **WHEN** the user clicks "Complete" in the dialog
- **THEN** the task is completed and the button reads "Reopen", as in the drawer

#### Scenario: Open file
- **WHEN** the user clicks "Open file" in the dialog
- **THEN** the dialog closes and the list file opens with the cursor on the task

#### Scenario: Task deleted elsewhere
- **GIVEN** a task is open in the dialog
- **WHEN** its line is removed from the list file in another editor
- **THEN** the dialog closes

#### Scenario: Same task in the drawer
- **GIVEN** the Quiet Tasks view shows the detail drawer of `a` and the dialog shows `a` as well
- **WHEN** the user adds the tag `#work` in the dialog
- **THEN** the drawer shows `#work` too
