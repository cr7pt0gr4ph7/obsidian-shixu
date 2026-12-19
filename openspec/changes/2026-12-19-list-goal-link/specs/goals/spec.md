## ADDED Requirements

### Requirement: Tasks of linked lists

Every top-level task of a list linked to a goal (see task-lists "Goals of a list") SHALL be a work
item of that goal, in addition to the goals the task names itself. A task that also names the goal
itself SHALL count once. Subtasks SHALL NOT be work items through their list. The goal filter SHALL
include the tasks of linked lists. Task rows SHALL show chips only for the goals named in their own
line.

#### Scenario: Tasks of the list count
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [x] Design ✅ 2026-12-10`, `- [ ] Build` and `- [ ] Launch`
- **THEN** the goal `Ship v2` reads "1 of 3 tasks"

#### Scenario: List goal and own goal
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Port the parser [goal::[[Learn Rust]]]`
- **THEN** the task is a work item of both `Ship v2` and `Learn Rust`, and its row shows only the chip `◎ Learn Rust`

#### Scenario: Named twice
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build [goal::[[Ship v2]]]`
- **THEN** `Build` counts once for `Ship v2`

#### Scenario: Subtasks do not inherit
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build` with the subtasks `  - [ ] Header` and `  - [ ] Footer [goal::[[Ship v2]]]`
- **THEN** `Ship v2` has the work items `Build` and `Footer`

#### Scenario: New task in the list
- **GIVEN** the list `Website` is linked to `Ship v2`, which reads "1 of 3 tasks"
- **WHEN** the user adds the task `Write copy` to `Website`
- **THEN** `Ship v2` reads "1 of 4 tasks" and the new line holds no goal field

#### Scenario: Goal filter
- **GIVEN** the list `Website` is linked to `Ship v2` and holds `- [ ] Build 📅 2026-12-21`
- **WHEN** the goal filter `Ship v2` is active in "My week"
- **THEN** `Build` is shown

### Requirement: Linked lists on the goal card

A goal's card SHALL name the lists linked to it, each with the list's icon and name; clicking one
SHALL open that list's section. A goal without linked lists SHALL show no such line.

#### Scenario: Linked list on the card
- **GIVEN** the lists `Website` and `Plugin` are linked to `Ship v2`
- **THEN** the card of `Ship v2` names `Website` and `Plugin` with their icons

#### Scenario: Open the list
- **WHEN** the user clicks `Website` on the card of `Ship v2`
- **THEN** the section of the list `Website` is shown
