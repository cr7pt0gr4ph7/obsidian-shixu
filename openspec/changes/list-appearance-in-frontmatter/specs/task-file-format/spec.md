## MODIFIED Requirements

### Requirement: List file layout

Each list SHALL be stored as one Markdown file. When the plugin writes a list file it SHALL write,
in this order: the file's YAML frontmatter (if any), a level-1 heading with the list's name (the
last path segment of the list name), an empty line, the preamble followed by an empty line (if
any), and then all tasks of the list. The frontmatter SHALL be written unchanged, except for the
list's icon and color properties when the user applies a list appearance (see task-lists "List
color and icon").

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
