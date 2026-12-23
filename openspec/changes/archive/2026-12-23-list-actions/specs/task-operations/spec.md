## MODIFIED Requirements

### Requirement: Undo

The plugin SHALL keep an undo history of up to 30 steps for task changes made in the plugin (add,
edit, complete, fail, reopen, reschedule, move, reorder, reset order, delete and batch actions) and
for deleting a list (see task-lists "Undoing a list deletion"). Each step SHALL restore the affected
list files to their content before the change. If a file cannot be written while undoing, a notice
SHALL say so and the step SHALL stay the next one to undo, so that nothing it holds is lost.

#### Scenario: Batch undo
- **WHEN** the user deletes three tasks of two lists with a batch action and undoes
- **THEN** both list files are restored in one step

#### Scenario: Undo that cannot be written
- **GIVEN** the user deleted the list `Old`, and its file cannot be created
- **WHEN** the user presses Ctrl+Z
- **THEN** the notice reads `Couldn't undo: delete list "Old". Nothing was lost; you can try again.`, and Ctrl+Z brings the list back once its file can be created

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

### Requirement: Undo access and scope

Undo SHALL be
available with Ctrl/Cmd+Z in the view, the header's "Undo" button (tooltip: "Undo (Ctrl+Z)") and
the mobile "⋯" menu, and SHALL show a notice naming the undone step. List creation, renaming
and reordering, changes to contexts and their order, moving memos, settings, automatic postponing and updating or removing the list figures in all lists (see
list-figures "Figures in all lists") SHALL NOT be undoable.

#### Scenario: Undo a completion
- **WHEN** the user completes a task and presses Ctrl+Z
- **THEN** the task is open again and a notice names the undone action

#### Scenario: Undo button
- **GIVEN** the user completed `a`
- **WHEN** the user clicks "Undo" in the header
- **THEN** `a` is open again and the notice reads "Undone: complete "a""

#### Scenario: Undo from the mobile menu
- **GIVEN** the user completed a task on a phone
- **WHEN** the user chooses "Undo: …" in the `⋯` menu
- **THEN** the task is open again

#### Scenario: List changes are not undoable
- **WHEN** the user renames a list and then presses Ctrl+Z
- **THEN** the list keeps its new name

#### Scenario: Settings are not undoable
- **WHEN** the user changes a setting and then presses Ctrl+Z in the view
- **THEN** the setting keeps its new value

#### Scenario: Updating all lists is not a step
- **GIVEN** the user completed `a` and then ran "Update list figures"
- **WHEN** the user presses Ctrl+Z
- **THEN** `a` is open again and its list file has the content from before the completion
