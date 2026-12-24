## MODIFIED Requirements

### Requirement: Task lines

A task line SHALL be a line starting (after optional indentation) with `-` followed by whitespace,
`[` or the end of the line, optionally followed by a status box: `[`, exactly one character and `]`.
Markdown horizontal rules such as `---`, `- - -`, `***` and `___` SHALL NOT be read as tasks. Lines
inside a fenced code block (from a line starting with ```` ``` ```` or `~~~` to the matching closing
line) SHALL NOT be read as tasks, in the task section or before the first task. The
status SHALL be the status that has the box (see task-statuses "Status definitions"); a line without
a box SHALL have the status `open`, and a box that no status defines SHALL be kept as it is (see
task-statuses "Unknown boxes").

#### Scenario: Status boxes
- **WHEN** the task section contains `- [ ] a`, `- [x] b`, `- [X] c`, `- [-] d` and `- e`
- **THEN** `a` and `e` are open, `b` and `c` are completed and `d` is failed

#### Scenario: Boxes of other statuses
- **WHEN** the task section contains `- [/] a`, `- [&] b` and `- [!] c`
- **THEN** `a` is in progress, `b` is waiting and `c` is a task titled `c` with an unknown box
- **AND** saving the list writes the three lines unchanged

#### Scenario: Wikilink at the start of the title
- **WHEN** the task section contains `- [[Plan]] review`
- **THEN** it is read as the open task `[[Plan]] review`

#### Scenario: Horizontal rule
- **WHEN** the task section contains a line `---` or `- - -`
- **THEN** it is not read as a task

#### Scenario: Other bullets
- **WHEN** a line starts with `-foo` or `* [ ] star`
- **THEN** it is not read as a task

#### Scenario: Box without a space
- **WHEN** the task section contains `-[ ] a`
- **THEN** it is read as the open task `a`

#### Scenario: Bare dash
- **WHEN** the task section contains a line `-`
- **THEN** it is read as an open task with an empty title

#### Scenario: Other horizontal rules
- **WHEN** the task section contains a line `***` or `___`
- **THEN** it is not read as a task

#### Scenario: Indented task line
- **WHEN** the task section contains `- [ ] p` followed by `  - [x] b`
- **THEN** `b` is a completed task

#### Scenario: Task line in a code block
- **WHEN** the task section contains `- [ ] a`, an empty line, ```` ``` ````, `- [ ] example` and ```` ``` ````
- **THEN** `a` is the only task
- **AND** the code block is kept unchanged when the plugin saves the list

#### Scenario: Code block before the first task
- **WHEN** a list file contains `# T`, ```` ``` ````, `- [ ] example`, ```` ``` ```` and `- [ ] a`
- **THEN** the code block is the preamble and `a` is the only task
