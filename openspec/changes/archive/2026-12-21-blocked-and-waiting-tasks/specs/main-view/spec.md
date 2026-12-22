## MODIFIED Requirements

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring", "Waiting for"; Notes — "Memos"; Planning — "My day", "My week", "My month"; Insights —
"Statistics"; plus one section per list (opened from the sidebar). On opening, the view SHALL show
the section chosen in Settings → "Default view" ("My day" by default) and load the lists.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled", "Recurring" and "Waiting for", the group Notes with "Memos", the group Planning with "My day", "My week" and "My month", and the group Insights with "Statistics"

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
