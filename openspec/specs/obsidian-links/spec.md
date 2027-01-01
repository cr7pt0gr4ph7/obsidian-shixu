# obsidian-links Specification

## Purpose

Defines the `obsidian://quiet-tasks` links that open a section, a list, a task or a tag filter of the
Quiet Tasks view, or add a task, for phone shortcuts, launchers and bookmarklets.

## Requirements

### Requirement: Link action

The plugin SHALL handle links of the form `obsidian://quiet-tasks?<parameters>`, opened from any app,
web page or note. Obsidian's `vault` parameter SHALL choose the vault as for Obsidian's own links. A
link with `add` SHALL add a task (see "Adding from a link"); any other link SHALL open the view (see
"Opening from a link"). Parameter names SHALL be matched exactly; unknown parameters SHALL be ignored.
Links SHALL work on desktop, phones and tablets alike.

#### Scenario: Link from a launcher
- **GIVEN** Obsidian is running with the vault `Notes`
- **WHEN** a launcher opens `obsidian://quiet-tasks?vault=Notes&section=day`
- **THEN** Obsidian comes to the front and the Quiet Tasks view shows "My day"

#### Scenario: Unknown parameter
- **WHEN** a link `obsidian://quiet-tasks?section=day&utm_source=x` is opened
- **THEN** the view shows "My day"

### Requirement: Opening from a link

Without `add`, a link SHALL open the Quiet Tasks view as plugin-api "Opening the view from a script" does:
`section` SHALL name a section by its public name (`day`, `all`, `matrix`, `week`, `month`,
`schedule`, `unscheduled`, `recurring`, `memos`, `stats`), `list` SHALL open the section of that list
and `task` SHALL take a task reference (`List#^id` or `List#Title`) and show the task in the detail
drawer. `tag` SHALL apply that tag filter (with or without `#`) to the section opened, or to the
section shown when no other parameter names one. A link without parameters SHALL only open the view.
An unknown section, list, task or tag SHALL show the notice "Quiet Tasks can't open this link: <reason>"
and leave the view as it is.

#### Scenario: Open a list
- **WHEN** the link `obsidian://quiet-tasks?list=Work` is opened
- **THEN** the view shows the section of the list `Work`

#### Scenario: Open a task
- **GIVEN** `Work.md` holds `- [ ] Review the plan ^review`
- **WHEN** the link `obsidian://quiet-tasks?task=Work%23%5Ereview` is opened
- **THEN** the view shows `Work` and the detail drawer shows `Review the plan`

#### Scenario: Section with a tag filter
- **WHEN** the link `obsidian://quiet-tasks?section=matrix&tag=errand` is opened
- **THEN** the view shows "Matrix" with the tag filter `#errand`

#### Scenario: Unknown section
- **WHEN** the link `obsidian://quiet-tasks?section=quadrant` is opened
- **THEN** the notice "Quiet Tasks can't open this link: unknown section "quadrant"" is shown and the view does not change

### Requirement: Dropping a task on a note

On desktop, a task dragged from the plugin view and dropped on an open note in the editor SHALL insert a link to the task at the
place of the drop, the same link as the one text turned into a task is replaced with (see task-capture): it goes to the task's line in its list file and
shows the title. A task without a block id SHALL get one, as "Copy link" gives it. The task SHALL stay where it is. A
dropped batch selection SHALL insert one link per line, in display order, with one undo step for the new block ids; the
inserted text is undone in the note. Dropping on a list file SHALL insert nothing, with the notice "Links to tasks can't be
dropped into list files".

#### Scenario: Task without a block id
- **GIVEN** the task `Call Bob` without a block id, the task `b ^mine`, and the open note `Plan`
- **WHEN** the user drops `Call Bob`, then `b`, on the note
- **THEN** the note has a link to `Call Bob`, whose line got a block id, and the link `[[Home#^mine|b]]`

#### Scenario: Selection
- **GIVEN** batch mode with the tasks `a` and `b` selected
- **WHEN** the user drops them on a note
- **THEN** the note has a link to `a` and, on the next line, one to `b`, and one undo in the plugin removes both block ids

#### Scenario: List file
- **WHEN** the user drops a task on the open list file `Work.md`
- **THEN** neither file changes and the notice "Links to tasks can't be dropped into list files" is shown

### Requirement: Adding from a link

A link with `add` SHALL open the "New task" dialog prefilled with `add` as the title, parsed with quick
add as the user types, unless the answer is "Add without asking" (see "Adding without asking"). `list` SHALL
select that list; `note` SHALL fill the note; `link` SHALL add a web address or wikilink as a link of
the type `link` (see task-links "Links in a task line"). Without `list` the dialog SHALL select the list for tasks
from outside (see task-lists "Default list for incoming tasks"). A `list` that does not exist SHALL select it too and show the notice "No list "<name>"". The dialog SHALL open
whether or not the Quiet Tasks view is open, and SHALL NOT open the view.

