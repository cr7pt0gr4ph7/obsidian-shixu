## ADDED Requirements

### Requirement: Current value property name

"Markdown fields" SHALL offer the name of the goal's current-value property after the target
property, with the defaults `current` (English) and `当前值` (Chinese), validated, reset and initially
chosen like the other goal property names (see "Goal field and property name settings" and "Initial
goal settings").

#### Scenario: Input
- **GIVEN** the interface is English
- **WHEN** the user opens "Markdown fields"
- **THEN** an input for the current-value property follows the target property, described with "Default: current (English), 当前值 (Chinese)."

#### Scenario: Rename the property
- **GIVEN** the current-value property is named `done` and a goal's value is 5
- **WHEN** the user clicks `+` on the goal's card
- **THEN** the note's frontmatter has `done: 6`

#### Scenario: Initial name in a Chinese vault
- **GIVEN** the goal field name is saved as `目标` and no current-value property name is saved
- **WHEN** the plugin starts
- **THEN** the current-value property name `当前值` is saved
