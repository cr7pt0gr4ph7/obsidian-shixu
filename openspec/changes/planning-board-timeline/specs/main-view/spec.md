## MODIFIED Requirements

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
appearance", and its name; for "My month": the month and year) and, depending on the section:
date navigation (see the boards), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
"My month"), the sort button (not in "Schedule"), the "Batch" button (not in "My month" and
"Schedule"), the "Groups" toggle ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"; see list-boards "Groups toggle") and the "Undo" button (while undo is possible). In the
board layout of "My day" and "My week" (see planning-boards "Planning board layouts") the header
SHALL show neither "Batch" nor "Groups".

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch, "Report" (daily report), the sort button, "Batch", "Groups", the search box, "Hide completed" and `+`

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows "Undo" with the step's label and Ctrl+Z as tooltip, e.g. `complete "a" (Ctrl+Z)`

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home`
- **WHEN** the user clicks the icon
- **THEN** "List appearance" opens for `Home`

#### Scenario: Header of My month
- **GIVEN** the interface is English
- **WHEN** "My month" is shown for December 2026
- **THEN** the header title is "Dec 2026", followed by the date navigation, the report buttons, the sort button, "Groups", the search box, "Completed only" and `+`, but no "Batch" button

#### Scenario: Header of All
- **WHEN** "All" is shown
- **THEN** the header shows the layout switch, the sort button, "Batch" and "Groups", and no date navigation or report buttons

#### Scenario: Header of Schedule
- **WHEN** "Schedule" is shown
- **THEN** the header shows neither the sort button nor "Batch"

#### Scenario: No Undo button without undo
- **GIVEN** nothing can be undone
- **THEN** the header shows no "Undo" button

#### Scenario: Header of My day in the board layout
- **WHEN** "My day" is shown in the board layout
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch reading "List", "Report", the sort button, the search box, "Hide completed" and `+`, but no "Batch" and no "Groups"

#### Scenario: Header of My week
- **WHEN** "My week" is shown in the list layout
- **THEN** the header has ‹, "This week", ›, the layout switch reading "Board", the sort button, "Batch" and "Groups"
- **WHEN** the user clicks "Board"
- **THEN** the layout switch reads "List" and "Batch" and "Groups" are no longer shown

#### Scenario: Groups choice is kept
- **GIVEN** "Groups" is on in the list layout of "My week"
- **WHEN** the user switches to the board layout and back
- **THEN** "Groups" is still on
