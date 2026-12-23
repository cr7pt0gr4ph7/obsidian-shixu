## MODIFIED Requirements

### Requirement: Clipboard and keyboard move commands

The plugin SHALL offer the commands "Move selected task up", "Move selected task down", "Cut
selected tasks", "Copy selected tasks" and "Paste tasks". The move commands SHALL do what a fresh
press of Alt+↑ and Alt+↓ does (see task-operations "Moving tasks with the keyboard" and matrix-board
"Changing priority with the keyboard"), for the selected task or, in batch mode, for the ticked
tasks, with batch mode kept. They SHALL be available for an open selected task on boards where the
keys move it (a subtask on every board), and in batch mode on boards where the keys move tasks; not
in "Recurring", "My month", "Schedule", "Waiting for", "Goals" and the board layout of "My day" and "My week" except for a selected subtask. "Cut selected tasks" and
"Copy selected tasks" SHALL do what the cut and copy keys do (see task-clipboard
"Cutting tasks" and "Copying tasks"), for the selected task or the ticked tasks. "Paste tasks" SHALL paste as the
paste key does (see task-clipboard "Paste target"), reading the clipboard as a menu entry does, and
SHALL be available on boards where tasks can be pasted, also with no task selected.

#### Scenario: Move down by command
- **GIVEN** the sort mode is "Manual", the list `Home` contains a, b, c and a is selected
- **WHEN** the user runs "Move selected task down"
- **THEN** `Home.md` lists b, a, c and a is still selected

#### Scenario: Cut and paste by command
- **GIVEN** the task a of `Work` is selected
- **WHEN** the user runs "Cut selected tasks", selects the task b of `Home` and runs "Paste tasks"
- **THEN** a is no longer in `Work.md` and `Home.md` lists b, a

#### Scenario: Copy the ticked tasks
- **GIVEN** batch mode is on with a and b ticked
- **WHEN** the user runs "Copy selected tasks"
- **THEN** the clipboard holds the lines of a and b and batch mode ends

#### Scenario: Paste with nothing selected
- **GIVEN** the list `Home` is shown, no task is selected and the clipboard holds `- [ ] x`
- **WHEN** the user runs "Paste tasks"
- **THEN** `Home.md` gets the task x

#### Scenario: Not offered in Recurring
- **GIVEN** "Recurring" is shown and a top-level task is selected
- **THEN** the command palette offers neither "Move selected task up" nor "Paste tasks", and offers "Copy selected tasks"
