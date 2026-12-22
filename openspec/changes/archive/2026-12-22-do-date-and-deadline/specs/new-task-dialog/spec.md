## ADDED Requirements

### Requirement: Deadline in the dialog

The dialog SHALL have a date input "Deadline" after the due date input, empty by default. The date
presets, "No date" included, SHALL not change it. The task SHALL be created with that deadline; a
deadline recognized in the title (see quick-add-parsing "Deadlines") SHALL win over the input, as a
date in the title wins over the date input.

#### Scenario: Date and deadline
- **GIVEN** today is 2026-12-05
- **WHEN** the user enters the title `Report`, picks "Tomorrow", enters 2026-12-11 in "Deadline" and creates the task
- **THEN** the list contains `- [ ] Report 📅 2026-12-06 🗓️ 2026-12-11`

#### Scenario: Deadline without a date
- **WHEN** the user enters the title `Tax return`, picks "No date", enters 2026-12-31 in "Deadline" and creates the task
- **THEN** the list contains `- [ ] Tax return 🗓️ 2026-12-31`

#### Scenario: Deadline typed in the title
- **GIVEN** today is Saturday 2026-12-05 and English is enabled
- **WHEN** the user enters the title `Report due friday`, enters 2026-12-31 in "Deadline" and creates the task
- **THEN** the task `Report` is created with the deadline 2026-12-11
