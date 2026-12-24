## ADDED Requirements

### Requirement: Layout and columns in the frontmatter

While "Store list appearance in frontmatter" is on, the plugin SHALL read a list's layout and
columns from the properties `layout` (`list` or `board`) and `columns` (`status` or `quadrant`) of
its file's frontmatter, and SHALL write them there as soon as the user switches the layout or the
columns of that list, keeping the rest of the frontmatter. A missing or invalid value SHALL mean the
list layout and the columns "Status", and SHALL be left in the file. While the setting is off, the
properties SHALL be ignored and no file SHALL be changed for them.

#### Scenario: Written when switched
- **GIVEN** the setting is on and `Work.md` has the frontmatter `color: teal`
- **WHEN** the user picks "Board" while `Work` is shown
- **THEN** the frontmatter of `Work.md` is `color: teal` and `layout: board`

#### Scenario: Read from the file
- **GIVEN** the setting is on and `Work.md` has `layout: board` and `columns: quadrant`
- **THEN** `Work` is shown as a board with one column per quadrant

#### Scenario: Invalid value
- **GIVEN** the setting is on and `Work.md` has `layout: grid`
- **THEN** `Work` is shown in the list layout and the file is not changed

#### Scenario: Ignored while off
- **GIVEN** the setting is off and `Work.md` has `layout: board`
- **THEN** `Work` is shown in the layout saved in the settings