#### Scenario: Prefilled dialog
- **GIVEN** today is Tuesday 2026-12-22 and "Adding from links" is answered with "Always ask"
- **WHEN** the link `obsidian://quiet-tasks?add=Buy%20milk%20tomorrow%20%23errand&list=Home` is opened
- **THEN** the "New task" dialog opens with the title `Buy milk tomorrow #errand`, the list `Home` and the preview of 2026-12-23 and `#errand`

#### Scenario: Bookmarklet with the page address
- **WHEN** the link `obsidian://quiet-tasks?add=Read%20this&link=https%3A%2F%2Fexample.com%2Fpost` is opened and the user creates the task
- **THEN** the task `Read this` is added with the link `https://example.com/post`

#### Scenario: Unknown list
- **GIVEN** "Default list for incoming tasks" is `Inbox` and the previous new task went to `Work`
- **WHEN** the link `obsidian://quiet-tasks?add=x&list=Wrok` is opened
- **THEN** the dialog opens with `Inbox` selected and the notice "No list "Wrok"" is shown

### Requirement: Adding without asking

While "Adding from links" is answered with "Add without asking" (see settings "One-time questions page"), a link with `add`
SHALL add the task right away, as the API's `addTask` does with the parsed text, `list`, `note` and
`link`, show the notice "Added to "<list>"", and not open the dialog or the view. The task SHALL be one
undo step. A link whose `list` does not exist, or whose `add` is empty after cleaning, SHALL open the
dialog instead (see "Adding from a link").

#### Scenario: Silent add
- **GIVEN** "Adding from links" is answered with "Add without asking", "Default list for incoming tasks" is `Inbox` and the previous new task went to `Work`
- **WHEN** a phone shortcut opens `obsidian://quiet-tasks?add=Call%20Anna%20%23phone`
- **THEN** `- [ ] Call Anna #phone` is added to the end of `Inbox.md`, the notice "Added to "Inbox"" is shown and no dialog opens

#### Scenario: Unknown list opens the dialog
- **GIVEN** "Adding from links" is answered with "Add without asking"
- **WHEN** the link `obsidian://quiet-tasks?add=x&list=Wrok` is opened
- **THEN** no task is added and the dialog opens

#### Scenario: Undo
- **GIVEN** a task was added from a link without asking and the Quiet Tasks view is open
- **WHEN** the user presses Ctrl+Z in the view
- **THEN** the task is removed

### Requirement: First link that adds a task

While the dialog "Adding from links" has not been answered (see settings "One-time questions page"), a link with
`add` SHALL first show a confirmation titled "Add tasks from links without asking?" with the message
"A link asks to add "<text>". Links can come from any app or web page. Add tasks from links right
away from now on, or always show the "New task" dialog first?", where `<text>` is the cleaned `add`
text, and the buttons "Always ask" and "Add without asking". "Add without asking" SHALL
add this task as "Adding without asking" describes; "Always ask" SHALL open the prefilled dialog. Either answer SHALL be
recorded and apply to later links, until it is changed in the settings. Closing
the confirmation otherwise SHALL add nothing and record nothing. While the dialog is unanswered, no task SHALL be added
without the user's click.

#### Scenario: Answer add without asking
- **GIVEN** the confirmation was never answered
- **WHEN** the link `obsidian://quiet-tasks?add=Call%20Anna` is opened and the user clicks "Add without asking"
- **THEN** `Call Anna` is added without the dialog, the settings show "Add without asking", and the next link adds without the confirmation

#### Scenario: Answer always ask
- **GIVEN** the confirmation was never answered
- **WHEN** the user opens an adding link and clicks "Always ask"
- **THEN** the prefilled dialog opens, the settings show "Always ask", and the next link opens the dialog without the confirmation

#### Scenario: Closed without an answer
- **GIVEN** the confirmation was never answered
- **WHEN** the user opens an adding link and presses Escape on the confirmation
- **THEN** no task is added, no dialog opens, and the next adding link shows the confirmation again

#### Scenario: Opening links don't ask
- **GIVEN** the confirmation was never answered
- **WHEN** the link `obsidian://quiet-tasks?section=day` is opened
- **THEN** the view shows "My day" and no confirmation is shown

### Requirement: Text from links

Before use, the plugin SHALL clean the `add` text: line breaks and tabs SHALL become spaces, runs of
spaces one space, a block id at its end (`^` followed by letters, digits and `-`) SHALL be removed,
and text beyond 500 characters SHALL be cut off. `note` SHALL keep its lines; empty lines SHALL be
dropped as in the dialog. A `link` that is neither a web address starting with `http://` or `https://`
nor a wikilink SHALL be ignored.

#### Scenario: Line breaks in the text
- **WHEN** the link `obsidian://quiet-tasks?add=Line%20one%0A-%20%5B%20%5D%20Line%20two` is opened
- **THEN** the dialog's title is `Line one - [ ] Line two`, and the task is written on one line

#### Scenario: Trailing block id
- **WHEN** a link with `add=Pay%20rent%20%5Erent` is opened
- **THEN** the dialog's title is `Pay rent`

#### Scenario: Script link ignored
- **WHEN** a link with `add=x&link=javascript%3Aalert(1)` is opened and the task is created
- **THEN** the task has no link
