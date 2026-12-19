## MODIFIED Requirements

### Requirement: Undo access and scope

Undo SHALL be
available with Ctrl/Cmd+Z in the view, the header's "Undo" button (tooltip: the step's label) and
the mobile "⋯" menu, and SHALL show a notice naming the undone step. List creation, renaming,
deletion, settings, automatic postponing and updating or removing the list figures in all lists (see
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
