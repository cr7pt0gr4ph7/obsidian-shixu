## MODIFIED Requirements

### Requirement: Quick date buttons

For an open task the drawer SHALL offer "Today", "Tomorrow", "Weekend" (the coming Saturday, or
today on a Saturday), "Next week" (+7 days), "Next month" (same day next month, clamped to its
last day) and — if the task has a date or start date — "Clear" (removes both). They SHALL
reschedule like the task menu. The buttons SHALL form one Tab stop, navigable with the arrow keys,
Home and End.

#### Scenario: Weekend on a Saturday
- **GIVEN** today is Saturday 2026-12-05
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-05

#### Scenario: Weekend on a Sunday
- **GIVEN** today is Sunday 2026-12-06
- **WHEN** the user clicks "Weekend"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Clear dates
- **WHEN** the user clicks "Clear" on a multi-day task
- **THEN** its start date and date are removed
