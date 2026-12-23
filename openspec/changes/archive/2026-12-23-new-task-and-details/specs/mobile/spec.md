## ADDED Requirements

### Requirement: "New task" dialog on phones

In windows up to 760 pixels wide the buttons of the "New task" dialog ("Keep open", "Cancel", "Create as
done", "Create task") SHALL stay visible at the bottom of the dialog while its fields scroll behind them.
While the on-screen keyboard is shown, the dialog SHALL end above it, and a field that gets the focus
SHALL be scrolled to above the buttons.

#### Scenario: Buttons stay while the fields scroll
- **GIVEN** the "New task" dialog is open in a window of 390 × 700 pixels
- **WHEN** the user scrolls its fields from the top to the end
- **THEN** all four buttons are visible the whole time, and at the end the last field stands above them

#### Scenario: Buttons above the keyboard
- **GIVEN** the "New task" dialog is open on a phone
- **WHEN** the user taps the title and the on-screen keyboard appears
- **THEN** the dialog ends above the keyboard with its buttons visible
