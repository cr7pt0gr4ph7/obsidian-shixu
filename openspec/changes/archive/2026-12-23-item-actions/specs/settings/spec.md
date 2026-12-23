## MODIFIED Requirements

### Requirement: Deadline warning setting

"General" SHALL offer, after "Auto-postpone overdue tasks", the number setting "Warn before a
deadline" with the description "Highlight a task's deadline this many days before it. 0 turns the
warning off." It SHALL accept whole numbers from 0 to 30, default 2; other input SHALL be reset to the previous
value with the notice "Enter a whole number of days from 0 to 30".
A change SHALL be saved immediately and update an open view.

#### Scenario: Default
- **GIVEN** a new installation
- **THEN** "Warn before a deadline" is 2

#### Scenario: Change the warning
- **GIVEN** today is 2026-12-05 and the task `- [ ] Report 📅 2026-12-05 🗓️ 2026-12-10` is shown
- **WHEN** the user sets "Warn before a deadline" to 5
- **THEN** the task's deadline mark is highlighted as a warning in the open view

#### Scenario: Invalid input
- **WHEN** the user enters `-1` or `abc`
- **THEN** the setting keeps its previous value and the notice "Enter a whole number of days from 0 to 30" is shown
