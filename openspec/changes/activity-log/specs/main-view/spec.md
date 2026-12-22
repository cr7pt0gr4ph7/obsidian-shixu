## MODIFIED Requirements

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring", "Recently deleted"; Notes — "Memos"; Planning — "My day", "My week",
"My month"; Insights — "Statistics", "Activity"; plus one section per list (opened from the sidebar). On
opening, the view SHALL show the section chosen in Settings → "Default view" ("My day" by default)
and load the lists. "Recently deleted" and "Activity" SHALL NOT be offered as a default view.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled", "Recurring" and "Recently deleted", the group Notes with "Memos", the group Planning with "My day", "My week" and "My month", and the group Insights with "Statistics" and "Activity"

#### Scenario: Default view by default
- **GIVEN** the setting "Default view" was never changed
- **WHEN** the user opens the view
- **THEN** "My day" is shown

#### Scenario: Section per list
- **GIVEN** a list `Home`
- **WHEN** the user clicks `Home` in the sidebar
- **THEN** the view shows the section of the list `Home`

#### Scenario: Lists are loaded on opening
- **GIVEN** list files exist in the task folder
- **WHEN** the user opens the view
- **THEN** their lists and tasks are shown

#### Scenario: Recently deleted is not a default view
- **WHEN** the user opens the choices of Settings → "Default view"
- **THEN** neither "Recently deleted" nor "Activity" is among them

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
appearance", and its name; for "My month": the month and year) and, depending on the section:
date navigation (see the boards), the list/board layout switch ("All"), report buttons ("My day",
"My month"), the sort button (not in "Schedule", "Recently deleted" and "Activity"), the "Batch" button (not in
"My month", "Schedule", "Recently deleted" and "Activity"), the "Groups" toggle ("All", single lists,
"Unscheduled", "Recurring", "My day", "My week" and "My month"; see list-boards "Groups toggle"),
the "Empty" button ("Recently deleted", while it holds deleted tasks; see recently-deleted "Removing
deleted tasks for good"), the "Clear log" button ("Activity", while the log holds entries; see
activity-log "Clearing the log") and the "Undo" button (while undo is possible).

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, "Report" (daily report), the sort button, "Batch", "Groups", the search box, "Hide completed" and `+`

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

#### Scenario: Header of Recently deleted
- **GIVEN** a task was deleted and is kept
- **WHEN** "Recently deleted" is shown
- **THEN** the header shows the title "Recently deleted", "Empty" and the search box, and no sort button, "Batch", "Groups", "Hide completed" or `+`

#### Scenario: Header of Activity
- **GIVEN** the activity log holds entries
- **WHEN** "Activity" is shown
- **THEN** the header shows the title "Activity", "Clear log" and the search box, and no sort button, "Batch", "Groups", "Hide completed" or `+`

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Hide completed" toggle (or "Completed
only" in "My month") and the `+` button that opens the "New task" dialog. "Memos" SHALL only show
its own search box, "Recently deleted" and "Activity" only the search box, and "Statistics" none of these controls.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title

#### Scenario: Plus opens New task
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** the "New task" dialog opens

#### Scenario: Completed only in My month
- **WHEN** "My month" is shown
- **THEN** the header shows "Completed only" instead of "Hide completed"

#### Scenario: Memos header
- **WHEN** "Memos" is shown
- **THEN** the header shows the memos' own search box, but no "Hide completed" toggle and no `+` button for tasks

#### Scenario: Recently deleted header
- **WHEN** "Recently deleted" is shown
- **THEN** the header shows the search box, but no "Hide completed" toggle and no `+` button

#### Scenario: Activity header
- **WHEN** "Activity" is shown
- **THEN** the header shows the search box, but no "Hide completed" toggle and no `+` button
