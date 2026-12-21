## MODIFIED Requirements

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring"; Notes — "Memos"; Planning — "My day", "My week", "My month", "Goals";
Insights — "Statistics"; plus one section per list (opened from the sidebar). On opening, the view
SHALL show the section chosen in Settings → "Default view" ("My day" by default) and load the lists.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled" and "Recurring", the group Notes with "Memos", the group Planning with "My day", "My week", "My month" and "Goals", and the group Insights with "Statistics"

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
