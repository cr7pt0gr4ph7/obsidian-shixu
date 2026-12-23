## MODIFIED Requirements

### Requirement: Storing the list appearance

"Markdown fields" SHALL have the toggle "Store list appearance in frontmatter", off by default, right
before "Write list figures to frontmatter".
While it is on, the plugin SHALL read list colors and icons from the list files' frontmatter and
write the ones applied in "List appearance" there (see task-lists "List appearance in the
frontmatter" and "Writing the list appearance"). While it is off, "Apply" SHALL save the color and
icon in the settings only, list files SHALL NOT be changed for them, and the icon and color
properties in list files SHALL be ignored. Switching the toggle SHALL NOT rewrite files or move
values between the files and the settings.

#### Scenario: Off by default
- **GIVEN** a new installation
- **WHEN** the user applies teal and the star icon to the list `Home`
- **THEN** `Home` is shown teal with the star icon, the choice is saved in the settings and
  `Home.md` is unchanged

#### Scenario: Frontmatter ignored while off
- **GIVEN** the toggle is off, the settings save green for `Work` and `Work.md` has `color: teal`
- **THEN** `Work` is green

#### Scenario: Turn it on
- **GIVEN** `Work.md` has `color: teal` and the settings save green for `Work`
- **WHEN** the user turns on "Store list appearance in frontmatter"
- **THEN** `Work` is teal and no file is changed

## ADDED Requirements

### Requirement: List figures setting

"Markdown fields" SHALL have the toggle "Write list figures to frontmatter", off by default, right
after "Store list appearance in frontmatter", with the description "Keeps the number of open and
completed tasks, the progress, the next due date and the last completion date as `tasks-…`
properties in each list file, for Bases and Dataview. They are updated when you change a list in
Quiet Tasks, not when you edit its file by hand; values you change by hand are overwritten." Right under it, and before "Set creation date on new tasks", the row
"List figures in all lists" SHALL have the buttons "Update all lists" and "Create list dashboard",
both disabled while the toggle is off, and "Remove from all lists" (see list-figures "Figures in all
lists" and "List dashboard"). The toggle SHALL be independent of "Store list appearance in
frontmatter". Switching it SHALL NOT change a file unless the user confirms the question it asks.
"Reset to defaults" on the field names page SHALL NOT change the toggle.

#### Scenario: Off by default
- **GIVEN** a new installation
- **WHEN** the user adds a task to the list `Home`
- **THEN** `Home.md` has no property whose name starts with `tasks-`

#### Scenario: Buttons while off
- **GIVEN** the toggle is off
- **THEN** "Update all lists" and "Create list dashboard" are disabled and "Remove from all lists" is enabled

#### Scenario: Independent of the appearance toggle
- **GIVEN** "Store list appearance in frontmatter" is off and "Write list figures to frontmatter" is on
- **WHEN** the user completes a task of `Home`
- **THEN** `Home.md` gets its figures and no `icon` or `color` property

#### Scenario: Turning on asks before writing
- **WHEN** the user turns the toggle on
- **THEN** a dialog asks "Write figures to all N lists now?" and no file is changed before the user answers
