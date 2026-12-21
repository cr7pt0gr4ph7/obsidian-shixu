## ADDED Requirements

### Requirement: Actionable filter in the matrix

The filter bar of the matrix SHALL have a toggle pill "Actionable" after the date pills. While it is
on, the quadrants SHALL show only actionable tasks (see "Actionable tasks" in `task-dependencies`),
on top of the list, tag and date filters. It SHALL count as a set matrix filter: the "Reset" button
and the number of matching tasks are shown, and "Reset" SHALL turn it off.

#### Scenario: Hide blocked and waiting tasks
- **GIVEN** the list `Work` with the open important tasks `- [ ] a ⏫ ^a1`, `- [ ] b ⏫ [blockedBy::[[Work#^a1]]]` and `- [ ] c ⏫ [waiting::[[Alice]]]`
- **WHEN** the user turns "Actionable" on
- **THEN** the quadrant of important tasks shows only `a`

#### Scenario: Together with a date pill
- **GIVEN** "Actionable" is on
- **WHEN** the user picks "Today"
- **THEN** only actionable tasks on today or overdue are shown

#### Scenario: Reset turns it off
- **GIVEN** "Actionable" is on and no other matrix filter is set
- **THEN** "Reset" and the number of matching tasks are shown
- **WHEN** the user clicks "Reset"
- **THEN** "Actionable" is off and blocked and waiting tasks are shown again
