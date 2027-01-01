## ADDED Requirements

### Requirement: Estimate in the dialog

The dialog SHALL have an input "Estimate" after the time input, empty by default, that takes a duration in the forms
of task-file-format "Time fields" (`45m`, `1h30m`, `1.5h`, `90`). It SHALL be preset with the estimate given by where the
dialog was opened (see "Presets from the context" and planning-boards "Drag to create in the schedule"). The task SHALL
be created with that estimate; an estimate or time range recognized in the title (see quick-add-parsing "Estimate,
people, blockers and links" and "Time ranges") SHALL win over the input. A value that is not a duration SHALL be
rejected with a notice when the input is left, and the previous value restored.

#### Scenario: Preset from a drag
- **WHEN** the dialog opens from a drag from 14:00 to 15:30 in "Schedule" on 2026-12-19
- **THEN** "Estimate" shows `1h30m`
- **WHEN** the user enters the title `Review` and creates the task
- **THEN** the list contains `- [ ] Review 📅 2026-12-19 ⏰ 14:00 [estimate::1h30m]`

#### Scenario: Estimate typed in the title
- **GIVEN** "Estimate" shows `1h30m` and English is enabled
- **WHEN** the user enters the title `Review est 45m` and creates the task
- **THEN** the task `Review` is created with an estimate of 45 minutes

#### Scenario: Empty by default
- **WHEN** the user opens "New task" from the header
- **THEN** "Estimate" is empty and the task is created without an estimate

#### Scenario: Not a duration
- **WHEN** the user enters `soon` in "Estimate" and leaves the input
- **THEN** a notice explains the format and the input is empty again
