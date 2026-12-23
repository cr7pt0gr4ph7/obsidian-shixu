## MODIFIED Requirements

### Requirement: Goal notes

Every Markdown file in the goal folder (setting "Goal folder", default `Projects/Goals`, or `Quiet Tasks/目标`
with a Chinese interface) and its subfolders SHALL be a goal, named like the file without its
extension. A goal note needs no frontmatter. The plugin SHALL NOT change a goal note unless the user
changes the goal in the plugin.

#### Scenario: Goal note
- **GIVEN** the goal folder contains `Ship v2.md`
- **THEN** `Ship v2` is a goal

#### Scenario: Nested goal note
- **GIVEN** the goal folder contains `2027/Read 12 books.md`
- **THEN** `Read 12 books` is a goal

#### Scenario: Note without frontmatter
- **GIVEN** the goal folder contains `Learn piano.md` with only body text
- **THEN** `Learn piano` is an active goal without a period

#### Scenario: Notes elsewhere are not goals
- **GIVEN** the vault contains `Projects/Ship v2.md` outside the goal folder
- **THEN** `Ship v2` is not a goal
