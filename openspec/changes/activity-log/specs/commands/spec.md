## MODIFIED Requirements

### Requirement: Section cycling

"Next section" and "Previous section" SHALL show the section after or before the shown one in the
sidebar's order ("All", "Matrix", "Schedule", "Unscheduled", "Recurring", "Waiting for", "Memos", "My day", "My
week", "My month", "Goals", "Statistics"), wrapping around at the ends, without "Recently deleted" and "Activity". From a single
list's section and from "Recently deleted" and "Activity", "Next section" SHALL show "All" and "Previous section" SHALL show "Statistics". Pending edits SHALL be
saved as when a section is chosen in the sidebar.

#### Scenario: Next section
- **GIVEN** "Matrix" is shown
- **WHEN** the user runs "Next section"
- **THEN** "Schedule" is shown

#### Scenario: Wrap around
- **GIVEN** "Statistics" is shown
- **WHEN** the user runs "Next section"
- **THEN** "All" is shown
- **WHEN** the user runs "Previous section"
- **THEN** "Statistics" is shown

#### Scenario: From a list
- **GIVEN** the section of the list `Home` is shown
- **WHEN** the user runs "Next section"
- **THEN** "All" is shown

#### Scenario: Recently deleted is not in the cycle
- **GIVEN** "Waiting for" is shown
- **WHEN** the user runs "Next section"
- **THEN** "Memos" is shown
- **WHEN** the user opens "Recently deleted" and runs "Next section"
- **THEN** "All" is shown

#### Scenario: Activity is not in the cycle
- **GIVEN** "Statistics" is shown
- **WHEN** the user runs "Next section"
- **THEN** "All" is shown
- **WHEN** the user opens "Activity" and runs "Previous section"
- **THEN** "Statistics" is shown
