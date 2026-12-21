## ADDED Requirements

### Requirement: Deadline mark

The meta of an open task with a deadline SHALL show a deadline mark after its date: "Due" followed
by the deadline as a relative date (e.g. "Due today", "Due Fri", "Due 12/31 Thu"), with the full
date as its tooltip. A deadline-only task SHALL show the mark in place of a date. The mark SHALL be
highlighted as a warning when the deadline is today or at most N days ahead, N being the setting
"Warn before a deadline", or when the task's date is after its deadline. When the deadline is
before today, the mark SHALL read "Overdue N days" and be highlighted like an overdue date. Rows of
completed tasks SHALL show no deadline mark.

#### Scenario: Deadline far ahead
- **GIVEN** the interface is English, today is Saturday 2026-12-05, "Warn before a deadline" is 2 and the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** its row shows "Tue" and the mark "Due Fri", not highlighted

#### Scenario: Deadline close
- **GIVEN** today is 2026-12-09, "Warn before a deadline" is 2 and the task `- [ ] Report 📅 2026-12-09 🗓️ 2026-12-11`
- **THEN** the mark "Due Fri" is highlighted as a warning

#### Scenario: Warning turned off
- **GIVEN** today is 2026-12-11, "Warn before a deadline" is 0 and the task `- [ ] Report 📅 2026-12-11 🗓️ 2026-12-11`
- **THEN** the mark "Due today" is not highlighted

#### Scenario: Deadline passed
- **GIVEN** today is 2026-12-14 and the open task `- [ ] Report 📅 2026-12-14 🗓️ 2026-12-11 [postponed::6]`
- **THEN** its row shows "Postponed 6 days" and the highlighted mark "Overdue 3 days"

#### Scenario: Planned after the deadline
- **GIVEN** today is 2026-12-05, "Warn before a deadline" is 2 and the task `- [ ] Report 📅 2026-12-20 🗓️ 2026-12-18`
- **THEN** the mark "Due 12/18 Fri" is highlighted as a warning

#### Scenario: Deadline-only task
- **GIVEN** today is Saturday 2026-12-05 and the task `- [ ] Tax return 🗓️ 2026-12-31`
- **THEN** its row shows no date and the mark "Due 12/31 Thu", with the tooltip "Deadline: 2026-12-31"

#### Scenario: Completed task
- **GIVEN** the task `- [x] Report 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09`
- **THEN** its row shows no deadline mark
