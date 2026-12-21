## MODIFIED Requirements

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring"; Notes — "Memos"; Planning — "My day", "My week", "My month", "Countdowns"; Insights —
"Statistics"; plus one section per list (opened from the sidebar). On opening, the view SHALL show
the section chosen in Settings → "Default view" ("My day" by default) and load the lists.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled" and "Recurring", the group Notes with "Memos", the group Planning with "My day", "My week", "My month" and "Countdowns", and the group Insights with "Statistics"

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

#### Scenario: Countdowns section
- **WHEN** the user clicks "Countdowns" in the sidebar
- **THEN** the view shows the countdown cards (see countdowns "Countdowns section")

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
three icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`);
and the lists button (`list`, only in "My day", "My week" and "My month", whose rows name their
list; see task-rows "Tag and list visibility"). Each button's icon is blue while what it controls is
shown (completed tasks, tags or list names) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide lists" / "Show lists". "Memos" SHALL only show its own
search box, "Countdowns" only its own search box and a `+` button that opens "New countdown", and
"Statistics" none of these controls. "Countdowns" SHALL show none of the other header controls (date
navigation, sort button, "Groups", "Undo" and "Batch").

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

#### Scenario: Countdowns header
- **WHEN** "Countdowns" is shown
- **THEN** the header shows its title, a search box for countdowns and a `+` button that opens "New countdown", but no sort button, "Groups", "Batch", "Hide completed", tags or lists button
