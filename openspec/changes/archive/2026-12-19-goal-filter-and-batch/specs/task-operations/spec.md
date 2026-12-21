## ADDED Requirements

### Requirement: Batch goal action

In batch mode the batch bar SHALL offer "Goal", which lets the user pick an active goal and links
every selected task to it; tasks that already name the goal SHALL be skipped. Afterwards batch mode
SHALL end and a notice SHALL report how many tasks were changed. The action SHALL be one undo step.

#### Scenario: Link three tasks
- **GIVEN** the tasks `- [ ] a`, `- [ ] b [goal::[[Ship v2]]]` and `- [ ] c #x 📅 2026-12-20` are selected
- **WHEN** the user clicks "Goal" and picks `Ship v2`
- **THEN** the lines are `- [ ] a [goal::[[Ship v2]]]`, `- [ ] b [goal::[[Ship v2]]]` and `- [ ] c #x 📅 2026-12-20 [goal::[[Ship v2]]]`, and a notice reports 2 changed tasks

#### Scenario: Undo
- **WHEN** the user undoes after the batch action
- **THEN** `a` and `c` name no goal again, in one step

#### Scenario: Tasks from several lists
- **GIVEN** a task of the list `Work` and a task of the list `Home` are selected in "My day"
- **WHEN** the user clicks "Goal" and picks `Ship v2`
- **THEN** both list files are changed and one undo restores both
