## ADDED Requirements

### Requirement: Section names in saved settings

The plugin SHALL save the section chosen as "Default view" under one of these names: `all` ("All"),
`matrix` ("Matrix"), `schedule` ("Schedule"), `unscheduled` ("Unscheduled"), `recurring`
("Recurring"), `memos` ("Memos"), `day` ("My day"), `week` ("My week"), `month` ("My month") and
`stats` ("Statistics"). A name saved by an earlier version SHALL be read as the same section: `list`
as `all`, `quadrant` as `matrix`, `undated` as `unscheduled`, `repeat` as `recurring` and `memo` as
`memos`; the plugin SHALL write the new name the next time it saves the settings. A name the plugin
does not know SHALL be treated like an unset "Default view".

#### Scenario: New name is saved
- **WHEN** the user sets "Default view" to "Matrix"
- **THEN** the saved settings hold `"defaultSection": "matrix"`

#### Scenario: Old name is still understood
- **GIVEN** the saved settings of an earlier version hold `"defaultSection": "quadrant"`
- **WHEN** the user updates the plugin and opens the view
- **THEN** "Matrix" is shown and "Default view" in the settings shows "Matrix"

#### Scenario: Old name is replaced on the next save
- **GIVEN** the saved settings hold `"defaultSection": "undated"`
- **WHEN** the user changes any setting
- **THEN** the saved settings hold `"defaultSection": "unscheduled"`

#### Scenario: Old name of All
- **GIVEN** the saved settings hold `"defaultSection": "list"`
- **WHEN** the user opens the view
- **THEN** "All" is shown

#### Scenario: Unknown name
- **GIVEN** the saved settings hold `"defaultSection": "kanban"`
- **WHEN** the user opens the view
- **THEN** "My day" is shown
