## MODIFIED Requirements

### Requirement: Adding a task

Adding a task SHALL parse the entered text with quick-add parsing, append the new open task to the
end of the chosen list (or to the subtasks of a parent task) and save the list. Values recognized
in the text SHALL take precedence over the values given by the dialog or the context; tags from
both SHALL be combined. A top-level task added without the "New task" dialog's fields SHALL also get
the list's defaults for new tasks (see task-lists "List defaults in the frontmatter"): the default
date if neither the text nor the context gives a date and the context is not "Unscheduled", and the
default tags in addition to its other tags, without repeating a tag the task already has (ignoring
case). A task added from the "New task" dialog SHALL get the values its fields show (see
new-task-dialog "List defaults in the dialog"). If a start date later than the date is given, the
two SHALL be swapped. Subtasks given with the task (from the "New task" dialog) SHALL be saved with
it in the same change, each parsed with quick-add parsing.

#### Scenario: Parsed values win
- **GIVEN** today is 2026-12-05
- **WHEN** the user adds `Call Anna tomorrow` with the dialog's date set to 2026-12-10
- **THEN** the task `Call Anna` is saved with the date 2026-12-06

#### Scenario: Start after date
- **WHEN** a task is added with start date 2026-12-10 and date 2026-12-08
- **THEN** it is saved with `🛫 2026-12-08 📅 2026-12-10`

#### Scenario: Appended to the end of the list
- **GIVEN** the list `Home` contains `- [ ] a` and `- [ ] b`
- **WHEN** the user adds `c` to `Home`
- **THEN** the file lists `a`, `b`, `c` and `c` is open

#### Scenario: Added as a subtask
- **GIVEN** the task `p` with the subtask `x`
- **WHEN** the user adds the subtask `y` to `p`
- **THEN** `  - [ ] y` is written after `  - [ ] x`

#### Scenario: Tags combined
- **WHEN** the user adds `Plan trip #travel` with `#family` in the dialog's tags input
- **THEN** the task has the tags `#family` and `#travel`

#### Scenario: Context values without parsed values
- **GIVEN** the dialog's date is 2026-12-10 and its priority "Important"
- **WHEN** the user adds `Call Anna`
- **THEN** the task is saved with the date 2026-12-10 and as important

#### Scenario: List defaults without the dialog
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the text `Buy stamps` is added to `Errands` without the dialog and without a date from the context
- **THEN** `- [ ] Buy stamps #out 📅 2026-12-18` is appended to `Errands.md`

#### Scenario: Typed date wins over the list default
- **GIVEN** today is 2026-12-18 and the list `Errands` has `default-date: today`
- **WHEN** the text `Buy stamps tomorrow` is added to `Errands` without the dialog
- **THEN** the task `Buy stamps` is saved with the date 2026-12-19

#### Scenario: Context date wins over the list default
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the text `Buy stamps` is added to `Errands` without the dialog with the context date 2026-12-22
- **THEN** the task is saved with the date 2026-12-22 and the tag `#out`

#### Scenario: Default tag already typed
- **GIVEN** the list `Errands` has `default-tags: [out, errand]`
- **WHEN** the text `Buy stamps #Out` is added to `Errands` without the dialog
- **THEN** the task has the tags `#Out` and `#errand`

## ADDED Requirements

### Requirement: List defaults apply to new top-level tasks only

The plugin SHALL apply a list's defaults for new tasks only when a top-level task is created in
that list. It SHALL NOT change the date or tags of a task because of the defaults when the task is
moved into the list, when a subtask is added, when the next occurrence of a repeating task is
created, when tasks are imported, when a task line is written in the list file outside the plugin,
or when the list's defaults change.

#### Scenario: Moved task keeps its values
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]`
- **WHEN** the user moves the task `- [ ] Call Anna #family` from `Home` to `Errands`
- **THEN** `Errands.md` has the line `- [ ] Call Anna #family` without a date and without `#out`

#### Scenario: Subtask gets no defaults
- **GIVEN** the list `Errands` has `default-date: today` and `default-tags: [out]` and the task `Shopping`
- **WHEN** the user adds the subtask `Milk` to `Shopping` in the detail drawer
- **THEN** `  - [ ] Milk` is written without a date and without a tag

#### Scenario: Line written in the file
- **GIVEN** the list `Errands` has `default-tags: [out]`
- **WHEN** the user types the line `- [ ] Post office` into `Errands.md` in the editor
- **THEN** the task `Post office` is shown without the tag `#out` and the file is not changed by the plugin

#### Scenario: Next occurrence keeps the copied values
- **GIVEN** the list `Errands` has `default-tags: [out]` and the task `- [ ] Water plants 📅 2026-12-18 🔁 every week` without tags
- **WHEN** the user completes the task
- **THEN** the next occurrence is created without the tag `#out`

#### Scenario: Changing the defaults keeps existing tasks
- **GIVEN** the list `Errands` contains `- [ ] Buy stamps`
- **WHEN** the user applies the default tag `#out` to `Errands`
- **THEN** the line `- [ ] Buy stamps` is unchanged
