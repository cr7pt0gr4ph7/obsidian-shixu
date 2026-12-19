## ADDED Requirements

### Requirement: Open a goal's tasks

Clicking the figures of a goal card ("14 of 22 tasks", "5 / 12 books") SHALL show "All" filtered to
that goal alone, replacing the active tag, list and goal filters.

#### Scenario: From the card to the tasks
- **GIVEN** "Goals" is shown and the tag filter `#x` is active
- **WHEN** the user clicks "14 of 22 tasks" on the card of `Ship v2`
- **THEN** "All" is shown with the only filter `◎ Ship v2`
