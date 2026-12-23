## MODIFIED Requirements

### Requirement: List file layout

Each list SHALL be stored as one Markdown file. When the plugin writes a list file it SHALL write,
in this order: the file's YAML frontmatter (if any), a level-1 heading with the list's name (the
last path segment of the list name), an empty line, the preamble followed by an empty line (if
any), and then the task section: all tasks of the list, with the text outside tasks in its place
between them (see "Text outside tasks is kept"). The frontmatter SHALL be written unchanged, except
for the list's icon and color properties when the user applies a list appearance (see task-lists
"List color and icon"), the list figures while "Write list figures to frontmatter" is on (see
list-figures "Writing the list figures") and its default date and default tags properties when the
user applies list defaults (see task-lists "Writing the list defaults").

#### Scenario: Writing a list with frontmatter and preamble
- **GIVEN** a list file `Work.md` containing
  ```
  ---
  icon: briefcase
  ---
  # Work

  Notes about this list

  - [ ] Prepare review
  ```
- **WHEN** the plugin saves the list after a change
- **THEN** the frontmatter block and the line `Notes about this list` are kept unchanged
- **AND** the file starts its body with `# Work`, followed by the preamble and the task lines

#### Scenario: List in a subfolder
- **WHEN** the plugin writes the list named `Work/Projects`
- **THEN** the heading line is `# Projects`

#### Scenario: Writing a list without frontmatter or preamble
- **GIVEN** the list `Home` has no frontmatter, no preamble and the task `a`
- **WHEN** the plugin saves the list
- **THEN** the file reads `# Home`, an empty line and `- [ ] a`

#### Scenario: Wrong heading is replaced
- **GIVEN** the file `Home.md` starts with the heading `# Old name`
- **WHEN** the plugin saves the list
- **THEN** the heading line is `# Home`

#### Scenario: Text between tasks written in place
- **GIVEN** the list `Home` has the tasks `a` and `b` and, between them, an empty line and the line `Later:`
- **WHEN** the plugin saves the list
- **THEN** the file reads `# Home`, an empty line, `- [ ] a`, an empty line, `Later:` and `- [ ] b`

#### Scenario: Frontmatter with list figures
- **GIVEN** "Write list figures to frontmatter" is on and the frontmatter of `Work.md` is `---` / `icon: briefcase` / `tasks-open: 1` / `---`
- **WHEN** the plugin saves the list after a change
- **THEN** the line `icon: briefcase` is unchanged, `tasks-open:` has the current value in its place and the four missing figures follow it

#### Scenario: Default properties are kept on save
- **GIVEN** the list file `Errands.md` has `default-date: today` and a block-style `default-tags` list in its frontmatter
- **WHEN** the user adds a task to `Errands`
- **THEN** the frontmatter is written back unchanged
