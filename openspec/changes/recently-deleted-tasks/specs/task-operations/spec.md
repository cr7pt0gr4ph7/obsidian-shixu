## MODIFIED Requirements

### Requirement: Undo

The plugin SHALL keep an undo history of up to 30 steps for task changes made in the plugin (add,
edit, complete, fail, reopen, reschedule, move, reorder, reset order, delete, batch actions and
restoring a deleted task). Each step SHALL restore the affected list files to their content before
the change. Undoing a deletion or a restore SHALL also update "Recently deleted" (see
recently-deleted "Undoing deletions and restores").

#### Scenario: Batch undo
- **WHEN** the user deletes three tasks of two lists with a batch action and undoes
- **THEN** both list files are restored in one step

#### Scenario: Thirty steps
- **GIVEN** the user made 31 task changes
- **WHEN** the user undoes 31 times
- **THEN** the last 30 changes are undone and the first change is kept

#### Scenario: Undo a move
- **GIVEN** the user moved a task from `Work` to `Home`
- **WHEN** the user undoes
- **THEN** `Work.md` and `Home.md` have their previous content

#### Scenario: Undo a reorder
- **GIVEN** the user dragged c onto a in a list
- **WHEN** the user undoes
- **THEN** the list file lists a, b, c again
