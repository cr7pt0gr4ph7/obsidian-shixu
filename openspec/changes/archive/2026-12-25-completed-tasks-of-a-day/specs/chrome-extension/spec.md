## MODIFIED Requirements

### Requirement: Complete and reopen

Tasks SHALL be completed and reopened with the button in front of them, with mouse and keyboard. After completing a task, the panel SHALL offer to undo that, also if the task is no longer shown.

#### Scenario: Complete a task

- **WHEN** the user completes a task with the keyboard
- **THEN** it moves to "Completed"
- **AND** the focus goes to the task that took its place

#### Scenario: Reopen a task

- **WHEN** the user presses the button of a completed task
- **THEN** the task is open again

#### Scenario: Reopen a repeating task

- **GIVEN** the user has just completed a repeating task in the panel
- **WHEN** they reopen it
- **THEN** its next occurrence, which completing has added, is gone again

#### Scenario: Undo for an overdue task

- **GIVEN** the user has completed an overdue task, which is no longer among today's open tasks
- **WHEN** they press "Undo"
- **THEN** the task is open again and one of today's tasks

#### Scenario: Obsidian refuses

- **WHEN** Obsidian cannot change the task
- **THEN** the panel says so and shows the task as it is
