## ADDED Requirements

### Requirement: Goals in the task menu

The task menu of a task or subtask SHALL offer "Goals" after "Move to list", with a submenu of the
active goals (by name) and the task's other goals, each with a check mark if the task names it, and
"New goal" at the end. Choosing a goal SHALL add or remove the link and save at once; "New goal"
SHALL ask for a name, create the goal and link it.

#### Scenario: Link from the menu
- **GIVEN** the active goals `Learn Rust` and `Ship v2` and the task `- [ ] a`
- **WHEN** the user opens "Goals" in the task menu and chooses `Ship v2`
- **THEN** the line is `- [ ] a [goal::[[Ship v2]]]`

#### Scenario: Remove from the menu
- **GIVEN** the task `- [ ] a [goal::[[Ship v2]]]`
- **WHEN** the user opens "Goals" in the task menu
- **THEN** `Ship v2` has a check mark
- **WHEN** the user chooses `Ship v2`
- **THEN** the line is `- [ ] a`

#### Scenario: Link a subtask
- **GIVEN** the task `- [ ] Release` with the subtask `  - [ ] Write changelog`
- **WHEN** the user opens the menu of the subtask's row and chooses `Ship v2` under "Goals"
- **THEN** the subtask line is `  - [ ] Write changelog [goal::[[Ship v2]]]` and the task line is unchanged

#### Scenario: Past goal of the task
- **GIVEN** the reached goal `Ship v1`, the active goal `Ship v2` and the task `- [x] a [goal::[[Ship v1]]] ✅ 2026-10-01`
- **WHEN** the user opens "Goals" in the task menu
- **THEN** the submenu offers `Ship v1` with a check mark, `Ship v2` and "New goal"
