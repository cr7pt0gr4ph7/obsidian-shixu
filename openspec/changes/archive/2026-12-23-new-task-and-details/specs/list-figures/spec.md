## MODIFIED Requirements

### Requirement: List figures

The list figures SHALL be five top-level frontmatter properties of a list file, with these fixed
names in every interface language:

| Property | Value | Meaning |
| --- | --- | --- |
| `tasks-open` | whole number | open top-level tasks of the list |
| `tasks-done` | whole number | completed top-level tasks of the list |
| `tasks-progress` | whole number from 0 to 100 | `tasks-done` / (`tasks-open` + `tasks-done`) in percent, rounded; 0 if both are 0 |
| `tasks-next-due` | date `YYYY-MM-DD`, or empty | the earliest date of an open top-level task that is not shelved; empty if there is none |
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

#### Scenario: Shelved task has no part in the next date
- **GIVEN** a list has the open tasks `- [ ] a 📅 2026-12-20 📑` and `- [ ] b 📅 2026-12-24`
- **THEN** its figures are `tasks-open: 2` and `tasks-next-due: 2026-12-24`

#### Scenario: Hand-edited figure is not read
- **GIVEN** a list file has `tasks-open: 99` and 2 open tasks
- **THEN** the view and the Statistics page show 2 open tasks for the list

### Requirement: List dashboard

While the setting is on, the command "Create list dashboard" and a button of the same name under
the setting SHALL ask for the path of a Bases file, prefilled with `Lists.base` in the task folder,
and on confirmation create that file and open it. `.base` SHALL be appended to a path without it.
If a file exists at the path, the plugin SHALL NOT change it and SHALL show a notice and open the
existing file. The file SHALL show the Markdown files of the task folder, including subfolders,
with two views: a table "Lists" with the list name, open tasks, completed tasks, progress, next
date, an "Overdue" checkbox (computed in the base as "next date before today") and last
completion; and cards "Active" with the lists that have open tasks. Column names SHALL be in the
interface language at the time of creation. The plugin SHALL NOT create or change a Bases file at
any other time.

#### Scenario: Create the dashboard
- **GIVEN** the task folder is `Tasks` and `Tasks/Lists.base` does not exist
- **WHEN** the user runs "Create list dashboard" and confirms the prefilled path `Tasks/Lists.base`
- **THEN** `Tasks/Lists.base` is created and opened, and its table "Lists" has a row for each list file in `Tasks`

#### Scenario: Existing file is kept
- **GIVEN** `Tasks/Lists.base` exists
- **WHEN** the user runs "Create list dashboard" and confirms `Tasks/Lists.base`
- **THEN** the file is unchanged, a notice reads "Lists.base already exists" and the file is opened

#### Scenario: Another path
- **WHEN** the user changes the path to `Dashboards/My lists` and confirms
- **THEN** `Dashboards/My lists.base` is created, with the folder `Dashboards` if it was missing

#### Scenario: Overdue without a file change
- **GIVEN** today is 2026-12-20 and `Home.md` has `tasks-next-due: 2026-12-19`
- **THEN** the dashboard shows `Home` as overdue although no file was written on 2026-12-20

#### Scenario: Base file is not a list
- **GIVEN** `Tasks/Lists.base` exists
- **THEN** the sidebar shows no list named `Lists`
