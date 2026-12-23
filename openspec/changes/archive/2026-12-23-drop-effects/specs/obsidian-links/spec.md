## ADDED Requirements

### Requirement: Dropping a task on a note

On desktop, a task dragged from the plugin view and dropped on an open note in the editor SHALL insert a link to the task at the
place of the drop, the same link as the one text turned into a task is replaced with (see task-capture): it goes to the task's line in its list file and
shows the title. A task without a block id SHALL get one, as "Copy link" gives it. The task SHALL stay where it is. A
dropped batch selection SHALL insert one link per line, in display order, with one undo step for the new block ids; the
inserted text is undone in the note. Dropping on a list file SHALL insert nothing, with the notice "Links to tasks can't be
dropped into list files".

#### Scenario: Task without a block id
- **GIVEN** the task `Call Bob` without a block id, the task `b ^mine`, and the open note `Plan`
- **WHEN** the user drops `Call Bob`, then `b`, on the note
- **THEN** the note has a link to `Call Bob`, whose line got a block id, and the link `[[Home#^mine|b]]`

#### Scenario: Selection
- **GIVEN** batch mode with the tasks `a` and `b` selected
- **WHEN** the user drops them on a note
- **THEN** the note has a link to `a` and, on the next line, one to `b`, and one undo in the plugin removes both block ids

#### Scenario: List file
- **WHEN** the user drops a task on the open list file `Work.md`
- **THEN** neither file changes and the notice "Links to tasks can't be dropped into list files" is shown
