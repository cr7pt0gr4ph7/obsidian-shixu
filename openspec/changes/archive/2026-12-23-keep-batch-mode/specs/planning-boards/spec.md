## MODIFIED Requirements

### Requirement: Planning board layouts

"My day" and "My week" SHALL each be shown in the list layout (the stack of day cards) or the board
layout (the timeline of "Timeline columns"). The header button ("Board" / "List") SHALL switch the
shown board between them. The choice SHALL be saved for each of the two boards on its own,
independently of the layout of "All"; the list layout is the default. The board layout SHALL show
the same days as the list layout, with the same date navigation and day span. The board layout
SHALL show no batch mode, but switching to it SHALL NOT end it (see task-rows "Leaving batch mode").

#### Scenario: Switch My week to the board
- **GIVEN** today is Saturday 2026-12-19
- **WHEN** the user clicks "Board" in "My week"
- **THEN** a timeline with seven columns from Monday 2026-12-14 to Sunday 2026-12-20 is shown, also after a restart
- **AND** the button reads "List"

#### Scenario: Switch back to the list
- **GIVEN** "My week" is shown in the board layout
- **WHEN** the user clicks "List"
- **THEN** the seven day cards are shown again, also after a restart

#### Scenario: List layout by default
- **GIVEN** a new installation
- **THEN** "My day" and "My week" show day cards

#### Scenario: Each board keeps its own layout
- **GIVEN** "All" uses the kanban layout and "My day" the list layout
- **WHEN** the user clicks "Board" in "My week"
- **THEN** "My day" still shows day cards and "All" still shows the kanban layout

#### Scenario: Day span in the board
- **GIVEN** today is 2026-12-19 and "My day" is shown in the board layout with "3 days"
- **THEN** the timeline has the columns 2026-12-19, 2026-12-20 and 2026-12-21
- **WHEN** the user clicks "7 days"
- **THEN** the timeline has seven columns from 2026-12-19 to 2026-12-25

#### Scenario: Navigate in the board
- **GIVEN** today is Saturday 2026-12-19 and "My week" is shown in the board layout
- **WHEN** the user clicks ›
- **THEN** the columns show Monday 2026-12-21 to Sunday 2026-12-27
- **WHEN** the user clicks "This week"
- **THEN** the columns show Monday 2026-12-14 to Sunday 2026-12-20 again

#### Scenario: Batch mode after switching the layout
- **GIVEN** batch mode is on in the list layout of "My day" with a task selected
- **WHEN** the user clicks "Board"
- **THEN** no checkboxes and no batch bar are shown
- **WHEN** the user clicks "List"
- **THEN** batch mode is on with the task selected
