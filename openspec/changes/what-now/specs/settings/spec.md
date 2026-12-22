## ADDED Requirements

### Requirement: What now settings

The settings tab SHALL have a group "What now?", after "Focus", with: "Day's manual order", a
choice between "Only as a tie-breaker" (the initial value) and "Always first", with a description
of both (see what-now "Suggested task"); and "Duration tags", an ordered list of rows with a tag
field with tag suggestions and a number of minutes (1 to 480), initially `5min` 5, `15min` 15,
`30min` 30 and `1h` 60. A leading `#` in a tag SHALL be ignored, tags SHALL be compared without
case, and a row whose tag is not a valid tag or is repeated, or whose minutes are outside the
range, SHALL be marked and ignored. Rows SHALL be added, moved and deleted like the grouping rules
(see "Grouping rule settings"). Changes SHALL be saved at once, SHALL apply to an open "What now?"
screen and SHALL rewrite no list file. The skips of "Not now" and "Later today" SHALL be saved in
the settings file but SHALL NOT be shown in the settings tab.

#### Scenario: Initial values
- **GIVEN** a new installation
- **WHEN** the user opens the settings tab
- **THEN** the group "What now?" shows "Day's manual order" set to "Only as a tie-breaker" and the duration tags `5min` (5), `15min` (15), `30min` (30) and `1h` (60)

#### Scenario: Add a duration tag
- **WHEN** the user adds the row `#quick` with 10 minutes
- **THEN** a task tagged `#quick` without an estimate has a length of 10 minutes on the "What now?" screen, and no list file is rewritten

#### Scenario: Invalid row
- **WHEN** the user enters the tag `#123` or 0 minutes in a row
- **THEN** the row is marked and ignored, and the other rows still apply

#### Scenario: Change the manual order setting
- **GIVEN** the "What now?" screen would suggest `c` before the ordered tasks `a` and `b`
- **WHEN** the user sets "Day's manual order" to "Always first"
- **THEN** the screen suggests `a` first
