## ADDED Requirements

### Requirement: Neglected goals setting

"General" SHALL offer "Mark goals as neglected after", a whole number of days from 0 to 365, 14 by
default; 0 turns the mark off. A change SHALL be saved when the input is left and update an open
view; a value that is not such a number SHALL be rejected with a notice and the previous value
restored.

#### Scenario: Default
- **GIVEN** a new installation
- **THEN** "Mark goals as neglected after" is 14

#### Scenario: Change the number
- **GIVEN** "Goals" is open and a goal's last work item was completed 10 days ago
- **WHEN** the user sets "Mark goals as neglected after" to 7 and leaves the input
- **THEN** the goal is marked as neglected without reopening the view

#### Scenario: Turn off
- **WHEN** the user sets "Mark goals as neglected after" to 0
- **THEN** no goal is marked as neglected

#### Scenario: Invalid value
- **WHEN** the user enters `-3` and leaves the input
- **THEN** a notice is shown and the previous value is restored
