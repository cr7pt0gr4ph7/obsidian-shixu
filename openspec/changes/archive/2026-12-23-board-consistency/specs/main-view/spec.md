## ADDED Requirements

### Requirement: Width of the boards

The boards with one column SHALL be centered and at most 820 pixels wide: "All" and the lists in list layout, "Schedule", "Unscheduled",
"Waiting for", "My day" and "My week" in list layout, "Goals", "Recently deleted" and "Activity". "Statistics" MAY be up
to 1040 pixels wide. Boards with columns side by side ("Matrix", "Recurring", "My month", the board layouts) and "Memos" SHALL use the
full width.

#### Scenario: Switching between boards in a wide view
- **GIVEN** the view is 1400 pixels wide
- **WHEN** the user switches from "All" to "Schedule", "My day", "Goals" and "Activity"
- **THEN** each board is 820 pixels wide with its left edge at the same place

## MODIFIED Requirements

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
up to five icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`);
"Show deadline-only tasks" (`calendar-clock`, only in "Unscheduled"; see unscheduled-board); and the
lists button (`folder`, like the icon before a row's list name; only in "My day", "My week", "My month", "Matrix", "Recurring" and
"Waiting for", whose rows name their list; see task-rows "Tag and list visibility"); and the events button (`calendar`, only in "My day",
"My week", "My month" and "Schedule" and only while a calendar feed exists; see calendar-events
"Events button"). Each button's icon is blue while what it controls is
shown (completed tasks, tags, deadline-only tasks, list names or calendar events) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide deadline-only tasks" / "Show deadline-only tasks", "Hide lists" /
"Show lists", "Hide events" / "Show events". "Memos" SHALL only show its own search box, "Goals" its search box, "Undo" while undo is
possible and "New goal" (see goals "Goals section"), and "Statistics" none of these controls. The "What now?" button
(see "Header") is shown in every section, also in "Memos", "Goals" and "Statistics". What opens below
the search box SHALL lie over the board.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title and the "What now?" button

#### Scenario: Plus opens New task
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** the "New task" dialog opens

#### Scenario: Completed only in My month
- **WHEN** "My month" is shown
- **THEN** the header shows "Completed only" instead of "Hide completed"

#### Scenario: Hide completed button
- **GIVEN** completed tasks are shown
- **THEN** the "Hide completed" button shows a blue checked box with the tooltip "Hide completed"
- **WHEN** the user clicks it
- **THEN** completed tasks are hidden and it shows a gray empty box with the tooltip "Show completed"

#### Scenario: No lists button where rows name no list
- **WHEN** "All" is shown
- **THEN** the header shows the "Hide completed" and tags buttons, but no lists button

#### Scenario: Memos header
- **WHEN** "Memos" is shown
- **THEN** the header shows the memos' own search box, but no "Hide completed", tags or lists button and no `+` button for tasks

#### Scenario: Events button with a feed
- **GIVEN** one calendar feed exists
- **WHEN** "My week" is shown
- **THEN** the header shows the events button after the lists button, blue with the tooltip "Hide events"

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring",
"Waiting for"; on by default) and planning boards ("My day", "My week"; on by default). While a search query is
entered, the list boards, "Unscheduled" and "Matrix" SHALL show completed and failed tasks
regardless; a tag filter or quick filter SHALL NOT have this effect.

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

#### Scenario: Failed tasks are hidden too
- **GIVEN** "Hide completed" is on in "All"
- **THEN** neither completed tasks nor failed tasks such as `- [-] Call back` are shown

#### Scenario: On by default
- **GIVEN** a new installation
- **THEN** "Hide completed" is on in the task boards and in "My day" and "My week"

#### Scenario: Shared within a group
- **WHEN** the user turns "Hide completed" off in "My day"
- **THEN** "My week" shows completed tasks too, and "All" still hides them

#### Scenario: Search in Matrix and Unscheduled
- **GIVEN** "Hide completed" is on
- **WHEN** the user searches for `invoice` in "Matrix" or "Unscheduled"
- **THEN** completed and failed tasks mentioning "invoice" are shown

#### Scenario: Quick filter does not show completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user picks the quick filter "Important"
- **THEN** only open important tasks are shown

### Requirement: List filter

On "My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for" the row of an open
top-level task, and in "Waiting for" also that of an open subtask with a row of its own, SHALL show the name of its
list after its tags. Clicking the list name SHALL filter all task boards to the tasks of that list,
like clicking a tag chip filters them by the tag; clicking it again while it is the only filter SHALL
clear the filter. A new task SHALL get the filtered list as its list where no other list applies.
Renaming a list in the view SHALL rename the filter with it, deleting the list SHALL remove the
filter, and a filter on a list that no longer exists SHALL NOT hide any task. The matrix's list
selector SHALL behave the same.

#### Scenario: List name after the tags
- **GIVEN** "My day" is shown and the task `- [ ] a #x 📅 2026-12-05` is in the list `Home`
- **THEN** its row shows `#x` followed by `Home`
- **WHEN** "All" is shown
- **THEN** its row shows `#x` but not the list name

#### Scenario: List name in Matrix, Recurring and Waiting for
- **GIVEN** the list `Home` with the task `- [ ] a #x 🔁 every day [waiting::Bob]` and the task `p` with the subtask `- [ ] s [waiting::Bob]`, and the list `Work` with `- [ ] b 🔁 every day [waiting::Bob]`
- **WHEN** "Matrix", "Recurring" or "Waiting for" is shown
- **THEN** the row of `a` shows `#x` followed by `Home`, and in "Waiting for" the row of `s` shows `Home` too
- **WHEN** the user clicks `Home` on the row of `a`
- **THEN** `b` is no longer shown

#### Scenario: Filter by list
- **GIVEN** "My day" shows tasks of the lists `Home` and `Work`
- **WHEN** the user clicks `Work` on a task row
- **THEN** all boards show only tasks of `Work`

#### Scenario: Click the list again
- **GIVEN** the list filter `Work` is the only filter
- **WHEN** the user clicks `Work` on a task row again
- **THEN** the list filter is cleared

#### Scenario: Filtered list renamed
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the user renames `Work` to `Job`
- **THEN** the pill reads `Job ×` and the tasks of `Job` are shown

#### Scenario: Filtered list deleted
- **GIVEN** the matrix's list selector is on `Work` and the list filter `Work` is active
- **WHEN** the user deletes the list `Work`
- **THEN** no filter is active and the matrix shows the tasks of the other lists

#### Scenario: Filtered list gone from the vault
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the file of `Work` is renamed outside the view
- **THEN** "My day" shows the tasks of all lists

#### Scenario: New task in the filtered list
- **GIVEN** "My week" is shown, filtered to the list `Work`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the list `Work`
