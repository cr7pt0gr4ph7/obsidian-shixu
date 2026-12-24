## ADDED Requirements

### Requirement: Layout property names

The settings SHALL have the property names "List layout property", "List grouping property" and
"Board grouping property" with the other list property names, with the defaults `layout`,
`list-group-by` and `board-group-by` in every interface language and the same rules (see "List
property names").

#### Scenario: Rename the layout property
- **GIVEN** a list file has `layout: board` and the layout property is renamed to `qx-layout`
- **THEN** the list no longer reads `layout: board` and the file is not changed

## MODIFIED Requirements

### Requirement: Storing the list appearance

"Markdown settings" SHALL have the toggle "Store list appearance in frontmatter", off by default, right
before "Write list figures to frontmatter".
While it is on, the plugin SHALL read list colors and icons from the list files' frontmatter and
write the ones applied in "List details" there (see task-lists "List appearance in the
frontmatter" and "Writing the list appearance"). It SHALL also read and write the layout and the columns of a list there (see task-lists "Layout and
columns in the frontmatter"), and its description SHALL say so. While it is off, "Apply" SHALL save the color and
icon in the settings only, list files SHALL NOT be changed for them, and the icon and color
properties in list files SHALL be ignored. Switching the toggle SHALL NOT rewrite files or move
values between the files and the settings. The toggle SHALL NOT affect a list's defaults for new
tasks, which are always read from and written to the list file (see task-lists "List defaults in
the frontmatter"); its description SHALL say so.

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

#### Scenario: Defaults are not covered
- **GIVEN** the toggle is off and `Work.md` has `default-date: today`
- **THEN** the list `Work` has the default date "Today"

#### Scenario: Description names the layout
- **THEN** the description of "Store list appearance in frontmatter" says that a list's color, icon, layout and grouping are kept in its file
