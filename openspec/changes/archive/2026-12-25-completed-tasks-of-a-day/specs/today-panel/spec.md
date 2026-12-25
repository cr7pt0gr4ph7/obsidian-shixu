## MODIFIED Requirements

### Requirement: Today panel progress

Today's card in the panel SHALL show the progress bar of "My day" (planning-boards "Day progress bar"):
`done/total (pct%)` of today's tasks with the same counting and tooltip. Clicking it (or Enter /
Space on it) SHALL show or hide the list of today's completed and failed tasks, in the same areas and slim lines as in
"My day" (planning-boards "Completed tasks of a day"; an icon, the title and the list, without a circle); clicking one of them, or Enter / Space on
it, SHALL open its details (see "Task details from the panel"). Whether the list is shown SHALL be kept
apart from the same list in "My day".

#### Scenario: Progress line
- **GIVEN** today has 8 tasks of which 3 are completed
- **THEN** today's card in the panel reads `3/8 (38%)`

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **WHEN** the user clicks the progress bar in the panel
- **THEN** the completed task is listed below it, and the done list in "My day" stays as it was

#### Scenario: Completing an overdue task in the panel
- **GIVEN** automatic postponing is off and an overdue task is on today's card in the panel
- **WHEN** the user completes it
- **THEN** the done list of the panel shows it under "Planned earlier, completed this day"

#### Scenario: Reopen from the done list
- **GIVEN** the done list in the panel shows the completed task `a`
- **WHEN** the user clicks `a` and then "Reopen" in its details
- **THEN** `a` is open again and is shown in today's card
