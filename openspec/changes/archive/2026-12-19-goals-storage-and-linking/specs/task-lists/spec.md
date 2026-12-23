## ADDED Requirements

### Requirement: Goal notes are not lists

Files in the goal folder SHALL NOT be lists when the goal folder lies inside the task folder (see
goals "Goal notes"), and files in the task folder SHALL NOT be goals when the task folder lies inside
the goal folder.

#### Scenario: Goal folder inside the task folder
- **GIVEN** the task folder is `Projects` and the goal folder is `Projects/Goals`
- **THEN** `Projects/Goals/Ship v2.md` is a goal and not a list, while `Projects/Work.md` is a list

#### Scenario: Task folder inside the goal folder
- **GIVEN** the goal folder is `Planning` and the task folder is `Planning/Tasks`
- **THEN** `Planning/Tasks/Work.md` is a list and not a goal, while `Planning/Ship v2.md` is a goal
