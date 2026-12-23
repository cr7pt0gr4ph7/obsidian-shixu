## MODIFIED Requirements

### Requirement: Markdown field settings

"Markdown settings" SHALL start with the entry "Field names", which opens a page of its own in place of
the other settings, the way Obsidian's "Excluded files" does; the page SHALL offer a way back. The
entry SHALL show "Default" while every name is the default, and otherwise how many names are custom.
On the page the user SHALL be able to set the names of the important, urgent, shelved,
proposed, postponed, order, blocked-by, waiting, since, estimate, spent and link fields and the word for "yes" under "Task fields" (each description lists the English and Chinese defaults),
the names of the goal field, the goal properties and the state words under "Goals" (see "Goal field and
property name settings"), and the names of the list icon, list color, list goal, list default date and
list default tags frontmatter properties under "List properties" (see "List property names" and "List
goal property name"),
with a "Reset to defaults" button that restores the defaults after confirmation.

#### Scenario: Field names link
- **WHEN** the user opens the plugin's settings tab on a new installation
- **THEN** "Markdown settings" starts with "Field names", which shows "Default", and has no inputs for field names

#### Scenario: Custom names on the link
- **GIVEN** the important field name is `prio` and the list color property is `qx-color`
- **WHEN** the user opens the plugin's settings tab
- **THEN** "Field names" shows "2 custom names"

#### Scenario: Open and leave the field names
- **WHEN** the user clicks "Field names"
- **THEN** only the page "Field names" is shown, with "Task fields", "Goals" and "List properties"
- **WHEN** the user goes back
- **THEN** the other settings are shown again

#### Scenario: Reset field names
- **WHEN** the user clicks "Reset to defaults" and confirms
- **THEN** the confirmation lists every name it restores, and the field names and goal names of the interface
  language and the list property names `icon`, `color`, `goal`, `default-date` and `default-tags` are restored

#### Scenario: Field inputs
- **WHEN** the user opens "Field names"
- **THEN** there are inputs for the important, urgent, shelved, proposed time, postponed days, order, blocked-by, waiting, since, estimate, spent and link fields and the value for yes, each describing its English and Chinese default, e.g. "Default: important (English), 重要 (Chinese)."

#### Scenario: Rename a field
- **WHEN** the user sets the important field name to `prio` and leaves the input
- **THEN** important tasks are written as `[prio::yes]` the next time their list is saved

#### Scenario: Cancel the reset
- **GIVEN** the important field name is `prio`
- **WHEN** the user clicks "Reset to defaults" and cancels the confirmation
- **THEN** the important field name stays `prio`

#### Scenario: List property inputs
- **WHEN** the user opens "Field names"
- **THEN** "List properties" has inputs for the list icon, list color, list goal, list default date and list
  default tags property names, and the description of the default date property lists the values
  `today`, `tomorrow`, `in N days`, the weekday names and a date such as `2027-01-31`

#### Scenario: Rename the spent field
- **WHEN** the user sets the spent field name to `used` and leaves the input
- **THEN** spent time is written as `[used::25m]` the next time a task's list is saved

### Requirement: Storing the list appearance

"Markdown settings" SHALL have the toggle "Store list appearance in frontmatter", off by default, right
before "Write list figures to frontmatter".
While it is on, the plugin SHALL read list colors and icons from the list files' frontmatter and
write the ones applied in "List details" there (see task-lists "List appearance in the
frontmatter" and "Writing the list appearance"). While it is off, "Apply" SHALL save the color and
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
