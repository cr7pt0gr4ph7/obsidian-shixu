## MODIFIED Requirements

### Requirement: Changing priority by drag and drop

Dropping a task on a quadrant SHALL set its important and urgent flags to that quadrant's and show a
notice, also when it is dropped on the left half of a row in the quadrant: the task gets no place before that row and
the sort mode stays. A subtask SHALL become a top-level task (see task-operations "Drops that set what a card stands
for").

#### Scenario: Drag to quadrant Ⅰ
- **WHEN** the user drops a quadrant Ⅳ task on quadrant Ⅰ
- **THEN** the task is saved with both the important and the urgent field

#### Scenario: Drag to quadrant Ⅳ
- **GIVEN** the task `- [ ] a [important::yes] [urgent::yes]`
- **WHEN** the user drops it on quadrant Ⅳ
- **THEN** the line is saved as `- [ ] a` and a notice is shown

#### Scenario: Drag to quadrant Ⅱ
- **WHEN** the user drops a quadrant Ⅲ task on quadrant Ⅱ
- **THEN** the task is saved as important and no longer urgent

#### Scenario: Drop on a row
- **GIVEN** the matrix sorted by priority with a quadrant Ⅳ task and the quadrant Ⅱ task `q`
- **WHEN** the user drops the former on the left half of the line of `q`
- **THEN** it is important and not urgent, the notice "Moved to "Important, not urgent"" is shown, and the matrix is still sorted by priority
