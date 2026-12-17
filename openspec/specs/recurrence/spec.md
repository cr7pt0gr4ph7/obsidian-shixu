# recurrence Specification

## Purpose

Defines repeat rules: which rules exist, how the date of the next occurrence is computed, and how
rules are named in the interface.

## Requirements

### Requirement: Standard repeat rules

The standard rules SHALL be `every day`, `every weekday` (Monday to Friday), `every week`,
`every month` and `every year`, each optionally with an interval: `every N days|weekdays|weeks|months|years`.
The "New task" dialog and the detail drawer SHALL offer "No repeat" and the five single-period
rules; a task with any other rule SHALL show that rule as an extra option in the detail drawer.

#### Scenario: Custom rule in the drawer
- **GIVEN** a task with `🔁 every 2 weeks`
- **WHEN** the user opens it in the detail drawer
- **THEN** the repeat selector shows "Every 2 weeks" as the selected option

### Requirement: Next occurrence date

The next date SHALL be computed by advancing the task's date (or today if it has none) by the rule's
period, as many periods as needed until the result is after today. Months and years SHALL be added
with end-of-month clamping (January 31 + 1 month = February 28 or 29). `every weekday` SHALL skip
Saturdays and Sundays. A rule that is not a standard rule SHALL give the day after the task's date.

#### Scenario: Overdue monthly task rolls into the future
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-11-01 🔁 every month` is completed
- **THEN** the next occurrence is dated 2027-01-01

#### Scenario: Month end
- **GIVEN** today is 2026-01-01
- **WHEN** the task `📅 2026-01-31 🔁 every month` is completed
- **THEN** the next occurrence is dated 2026-02-28

#### Scenario: Weekday after Friday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-04 🔁 every weekday` is completed
- **THEN** the next occurrence is dated Monday 2026-12-07

### Requirement: Human-readable rule names

Standard rules SHALL be shown localized, e.g. "Every day", "Every weekday", "Every 2 weeks"; other
rules SHALL be shown verbatim. An interval of 1 SHALL be shown like the single-period rule.

#### Scenario: Interval of one
- **WHEN** a task repeats `every 1 week`
- **THEN** `every 1 week` is shown as "Every week"
