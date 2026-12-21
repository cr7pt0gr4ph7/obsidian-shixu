## ADDED Requirements

### Requirement: Deadline warning setting

"General" SHALL offer, after "Auto-postpone overdue tasks", the number setting "Warn before a
deadline" with the description "Highlight a task's deadline this many days before it. 0 turns the
warning off." It SHALL accept whole numbers from 0 to 30, default 2; other input SHALL be ignored.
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
- **THEN** the setting keeps its previous value

### Requirement: Date emoji hint for deadlines

The description of "Date emoji" SHALL say that the date is the day a task is planned for, that a
deadline is always written as `🗓️`, and that with "📅 Due date" the Tasks plugin reads both the date
and the deadline of a task as its due date, so "⏳ Scheduled date" is the choice for vaults that
also use the Tasks plugin.

#### Scenario: Hint shown
- **WHEN** the user opens "Markdown fields"
- **THEN** the description of "Date emoji" names `🗓️` as the deadline emoji and recommends "⏳ Scheduled date" for use with the Tasks plugin
