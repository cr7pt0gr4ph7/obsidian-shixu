## MODIFIED Requirements

### Requirement: List figures

The list figures SHALL be five top-level frontmatter properties of a list file, with these fixed
names in every interface language:

| Property | Value | Meaning |
| --- | --- | --- |
| `tasks-open` | whole number | open top-level tasks of the list |
| `tasks-done` | whole number | completed top-level tasks of the list |
| `tasks-progress` | whole number from 0 to 100 | `tasks-done` / (`tasks-open` + `tasks-done`) in percent, rounded; 0 if both are 0 |
| `tasks-next-due` | date `YYYY-MM-DD`, or empty | the earliest date of an open top-level task that is not shelved, where a task with neither a date nor a start date counts by its deadline; empty if there is none |
| `tasks-last-done` | date `YYYY-MM-DD`, or empty | the latest completion date of a completed top-level task; empty if there is none |

Subtasks and failed tasks SHALL NOT be counted. A date in the past SHALL be kept as
`tasks-next-due` (the figures do not depend on today's date). The plugin SHALL NOT read the
figures: the tasks of the file are the only source of the list's state.

#### Scenario: Figures of a list
- **GIVEN** the list file `Work.md` has the task lines
  ```
  - [ ] a 📅 2026-12-22
      - [ ] a1 📅 2026-12-20
  - [ ] b 📅 2026-12-24
  - [ ] c
  - [x] d ✅ 2026-12-18
  - [x] e ✅ 2026-12-10
  - [-] f
  ```
- **THEN** its figures are `tasks-open: 3`, `tasks-done: 2`, `tasks-progress: 40`,
  `tasks-next-due: 2026-12-22` and `tasks-last-done: 2026-12-18`

#### Scenario: Empty list
- **GIVEN** a list without tasks
- **THEN** its figures are `tasks-open: 0`, `tasks-done: 0`, `tasks-progress: 0`, `tasks-next-due:`
  and `tasks-last-done:`

#### Scenario: Overdue date is kept
- **GIVEN** today is 2026-12-19, "Auto-postpone overdue tasks" is off and the only open task of a
  list is `- [ ] a 📅 2026-12-03`
- **THEN** the list's `tasks-next-due` is `2026-12-03`

#### Scenario: Task with only a deadline
- **GIVEN** a list has the open tasks `- [ ] a 📅 2026-12-24`, `- [ ] b 🗓️ 2026-12-21` and `- [ ] c 📅 2026-12-28 🗓️ 2026-12-20`
- **THEN** its `tasks-next-due` is `2026-12-21`

#### Scenario: Shelved task has no part in the next due date
- **GIVEN** a list has the open tasks `- [ ] a 📅 2026-12-20 📑` and `- [ ] b 📅 2026-12-24`
- **THEN** its figures are `tasks-open: 2` and `tasks-next-due: 2026-12-24`

#### Scenario: Hand-edited figure is not read
- **GIVEN** a list file has `tasks-open: 99` and 2 open tasks
- **THEN** the view and the Statistics page show 2 open tasks for the list
