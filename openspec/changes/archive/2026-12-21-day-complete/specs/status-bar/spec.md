## MODIFIED Requirements

### Requirement: Today's progress in the status bar

On the desktop the plugin SHALL show an item in Obsidian's status bar with today's progress as
`done/total today`, counted as the progress bar of "My day" counts (planning-boards "Day progress
bar": top-level tasks on today, overdue open tasks included, shelved tasks and day-off tasks not;
failed tasks and open multi-day tasks that continue after today are left out of the total), and
only the tasks of the chosen context while one is chosen. When every task of today is
closed and at least one is completed, the item SHALL read `done/total ✓`. While today has no tasks
the item SHALL be hidden. The item SHALL be shown whether or not the Quiet Tasks view or the Today panel
is open, from the moment the lists are loaded after Obsidian starts. Its tooltip SHALL be the
tooltip of the progress bar. The setting "Show today's progress in the status bar" (on by default)
SHALL remove the item at once when turned off. Phones have no status bar and get no item.

#### Scenario: Count
- **GIVEN** today is 2026-12-21 and today has 8 tasks of which 3 are completed
- **THEN** the status bar item reads `3/8 today`

#### Scenario: Without any Quiet Tasks view
- **GIVEN** today has 8 tasks of which 3 are completed
- **WHEN** Obsidian starts with neither the Quiet Tasks view nor the Today panel open
- **THEN** the status bar item reads `3/8 today` once the lists are loaded

#### Scenario: Failed tasks are left out of the total
- **GIVEN** today has 4 tasks, of which 1 is completed and 1 is failed
- **THEN** the item reads `1/3 today`

#### Scenario: All done
- **GIVEN** today has 8 tasks and all are completed
- **THEN** the item reads `8/8 ✓`

#### Scenario: No tasks today
- **GIVEN** no task is on today
- **THEN** the status bar shows no item of the plugin

#### Scenario: Chosen context
- **GIVEN** the context "Work" is chosen and today has 5 tasks in "Work", 2 of them completed, and 3 other tasks
- **THEN** the item reads `2/5 today`

#### Scenario: Turned off
- **WHEN** the user turns "Show today's progress in the status bar" off
- **THEN** the item disappears without a restart
