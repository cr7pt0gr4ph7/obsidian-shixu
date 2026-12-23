## MODIFIED Requirements

### Requirement: Handing over to the dialog

Alt+Enter in the field, or its expand button with the tooltip "Open in "New task" (Alt+Enter)",
SHALL open the "New task" dialog with the field's text as the title and the card's defaults (list,
date, active tag) preset, and close the field. Nothing SHALL be added until the dialog is confirmed.

#### Scenario: Alt+Enter opens the dialog
- **GIVEN** the field of the `Home` section holds `Plan trip`
- **WHEN** the user presses Alt+Enter
- **THEN** "New task" opens with the title `Plan trip` and the list `Home`, no task is added and the `Home` section shows the line again

#### Scenario: Expand button on a day card
- **GIVEN** the field of the card of 2026-12-21 holds `Plan trip` and its chip shows `Work`
- **WHEN** the user clicks the expand button
- **THEN** "New task" opens with the title `Plan trip`, the list `Work` and the date 2026-12-21

#### Scenario: Empty field
- **WHEN** the user presses Alt+Enter in the empty field of the `Home` section
- **THEN** "New task" opens with an empty title and the list `Home`
