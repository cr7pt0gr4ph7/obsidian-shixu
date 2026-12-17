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

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu with the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode and undo.

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

### Requirement: Touch gestures

On touch devices, swiping the sidebar drawer to the left SHALL close it and swiping the detail drawer
to the right SHALL close it (horizontal movement over 65 pixels and clearly larger than vertical);
long-pressing a task SHALL open its menu; dragging tasks SHALL be disabled.

#### Scenario: Vertical scroll is not a swipe
- **WHEN** the user scrolls the detail drawer vertically
- **THEN** the drawer stays open

### Requirement: Detail drawer on phones

On phones the detail drawer SHALL be shown full screen with a "Back" button and its footer buttons
kept visible above the mobile toolbar.

#### Scenario: Back button
- **WHEN** the user taps "‹ Back" in the drawer
- **THEN** pending edits are saved and the drawer closes
