## MODIFIED Requirements

### Requirement: Tag filter

Clicking a tag in the sidebar, a tag chip on a task or a tag pill SHALL filter the task boards to
tasks that have that tag or have a subtask with it; clicking the same tag again SHALL clear the
filter. Selecting a tag while "Memos" is shown SHALL switch to "All". Selecting a tag while
"Statistics" is shown SHALL keep "Statistics" shown and filter its figures (see
statistics-and-reports "Statistics filters"). On boards without their own filter bar a removable
`#tag ×` pill SHALL show the active tag, and the "Tags" group in the sidebar SHALL show a clear
button.

#### Scenario: Filter by tag across lists
- **WHEN** the user clicks `#project` in the sidebar
- **THEN** all boards show only tasks tagged `#project` (directly or through a subtask)

#### Scenario: Tag chip on a task
- **WHEN** the user clicks the chip `#project` on a task
- **THEN** the boards show only tasks tagged `#project`

#### Scenario: Click the same tag again
- **GIVEN** the tag filter `#project` is active
- **WHEN** the user clicks `#project` in the sidebar again
- **THEN** the tag filter is cleared

#### Scenario: Tag from Memos switches to All
- **GIVEN** "Memos" is shown
- **WHEN** the user clicks the tag `#project` in the sidebar
- **THEN** "All" is shown, filtered to `#project`

#### Scenario: Tag from Statistics stays in Statistics
- **GIVEN** "Statistics" is shown
- **WHEN** the user clicks the tag `#project` in the sidebar
- **THEN** "Statistics" is still shown, with the pill `#project ×`

#### Scenario: Tag pill and clear button
- **GIVEN** "My day" is shown
- **WHEN** the user picks the tag `#project`
- **THEN** a pill `#project ×` is shown and the "Tags" group in the sidebar shows a clear button
- **WHEN** the user clicks the pill or the clear button
- **THEN** the tag filter is cleared
