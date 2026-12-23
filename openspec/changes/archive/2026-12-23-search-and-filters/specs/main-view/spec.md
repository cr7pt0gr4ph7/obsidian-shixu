## MODIFIED Requirements

### Requirement: Search

Typing in the header's search box SHALL filter the tasks of the current board to those whose title,
note, `#tags` or list name contains the text (case-insensitive), or that have such a subtask. All task
boards SHALL look at the same places. The search SHALL cover the full history, including completed tasks. The `×` button SHALL clear it, and `/`
SHALL focus the search box. On boards without their own filter bar a removable pill SHALL show the
active query.

#### Scenario: Search finds a completed task
- **WHEN** the user types `invoice` in "All"
- **THEN** open and completed tasks mentioning "invoice" are listed, with the completed group expanded

#### Scenario: Search fields
- **GIVEN** a task `Call bank` with the note `ask about invoice`, a task `Pay` tagged `#invoices`, a task `Review` in the list `Invoices` and a task `Taxes` with the subtask `Send invoice`
- **WHEN** the user types `INVOICE` in "All"
- **THEN** all four tasks are shown

#### Scenario: List name on every board
- **GIVEN** today is 2026-12-05 and the list `Work` holds the open task `Report 📅 2026-12-05`
- **WHEN** the user types `work` in "All", "My day", "My week", "My month", "Matrix" or "Schedule"
- **THEN** `Report` is shown

#### Scenario: Clear the search
- **GIVEN** the search box holds `invoice`
- **WHEN** the user clicks `×`
- **THEN** the search is cleared and all tasks are shown again

#### Scenario: Focus with slash
- **GIVEN** the view has focus and no text field is focused
- **WHEN** the user presses `/`
- **THEN** the search box gets focus
- **AND** in the phone header, where the box is hidden until it is used, it is shown

#### Scenario: Query pill
- **GIVEN** "My day" is shown
- **WHEN** the user searches for `invoice`
- **THEN** a pill with the query is shown, and clicking it clears the search

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, close the detail drawer opened from the "What now?" screen, close the "What now?" screen (see
what-now "Leaving the screen"), leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
close the detail drawer (saving pending edits), leave batch mode, or clear the search and tag filter.
In "Goals", "Memos", "Recently deleted" and "Activity" the search it clears SHALL be the section's own. While a
menu is open, Escape SHALL close the menu and do nothing else. While the view is the active tab,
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

#### Scenario: Escape clears the search of a section
- **GIVEN** no field has focus and "Goals", "Memos", "Recently deleted" or "Activity" is shown with a search entered
- **WHEN** the user presses Escape
- **THEN** that search is cleared
