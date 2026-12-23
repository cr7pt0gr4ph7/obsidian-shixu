## MODIFIED Requirements

### Requirement: Opening and closing

Selecting a task (clicking its row, "Edit details", `↑`/`↓`) SHALL open the detail drawer over the
board, without narrowing it, on every section except "Memos" and "Statistics". In batch mode only
"Edit details" and a script or link that opens a task SHALL open it (see task-rows "Edit details in batch mode").
The drawer SHALL close with its close button, a click on the backdrop, Escape, the mobile "Back"
button or a swipe to the right on touch devices, saving pending edits first. If the task no longer
exists, the drawer SHALL close. Turning batch mode on or switching to "Memos" or "Statistics" SHALL
close the drawer as its close button would, so that it stays closed when batch mode ends or the user
switches back.

#### Scenario: Close with the backdrop
- **GIVEN** the user typed in the note
- **WHEN** the user clicks next to the drawer
- **THEN** the note is saved and the drawer closes

#### Scenario: Open by clicking a row
- **WHEN** the user clicks a task row in "All"
- **THEN** the detail drawer opens over the board and the board keeps its width

#### Scenario: Open from the task menu
- **WHEN** the user chooses "Edit details" in a task's menu
- **THEN** the detail drawer opens for that task

#### Scenario: Not in Memos, Statistics or batch mode
- **GIVEN** batch mode is on
- **WHEN** the user clicks a task row
- **THEN** no detail drawer opens

#### Scenario: Batch mode closes the drawer
- **GIVEN** the drawer is open and the user typed in the note
- **WHEN** the user turns batch mode on, then leaves it with Escape
- **THEN** the note is saved and the drawer stays closed

#### Scenario: Memos and Statistics close the drawer
- **GIVEN** the drawer is open
- **WHEN** the user switches to "Statistics" and back
- **THEN** the drawer stays closed

#### Scenario: Close button
- **GIVEN** the user typed in the title
- **WHEN** the user clicks the drawer's close button
- **THEN** the title is saved and the drawer closes

#### Scenario: Close with Escape
- **GIVEN** no field in the drawer has focus
- **WHEN** the user presses Escape
- **THEN** the drawer closes

#### Scenario: Task deleted elsewhere
- **GIVEN** a task is open in the drawer
- **WHEN** its line is removed from the list file in another editor
- **THEN** the drawer closes

### Requirement: Applying the batch details

Unlike the details of one task, the batch details SHALL save nothing until "Apply", which SHALL be
disabled while nothing is changed. Ctrl/Cmd+Enter, and Enter in a date, time or length input, SHALL
apply; a tag or name typed but not entered yet SHALL count, and a length that cannot be read SHALL be
rejected with a notice. "Cancel", the close button, Escape and a click outside the dialog SHALL close it
without a change. Batch mode and the selection SHALL be kept, also after "Apply".

#### Scenario: Apply
- **GIVEN** the user changed the date, a tag and the priority of three tasks
- **WHEN** the user clicks "Apply"
- **THEN** the dialog closes, all three tasks are changed and batch mode stays on with the three tasks selected

#### Scenario: Cancel
- **GIVEN** the user changed the date in the batch details
- **WHEN** the user clicks "Cancel"
- **THEN** no task is changed, and batch mode is on with the same tasks selected

#### Scenario: Apply with the keyboard
- **GIVEN** the user typed `30m` in "Estimate" and is still in the input
- **WHEN** the user presses Ctrl+Enter
- **THEN** every task has the estimate 30 minutes

#### Scenario: Invalid length
- **GIVEN** both tasks have the estimate 1 hour
- **WHEN** the user types `soon` in "Estimate"
- **THEN** a notice is shown, the input shows 1 hour again and "Apply" is disabled
