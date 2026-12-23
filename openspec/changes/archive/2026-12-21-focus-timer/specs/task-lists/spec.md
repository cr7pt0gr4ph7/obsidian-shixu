## ADDED Requirements

### Requirement: Focus log file is not a list

The file set as the focus log (see settings "Focus settings") SHALL NOT be a list, even when it lies
inside the task folder: it SHALL NOT appear in the sidebar and its lines SHALL NOT be tasks.

#### Scenario: Focus log inside the task folder
- **GIVEN** the task folder is `/` and the focus log is `Projects/Focus log.md`
- **WHEN** the plugin reads the lists
- **THEN** there is no list `Projects/Focus log` and no task from its lines

#### Scenario: Another file of that name
- **GIVEN** the task folder is `Projects/Tasks` and the focus log is `Projects/Focus log.md`
- **WHEN** the vault contains `Projects/Tasks/Focus log.md`
- **THEN** `Focus log` is a list like any other
