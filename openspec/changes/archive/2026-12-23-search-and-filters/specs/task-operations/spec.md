## MODIFIED Requirements

### Requirement: Overdue by deadline

An open task whose deadline is before today SHALL count as overdue wherever the plugin shows or
counts overdue tasks (the quick filters "Overdue" and "Postponed", the matrix's "Overdue" and "Postponed" filters, the count of
postponed or overdue tasks in "Statistics"), whatever its date is.

#### Scenario: Postponed filter with a passed deadline
- **GIVEN** today is 2026-12-18 and the open tasks `- [ ] a 📅 2026-12-20 🗓️ 2026-12-16` and `- [ ] b 📅 2026-12-20 🗓️ 2026-12-22`
- **WHEN** the user picks the quick filter "Postponed"
- **THEN** `a` is shown and `b` is not

#### Scenario: Completed task is not overdue
- **GIVEN** today is 2026-12-18 and the task `- [x] a 🗓️ 2026-12-16 ✅ 2026-12-17`
- **WHEN** the user picks the quick filter "Postponed"
- **THEN** `a` is not shown
