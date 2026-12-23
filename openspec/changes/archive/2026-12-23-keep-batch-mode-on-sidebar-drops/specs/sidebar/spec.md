## MODIFIED Requirements

### Requirement: Dropping tasks on tags and My day

Besides the lists (see task-lists), the sidebar SHALL take dropped tasks and batch selections on its tags, in "Tags" and in
"My favorites", and on "My day", each highlighted while a task is dragged over it. A tag SHALL be added to the
tasks, subtasks included, which stay where they are, with the notice "Added #work to 1 task"; a task that has the tag
SHALL stay unchanged. "My day" SHALL move the tasks to today as a drop on today's card does, a subtask as a top-level task,
without giving them a place in its order. Each drop SHALL be one undo step and SHALL keep batch mode and the selection. The other
sections SHALL refuse a dragged task.

#### Scenario: Drop on a tag
- **GIVEN** the task `a` with the subtask `s`, and the tag `work` in use
- **WHEN** the user drops `a`, then `s`, on `work` in the sidebar
- **THEN** both have `#work`, `s` is still a subtask of `a`, and a notice "Added #work to 1 task" is shown each time

#### Scenario: Selection on a tag
- **GIVEN** batch mode with three tasks selected, one of them with `#work`
- **WHEN** the user drops them on `work`
- **THEN** all have `#work`, the notice reads "Added #work to 2 tasks", batch mode stays on with the three tasks selected, and one undo removes the added tags

#### Scenario: Drop on My day
- **GIVEN** the task `a 📅 2026-12-09` with the subtask `s`, today being 2026-12-05
- **WHEN** the user drops `s`, then `a`, on "My day" in the sidebar
- **THEN** `s` is a top-level task after `a`, both are due 2026-12-05, and the notice reads "Rescheduled to Today"
