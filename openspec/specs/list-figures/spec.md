# list-figures Specification

## Purpose

Defines the list figures: computed properties (`tasks-open`, `tasks-done`, `tasks-progress`,
`tasks-next-due`, `tasks-last-done`) that the plugin keeps in each list file's frontmatter while
"Write list figures to frontmatter" is on, when and how it writes them, updating and removing them in
all lists, and the ready-made Bases dashboard of the lists.

## Requirements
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

### Requirement: Writing the list figures

While "Write list figures to frontmatter" is on (see settings "List figures setting"), every time
the plugin saves a list file, and when it creates a new list file, it SHALL set the five figures in the file's frontmatter to the values
of the list as saved, in the same write. An existing top-level line of a figure SHALL get the new
value in its place; missing figures SHALL be added as the last lines of the frontmatter in the
order `tasks-open`, `tasks-done`, `tasks-progress`, `tasks-next-due`, `tasks-last-done` (creating
the frontmatter if the file has none); all other frontmatter lines SHALL stay unchanged. Saving the
same list twice SHALL produce the same bytes.

The plugin SHALL NOT write a list file only to bring its figures up to date: not when lists are
read, not when the date changes, not when a setting changes and not after the file was changed
outside the plugin. The only exceptions are the actions of "Figures in all lists". While the
setting is off, the plugin SHALL neither add, change nor remove figures when it saves a list.

#### Scenario: Completing a task
- **GIVEN** the setting is on and `Home.md` reads
  ```
  ---
  icon: home
  tasks-open: 2
  tasks-done: 0
  tasks-progress: 0
  tasks-next-due: 2026-12-20
  tasks-last-done:
  ---
  # Home

  - [ ] a 📅 2026-12-20
  - [ ] b 📅 2026-12-23
  ```
- **WHEN** the user completes `a` on 2026-12-19
- **THEN** the frontmatter of `Home.md` is
  ```
  ---
  icon: home
  tasks-open: 1
  tasks-done: 1
  tasks-progress: 50
  tasks-next-due: 2026-12-23
  tasks-last-done: 2026-12-19
  ---
  ```

#### Scenario: File without frontmatter
- **GIVEN** the setting is on and `Home.md` has no frontmatter and no tasks
- **WHEN** the user adds the task `a` without a date to `Home`
- **THEN** `Home.md` starts with
  ```
  ---
  tasks-open: 1
  tasks-done: 0
  tasks-progress: 0
  tasks-next-due:
  tasks-last-done:
  ---
  # Home
  ```

#### Scenario: New list
- **GIVEN** the setting is on
- **WHEN** the user creates the list `Errands`
- **THEN** `Errands.md` reads
  ```
  ---
  tasks-open: 0
  tasks-done: 0
  tasks-progress: 0
  tasks-next-due:
  tasks-last-done:
  ---
  # Errands
  ```

#### Scenario: Other properties and the user's order are kept
- **GIVEN** the setting is on and the frontmatter of a list file is
  ```
  ---
  tasks-done: 4
  # my comment
  aliases: [Job]
  tasks-open: 7
  ---
  ```
- **WHEN** the user adds a task to the list, which then has 8 open and 4 completed tasks, none with a date
- **THEN** the frontmatter is
  ```
  ---
  tasks-done: 4
  # my comment
  aliases: [Job]
  tasks-open: 8
  tasks-progress: 33
  tasks-next-due:
  tasks-last-done:
  ---
  ```

#### Scenario: Hand-edited figure is overwritten
- **GIVEN** the setting is on and the user changed `tasks-open: 2` to `tasks-open: 99` in the editor
- **WHEN** the user edits a task of that list in the plugin
- **THEN** the file has `tasks-open: 2` again

#### Scenario: Tasks edited outside the plugin
- **GIVEN** the setting is on and `Home.md` has `tasks-open: 1`
- **WHEN** the user adds `- [ ] New` to `Home.md` in the Markdown editor
- **THEN** the view shows the task `New` and the file still has `tasks-open: 1`
- **AND** the next change to `Home` in the plugin writes the current figures

#### Scenario: Date changes
- **GIVEN** the setting is on, "Auto-postpone overdue tasks" is off and a list's only open task is dated 2026-12-19
- **WHEN** the date changes to 2026-12-20 while the view is open
- **THEN** no list file is written

