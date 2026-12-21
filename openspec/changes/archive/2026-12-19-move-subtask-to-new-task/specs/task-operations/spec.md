## ADDED Requirements

### Requirement: Moving a subtask to a new task

"Move to new task" SHALL move a subtask into a new top-level task, inserted in the same list right
after the top-level task the subtask belongs to. The new task SHALL copy the title and all other
attributes of the subtask's parent (status, dates, time, repeat rule, priority, shelf, postponed
count, order, tags and note), except its id, block id, created date (set as for a new task) and
subtasks; the moved subtask SHALL be its only subtask and keep its own subtasks and note. The move
SHALL be one undo step. Until the user keeps the new task, cancelling SHALL put the subtask back
under its parent at its old position and remove the new task; the file SHALL then read as before
the move when nothing else changed it in between.

#### Scenario: Move a subtask to a new task
- **GIVEN** the tasks p (important, dated 2026-12-05, tagged `#work`) with the subtasks a, b, and q
- **WHEN** the user moves b to a new task
- **THEN** the list reads p with the subtask a, a new task p (important, dated 2026-12-05, tagged
  `#work`) with the subtask b, and q

#### Scenario: Move a nested subtask
- **GIVEN** the task p with the subtask a, which has the subtask a1, and the task q
- **WHEN** the user moves a1 to a new task
- **THEN** a new task a with the subtask a1 is inserted between p and q

#### Scenario: Cancel moving a subtask to a new task
- **GIVEN** the user moved b, the second of the subtasks a, b, c of p, to a new task
- **WHEN** the user cancels it
- **THEN** p has the subtasks a, b, c again and the new task is gone
