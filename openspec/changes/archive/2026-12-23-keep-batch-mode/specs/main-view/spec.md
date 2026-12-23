## MODIFIED Requirements

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, close the detail drawer opened from the "What now?" screen, close the "What now?" screen (see
what-now "Leaving the screen"), leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
close the detail drawer (saving pending edits), leave batch mode, or clear the search and tag filter.
In "Goals", "Memos", "Recently deleted" and "Activity" the search it clears SHALL be the section's own. While a
menu is open, Escape SHALL close the menu and do nothing else. While a dialog is open, keys SHALL act only in the
dialog, also when nothing in it has the focus. While the view is the active tab,
Escape SHALL NOT make Obsidian switch to another tab.

#### Scenario: Escape closes the drawer
- **GIVEN** a task is open in the detail drawer and no field has focus
- **WHEN** the user presses Escape
- **THEN** pending edits are saved, the drawer closes and the Quiet Tasks tab stays active

#### Scenario: Escape in a field
- **GIVEN** the search box has focus
- **WHEN** the user presses Escape
- **THEN** the search box loses focus and nothing else changes

#### Scenario: Escape leaves the zoomed quadrant first
- **GIVEN** quadrant Ⅱ is zoomed, batch mode is on and a search is entered
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown, and batch mode and the search are unchanged

#### Scenario: Escape leaves batch mode
- **GIVEN** no field has focus, batch mode is on with two tasks selected and a search is entered
- **WHEN** the user presses Escape
- **THEN** batch mode ends, the selection is cleared and the search is unchanged

#### Scenario: Escape closes the drawer before leaving batch mode
- **GIVEN** batch mode is on with two tasks selected and "Edit details" opened one of them in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the drawer closes and batch mode and the selection stay; a second Escape leaves batch mode

#### Scenario: Escape clears the filters
- **GIVEN** no field has focus, the drawer is closed, the search holds `invoice` and the tag `#billing` is active
- **WHEN** the user presses Escape
- **THEN** the search and the tag filter are cleared

#### Scenario: Escape cancels a cut first
- **GIVEN** no field has focus, the user cut the task a, and another task is open in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the row of a is no longer dimmed, a stays in its list and the drawer stays open
- **WHEN** the user presses Escape again
- **THEN** the drawer closes

#### Scenario: Escape closes What now before anything on the board
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the "What now?" screen is shown
- **WHEN** the user presses Escape
- **THEN** the screen closes, and batch mode, the selection and the search are unchanged

#### Scenario: Escape closes a menu only
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the menu of a task is open
- **WHEN** the user presses Escape
- **THEN** the menu closes, and batch mode, the selection and the search are unchanged
- **WHEN** the user presses Escape again
- **THEN** batch mode ends

#### Scenario: Keys in a dialog don't reach the board
- **GIVEN** batch mode is on with two tasks selected, and the user opened the batch details and clicked an empty place in them
- **WHEN** the user presses Ctrl+X or W
- **THEN** no task is cut, "What now?" does not open and batch mode stays on

#### Scenario: Escape closes a dialog only
- **GIVEN** batch mode is on with two tasks selected, and the user opened the batch details and clicked an empty place in them
- **WHEN** the user presses Escape
- **THEN** the dialog closes, and batch mode and the selection are unchanged

#### Scenario: Escape clears the search of a section
- **GIVEN** no field has focus and "Goals", "Memos", "Recently deleted" or "Activity" is shown with a search entered
- **WHEN** the user presses Escape
- **THEN** that search is cleared
