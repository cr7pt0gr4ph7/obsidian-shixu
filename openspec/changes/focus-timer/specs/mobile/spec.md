## ADDED Requirements

### Requirement: Focus timer on phones

On phones the focus chip SHALL be a bar of its own below the header, with the time, the title and the
"Pause" or "Resume" and "Stop" buttons. The `⋯` menu SHALL offer "Pause focus" or "Resume focus" and
"Stop focus" while a session exists. "Start focus" SHALL be reached through the long-press menu of a
task and the detail drawer. No status bar item and no system notification SHALL be shown.

#### Scenario: Bar below the header
- **GIVEN** the view is 400 pixels wide and a focus session runs for `Write report`
- **THEN** a bar below the header shows the remaining time, `Write report`, "Pause" and "Stop", and the header itself is unchanged

#### Scenario: Stop from the menu
- **GIVEN** a focus session runs on a phone
- **WHEN** the user opens `⋯` and chooses "Stop focus"
- **THEN** the session stops and its time is recorded

#### Scenario: Start by long-press
- **WHEN** the user long-presses an open task on a phone and chooses "Start focus"
- **THEN** a focus session runs for that task

#### Scenario: Menu while idle
- **GIVEN** no focus session exists
- **WHEN** the user opens `⋯`
- **THEN** the menu has no focus entries
