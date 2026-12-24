## MODIFIED Requirements

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring", "Waiting for"; Notes — "Memos"; Planning — "My day", "My week", "My month";
Insights — "Statistics", "Goals"; plus "Activity" with the views "Changes" and "Recently deleted", opened with a button
at the bottom of the sidebar (see sidebar "Activity button" and activity-log "Views of Activity"), and one section per list (opened from the sidebar). On opening, the view
SHALL show the section chosen in Settings → "Default view" ("My day" by default) and load the lists.
"Recently deleted" and "Activity" SHALL NOT be offered as a default view.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled", "Recurring" and "Waiting for", the group Notes with "Memos", the group Planning with "My day", "My week" and "My month", and the group Insights with "Statistics" and "Goals"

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

#### Scenario: Goals as the default view
- **GIVEN** the default view is "Goals"
- **WHEN** the user opens the view
- **THEN** the goals are shown

#### Scenario: Recently deleted is not a default view
- **WHEN** the user opens the choices of Settings → "Default view"
- **THEN** neither "Recently deleted" nor "Activity" is among them

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
details", and its name and a `⋯` button with the list's menu, see task-lists "List menu"; for "My month": the month and year) and, depending on the section:
the switch between the views of "Activity", date navigation (see the boards), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
"My month"), the sort button (not in "Schedule", "Recently deleted" and "Activity"), the "Groups" toggle ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"; see list-boards "Groups toggle"), the "Empty" button ("Recently deleted", while it holds
deleted tasks; see recently-deleted "Removing deleted tasks for good"), the "Clear log" button ("Activity",
while the log holds entries; see activity-log "Clearing the log"), the "Undo" button (while undo is possible), with its icon
(`undo-2`) and label, and last the "Batch" button (not in "My month", "Schedule",
"Recently deleted" and "Activity"). In the board layout of
"My day" and "My week" (see planning-boards "Planning board layouts") the header SHALL show neither
"Batch" nor "Groups".

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch, "Report" (daily report), the sort button, "Groups", "Batch", the search box, the "Hide completed", tags and lists buttons and `+`

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows the "Undo" button, with its icon and label, between "Groups" and "Batch", with the tooltip "Undo (Ctrl+Z)"

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home`
- **WHEN** the user clicks the icon
- **THEN** "List details" opens for `Home`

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
- **THEN** the header has ‹, "This week", ›, the layout switch reading "Board", the sort button, "Groups" and "Batch"
- **WHEN** the user clicks "Board"
- **THEN** the layout switch reads "List" and "Batch" and "Groups" are no longer shown

#### Scenario: Groups choice is kept
- **GIVEN** "Groups" is on in the list layout of "My week"
- **WHEN** the user switches to the board layout and back
- **THEN** "Groups" is still on

#### Scenario: Header of Recently deleted
- **GIVEN** a task was deleted and is kept
- **WHEN** "Recently deleted" is shown
- **THEN** the header shows the title "Activity", the view switch with "Recently deleted" marked, "Empty" and the search box, and no sort button, "Batch", "Groups", "Hide completed", tags or lists button or `+`

#### Scenario: Header of Activity
- **GIVEN** the activity log holds entries
- **WHEN** "Activity" is shown
- **THEN** the header shows the title "Activity", the view switch with "Changes" marked, "Clear log" and the search box, and no sort button, "Batch", "Groups", "Hide completed", tags or lists button or `+`

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`);
"Show deadline-only tasks" (`calendar-clock`, only in "Unscheduled"; see unscheduled-board); and the
lists button (`folder`, like the icon before a row's list name; only in "My day", "My week" and "My month", whose rows name their
list; see task-rows "Tag and list visibility"). Each button's icon is blue while what it controls is
shown (completed tasks, tags, deadline-only tasks or list names) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide deadline-only tasks" / "Show deadline-only tasks", "Hide lists" /
"Show lists". "Memos", "Recently deleted" and "Activity" SHALL only show their own search box, "Goals" its search box, "Undo" while undo is
possible and "New goal" (see goals "Goals section"), and "Statistics" none of these controls.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title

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

#### Scenario: Recently deleted header
- **WHEN** "Recently deleted" is shown
- **THEN** the header shows its own search box, but no "Hide completed", tags or lists button and no `+` button

#### Scenario: Activity header
- **WHEN** "Activity" is shown
- **THEN** the header shows its own search box, but no "Hide completed", tags or lists button and no `+` button
