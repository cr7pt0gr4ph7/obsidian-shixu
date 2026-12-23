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

#### Scenario: Options in the dialog
- **WHEN** the user opens the repeat selector in "New task" or in the detail drawer of a task without a repeat rule
- **THEN** it offers "No repeat", "Daily", "Every weekday", "Weekly", "Monthly" and "Yearly"

#### Scenario: Interval rules
- **GIVEN** the interface is English
- **WHEN** tasks repeat `every 3 weekdays` and `every 2 months`
- **THEN** the rules are shown as "Every 3 weekdays" and "Every 2 months" and their next dates advance by 3 weekdays and 2 months

#### Scenario: Non-standard rule in the drawer
- **GIVEN** a task with `🔁 每天`
- **WHEN** the user opens it in the detail drawer
- **THEN** the repeat selector shows `每天` as the selected extra option

### Requirement: Next occurrence date

The next date SHALL be computed by advancing the task's date (or today if it has none) by the rule's
period, as many periods as needed until the result is after today. Months and years SHALL be added
with end-of-month clamping (January 31 + 1 month = February 28 or 29). `every weekday` SHALL skip
Saturdays and Sundays. A standard rule with continuations (see task-file-format "Repeat rule syntax")
SHALL advance by the standard rule it starts with; the continuations SHALL NOT change the date. Any
other rule SHALL give the day after the task's date.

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

#### Scenario: Task without a date
- **GIVEN** today is 2026-12-05
- **WHEN** the task `🔁 every day` without a date is completed
- **THEN** the next occurrence is dated 2026-12-06

#### Scenario: Future task
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-10 🔁 every day` is completed
- **THEN** the next occurrence is dated 2026-12-11

#### Scenario: Interval
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-03 🔁 every 2 weeks` is completed
- **THEN** the next occurrence is dated 2026-12-17

#### Scenario: Leap day
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2024-02-29 🔁 every year` is completed
- **THEN** the next occurrence is dated 2027-02-28

#### Scenario: Weekday interval
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the task `📅 2026-12-04 🔁 every 3 weekdays` is completed
- **THEN** the next occurrence is dated Wednesday 2026-12-09

#### Scenario: Custom rule
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-01 🔁 每天` is completed
- **THEN** the next occurrence is dated 2026-12-02

#### Scenario: Standard rule with a continuation
- **GIVEN** today is 2026-12-05
- **WHEN** the task `📅 2026-12-15 🔁 every month on the 15th` is completed
- **THEN** the next occurrence is dated 2027-01-15 and keeps the rule `every month on the 15th`

### Requirement: Human-readable rule names

Standard rules SHALL be shown localized, e.g. "Daily", "Every weekday", "Every 2 weeks"; other
rules, including standard rules with continuations, SHALL be shown verbatim. An interval of 1 SHALL be shown like the single-period rule.

#### Scenario: Interval of one
- **WHEN** a task repeats `every 1 week`
- **THEN** `every 1 week` is shown as "Weekly"

#### Scenario: English names
- **GIVEN** the interface is English
- **THEN** `every day`, `every weekday`, `every 2 weeks` and `every 3 months` are shown as "Daily", "Every weekday", "Every 2 weeks" and "Every 3 months"

#### Scenario: Chinese names
- **GIVEN** the interface is Chinese
- **THEN** `every day`, `every weekday` and `every 2 weeks` are shown as "每天", "每个工作日" and "每2周"

#### Scenario: Custom rule verbatim
- **WHEN** a task repeats `每月15号`
- **THEN** the rule is shown as `每月15号`

#### Scenario: Continuation in the name
- **WHEN** a task repeats `every month on the 15th`
- **THEN** its row and the repeat selector in the detail drawer show `every month on the 15th`
