# mobile Specification

## Purpose

Defines the layout and interactions on phones (viewport width up to 760 pixels) and touch devices.

## Requirements

### Requirement: Phone layout

At widths up to 760 pixels the view SHALL use a single-row header with a menu button, a search
button and a `⋯` button; the sidebar SHALL become a drawer opened by the menu button, with a backdrop
that closes it. Choosing a section, list or tag in the drawer SHALL close it. Wider windows SHALL keep
the desktop layout.

#### Scenario: Open a list on a phone
- **WHEN** the user taps the menu button and then a list
- **THEN** the drawer closes and the list is shown

#### Scenario: Phone header
- **GIVEN** the view is 400 pixels wide
- **THEN** the header is a single row with a menu button, the section title, a search button and a `⋯` button, and the sidebar is hidden

#### Scenario: Search button
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps the search button
- **THEN** the search box is shown

#### Scenario: Backdrop closes the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps the backdrop
- **THEN** the drawer closes and the section is unchanged

#### Scenario: Choose a section or tag in the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps "Matrix" or the tag `#work`
- **THEN** the drawer closes and the matrix or the tag filter is shown

#### Scenario: Desktop layout above 760 pixels
- **GIVEN** the view is 1000 pixels wide
- **THEN** the sidebar is shown beside the board and the header shows its desktop controls

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu with the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode, "Show
groups" / "Hide groups" ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month") and undo.

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

#### Scenario: Menu in My day
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers "Previous day", "Back to today", "Next day", the day spans, "Copy daily report", "Hide completed" or "Show completed", "Change sort (current: …)", "Batch edit", "Show groups" or "Hide groups" and, while undo is possible, "Undo: …"

#### Scenario: Menu in My week
- **WHEN** the user opens `⋯` in "My week" on a phone
- **THEN** the menu offers "Previous week", "Back to this week" and "Next week"

#### Scenario: Menu in My month
- **WHEN** the user opens `⋯` in "My month" on a phone
- **THEN** the menu offers "Previous month", "Back to this month", "Next month", "Completed only" and "Copy monthly report"

#### Scenario: Batch mode from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Groups from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Show groups" in `⋯`
- **THEN** group headers are shown, and the menu then offers "Hide groups"

### Requirement: Touch gestures

On touch devices, swiping the sidebar drawer to the left SHALL close it and swiping the detail drawer
to the right SHALL close it (horizontal movement over 65 pixels and clearly larger than vertical);
long-pressing a task SHALL open its menu; dragging tasks SHALL be disabled.

#### Scenario: Vertical scroll is not a swipe
- **WHEN** the user scrolls the detail drawer vertically
- **THEN** the drawer stays open

#### Scenario: Swipe the sidebar drawer left
- **GIVEN** the sidebar drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the left with little vertical movement
- **THEN** the drawer closes

#### Scenario: Swipe the detail drawer right
- **GIVEN** the detail drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the right with little vertical movement
- **THEN** the drawer closes

#### Scenario: Short swipe
- **WHEN** the user swipes the detail drawer 40 pixels to the right
- **THEN** the drawer stays open

#### Scenario: Long-press a task
- **WHEN** the user long-presses a task on a touch device
- **THEN** the task's menu opens

#### Scenario: No dragging on touch
- **GIVEN** a touch device
- **WHEN** the user presses and moves a task row
- **THEN** the task is not dragged to another list, day or quadrant

### Requirement: Detail drawer on phones

On phones the detail drawer SHALL be shown full screen with a "Back" button and its footer buttons
kept visible above the mobile toolbar.

#### Scenario: Back button
- **WHEN** the user taps "‹ Back" in the drawer
- **THEN** pending edits are saved and the drawer closes

#### Scenario: Full screen drawer
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps a task
- **THEN** the detail drawer covers the whole view, with a "‹ Back" button at the top and its footer buttons visible above the mobile toolbar
