## MODIFIED Requirements

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
appearance", and its name; for "My month": the month and year) and, depending on the section:
date navigation (see the boards) whose ‹ and › buttons are named by the period they go to ("Previous
day", "Next week"), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
"My week", "My month"), the sort button (not in "Schedule"), the "Groups" toggle ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"; see list-boards "Groups toggle"), the "Undo" button (while undo is possible), with its icon
(`undo-2`) and label, and last the "Batch" button (not in "My month" and "Schedule"). In every section
the header SHALL also show the "What now?" button (see what-now "Opening What now"): right before `+`
in the sections with tasks, right before "New goal" in "Goals", and last in the other sections. In the board layout of
"My day" and "My week" (see planning-boards "Planning board layouts") the header SHALL show neither
"Batch" nor "Groups".

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch, "Report" (daily report), the sort button, "Groups", "Batch", the search box, the "Hide completed", tags and lists buttons and `+`

#### Scenario: Names of the date buttons
- **WHEN** "My day", "My week", "My month" or "Schedule" is shown
- **THEN** the tooltips of ‹ and › are "Previous day" and "Next day", "Previous week" and "Next week", "Previous month" and "Next month", or "Previous day" and "Next day", respectively

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows the "Undo" button, with its icon and label, between "Groups" and "Batch", with the tooltip "Undo (Ctrl+Z)"

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home`
- **WHEN** the user clicks the icon
- **THEN** "List appearance" opens for `Home`

#### Scenario: Header of My month
- **GIVEN** the interface is English
- **WHEN** "My month" is shown for December 2026
- **THEN** the header title is "Dec 2026", followed by the date navigation, the report buttons, the sort button, "Groups", the search box, "Completed only", the tags and lists buttons and `+`, but no "Batch" button

#### Scenario: Header of All
- **WHEN** "All" is shown
- **THEN** the header shows the layout switch, the sort button, "Groups" and "Batch", and no date navigation or report buttons

#### Scenario: Header of Schedule
- **WHEN** "Schedule" is shown
- **THEN** the header shows neither the sort button nor "Batch"

#### Scenario: No Undo button without undo
- **GIVEN** nothing can be undone
- **THEN** the header shows no "Undo" button

#### Scenario: Header of My day in the board layout
- **WHEN** "My day" is shown in the board layout
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch reading "List", "Report", the sort button, the search box, the "Hide completed", tags and lists buttons and `+`, but no "Batch" and no "Groups"

#### Scenario: Header of My week
- **WHEN** "My week" is shown in the list layout
- **THEN** the header has ‹, "This week", ›, the layout switch reading "Board", "Report", the sort button, "Groups" and "Batch"
- **WHEN** the user clicks "Board"
- **THEN** the layout switch reads "List" and "Batch" and "Groups" are no longer shown

#### Scenario: Groups choice is kept
- **GIVEN** "Groups" is on in the list layout of "My week"
- **WHEN** the user switches to the board layout and back
- **THEN** "Groups" is still on

#### Scenario: What now button
- **WHEN** "My day" or "Matrix" is shown
- **THEN** the header shows the "What now?" button right before `+`, and "Statistics" shows it as its last button

### Requirement: Context defaults for new tasks

The `+` button of the header and `N` SHALL open "New task" with: today's date in "My day" and
"Schedule", also while they show another day, the selected day in "My month", today or the chosen day in "Matrix" when that date filter
is active, the shown list in a list section, the matrix's list filter, the list of an active list
filter, otherwise the list used for the previous new task; and the active tag filled in.

#### Scenario: New task in a list
- **GIVEN** the list `Home` is shown and `#errand` is the active tag
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the list `Home` and the tag `#errand` preset

#### Scenario: My day and Schedule
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks `+` in the header of "My day" or "Schedule"
- **THEN** "New task" opens with the date 2026-12-18

#### Scenario: Another day shown
- **GIVEN** today is 2026-12-18 and "My day" or "Schedule" shows 2026-12-21
- **WHEN** the user clicks `+` in the header or presses `N`
- **THEN** "New task" opens with the date 2026-12-18

#### Scenario: Selected day in My month
- **GIVEN** 2026-12-22 is selected in "My month"
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the date 2026-12-22

#### Scenario: Matrix date and list filters
- **GIVEN** the matrix is filtered to the list `Work` and the day 2026-12-20
- **WHEN** the user clicks `+` in the header
- **THEN** "New task" opens with the list `Work` and the date 2026-12-20

#### Scenario: Previous list otherwise
- **GIVEN** the user's previous new task went to the list `Errands`
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** "New task" opens with the list `Errands` and no date

### Requirement: Menu buttons for context menus

Everything in the view that opens a menu on right-click (or long-press) SHALL also show a `⋯` button
that opens the same menu, so the menu can be found without guessing and reached without a right
mouse button. The button MAY be shown only on hover or focus where the item is one of many (sidebar
entries, task rows, timed tasks, memos). A header MAY go without one when every entry of its menu is also a visible
button next to it, as on the column headers of "Recurring", whose menu holds only "New task" (`+`).
The headers of day cards, of the days of "My month" and of matrix quadrants SHALL show a `⋯` button,
since their menu also holds "Paste" (see task-clipboard "Clipboard controls"); the narrow day headings of the
timeline show theirs on hover or focus. On phones, where long-press is the gesture, row buttons MAY be hidden.

#### Scenario: Items with a menu button
- **THEN** sidebar lists and tags, task rows (those of goal cards included), the rows of subtasks and links in the drawer, the rows of "Recently deleted", memos, the chips, bars and events of the timeline and of "Schedule", list sections of "All" and "Unscheduled", Kanban column headers, day cards, the days of "My month" and matrix quadrants each have a `⋯` button that opens their menu

#### Scenario: Section header whose menu repeats its buttons
- **GIVEN** the "Daily" column of "Recurring"
- **THEN** its header shows a `+` button and no `⋯` button, and right-clicking it offers "New task"

#### Scenario: Menu button of a day card
- **GIVEN** a day card in "My week" with manually ordered tasks
- **THEN** its header shows the `+`, "Reset manual order" and `⋯` buttons
- **WHEN** the user clicks `⋯`, or right-clicks the header
- **THEN** the menu offers "New task", "Reset manual order" and "Paste"

#### Scenario: Menu button of a quadrant
- **WHEN** the user clicks the `⋯` button of quadrant Ⅱ
- **THEN** the menu offers "New task" and "Paste"