#### Scenario: Automatic postponing carries the figures
- **GIVEN** the setting is on, "Auto-postpone overdue tasks" is on, today is 2026-12-20 and `Home.md` has the open task `- [ ] a 📅 2026-12-19` and `tasks-next-due: 2026-12-19`
- **WHEN** the view opens
- **THEN** `Home.md` is written once, with the task dated 2026-12-20 and `tasks-next-due: 2026-12-20`

#### Scenario: Change arriving from another device
- **GIVEN** the setting is on and another device completed a task in `Home.md` and wrote its figures
- **WHEN** the changed `Home.md` arrives in this vault
- **THEN** the plugin re-reads the lists and writes no file

#### Scenario: Setting off
- **GIVEN** the setting is off and `Home.md` has `tasks-open: 1`
- **WHEN** the user adds a task to `Home`
- **THEN** the line `tasks-open: 1` is unchanged and no figure is added

#### Scenario: Undo restores the figures
- **GIVEN** the setting is on and `Home.md` has `tasks-open: 2`
- **WHEN** the user completes a task of `Home` and then undoes
- **THEN** `Home.md` has its previous content, with `tasks-open: 2`, and the undo history has one step fewer

### Requirement: Figures in all lists

The plugin SHALL offer two actions on all list files, each after a confirmation that states the
number of list files: "Update all lists", which sets the five figures in every list file, and
"Remove from all lists", which removes the lines of the five figures from every list file (and the
frontmatter block, if nothing else is left in it). Both SHALL change only these lines: every other
line of a file SHALL stay unchanged, also task lines the plugin would write differently on a save.
A file whose content would not change SHALL NOT be written. A notice SHALL state the number of
files changed.

"Update all lists" SHALL be offered as a button under the setting and as the command "Update list
figures", both only while the setting is on. "Remove from all lists" SHALL be offered as a button
under the setting, also while the setting is off. Turning the setting on SHALL ask "Write figures
to all N lists now?" with "Write now" and "Later"; turning it off SHALL ask "Remove the figures
from all N lists?" with "Remove" and "Keep", unless no list file has a figure. "Later" and "Keep"
SHALL change no file. Neither action SHALL be added to the undo history.

#### Scenario: Turn on and write now
- **GIVEN** the vault has 3 list files without figures
- **WHEN** the user turns on "Write list figures to frontmatter" and chooses "Write now"
- **THEN** all 3 files have the five figures and a notice reads "List figures written to 3 lists"

#### Scenario: Turn on, later
- **WHEN** the user turns on the setting and chooses "Later"
- **THEN** the setting is on and no file is changed

#### Scenario: Task lines stay as written
- **GIVEN** `Home.md` has the hand-written task line `-[ ] a` followed by three empty lines and `- [ ] b`
- **WHEN** the user runs "Update list figures" and confirms
- **THEN** `Home.md` has the five figures and every line below the frontmatter is unchanged

#### Scenario: Nothing to update
- **GIVEN** every list file already has its current figures
- **WHEN** the user runs "Update list figures" and confirms
- **THEN** no file is written and the notice reads "List figures are up to date"

#### Scenario: Turn off and remove
- **GIVEN** `Home.md` has the frontmatter lines `icon: home` and the five figures, and `Work.md` has only the five figures in its frontmatter
- **WHEN** the user turns the setting off and chooses "Remove"
- **THEN** the frontmatter of `Home.md` is `---` / `icon: home` / `---` and `Work.md` starts with `# Work`

#### Scenario: Turn off and keep
- **GIVEN** `Home.md` has `tasks-open: 2`
- **WHEN** the user turns the setting off and chooses "Keep"
- **THEN** `Home.md` is unchanged, and later changes to `Home` in the plugin leave `tasks-open: 2` as it is

#### Scenario: Command hidden while off
- **GIVEN** the setting is off
- **THEN** the command palette does not offer "Update list figures"

### Requirement: List dashboard

While the setting is on, the command "Create list dashboard" and a button of the same name under
the setting SHALL ask for the path of a Bases file, prefilled with `Lists.base` in the task folder,
and on confirmation create that file and open it. `.base` SHALL be appended to a path without it.
If a file exists at the path, the plugin SHALL NOT change it and SHALL show a notice and open the
existing file. The file SHALL show the Markdown files of the task folder, including subfolders,
with two views: a table "Lists" with the list name, open tasks, completed tasks, progress, next due
date, an "Overdue" checkbox (computed in the base as "next due date before today") and last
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
