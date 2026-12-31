## MODIFIED Requirements

### Requirement: Sidebar search

The search buttons of "My lists" and "Tags" SHALL open a filter box below the group heading (expanding
a collapsed group); typing SHALL filter the entries by name, case-insensitively, without losing focus.
The search of "My lists" SHALL also show the lists that the same text finds as a search of the tasks (see main-view
"Matching lists").

#### Scenario: Filter lists
- **WHEN** the user opens the list search and types `pro`
- **THEN** only lists whose name contains "pro" are shown

#### Scenario: Filter lists with a search query
- **GIVEN** the lists `Work`, `Home` and `Garden`
- **WHEN** the user opens the list search and types `work OR home`
- **THEN** only `Work` and `Home` are shown

#### Scenario: Search in a collapsed group
- **GIVEN** "Tags" is collapsed
- **WHEN** the user clicks the search button of "Tags"
- **THEN** "Tags" is expanded and a filter box is shown below its heading

#### Scenario: Case-insensitive filter keeps focus
- **WHEN** the user types `WOR` in the tag search
- **THEN** only tags whose name contains "wor" are shown and the filter box keeps focus
