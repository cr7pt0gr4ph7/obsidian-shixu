# today-panel Specification

## Purpose

Defines the Today panel: a compact view of today's tasks that docks in a sidebar beside the notes, with
the day cards of "My day", their progress, task rows, details in a dialog and an "Add task" line.

## Requirements

### Requirement: Opening the Today panel

The plugin SHALL add the command "Open Today panel" and the entry "Open Today panel" in the menu of
its ribbon icon (see main-view "Opening the view"). They SHALL open the Today panel, a view named
"Today" with its own icon, in the right sidebar and reveal it. Only one Today panel SHALL exist: if
one is open anywhere in the workspace it SHALL be revealed where it is. The user MAY move the panel
like any Obsidian view (left sidebar, a tab, a split); its place SHALL be restored with the
workspace when Obsidian restarts. Opening or revealing the panel SHALL NOT open the Quiet Tasks view.

#### Scenario: Open by command
- **GIVEN** no Today panel is open and the right sidebar is collapsed
- **WHEN** the user runs "Open Today panel"
- **THEN** the right sidebar expands and shows the Today panel, and no Quiet Tasks view is opened

#### Scenario: Only one panel
- **GIVEN** the user moved the Today panel to the left sidebar
- **WHEN** the user runs "Open Today panel"
- **THEN** the panel in the left sidebar is revealed and no second panel is opened

#### Scenario: Restored after a restart
- **GIVEN** the Today panel is open in the left sidebar
- **WHEN** Obsidian restarts
- **THEN** the Today panel is in the left sidebar again and shows today's tasks without the Quiet Tasks view being opened

#### Scenario: Open from the ribbon menu
- **WHEN** the user right-clicks the ribbon icon and chooses "Open Today panel"
- **THEN** the Today panel is shown in the right sidebar

### Requirement: Today panel content

The Today panel SHALL show a header and a stack of day cards starting at today. The header SHALL
show the buttons "Today only", "3 days" and "7 days", which choose the number of cards (saved for
the panel on its own, apart from the day span of "My day"; "Today only" by default), and a button
"Open My day" that opens the Quiet Tasks view on "My day". The panel SHALL have no ‹ and › buttons: its
first card is always today.

Each card SHALL show the date with "Today", "Tomorrow" or "In 2 days" where it applies, the number
of its open tasks and its open tasks as task rows. A card SHALL hold the tasks that the card of the
same day holds in "My day" (planning-boards "Tasks on a day": overdue open tasks on today, shelved
tasks on no card), in the same order (the current sort mode, the shared day order in "Manual"),
with the group headers chosen with "Groups". Cards after the first SHALL be collapsible. Completed and
failed tasks SHALL NOT be shown in the cards. The panel SHALL NOT show the "Shelved tasks" card.

While a context is chosen in the Quiet Tasks view, the panel SHALL show only that context's tasks. The
search, the tag and list filters and the quick filters of the Quiet Tasks view SHALL NOT narrow the panel.

#### Scenario: Today only by default
- **GIVEN** a new installation, today is 2026-12-21, and the tasks `- [ ] a 📅 2026-12-21` and `- [ ] b 📅 2026-12-22`
- **WHEN** the Today panel is opened
- **THEN** it shows one card, labeled "Today", with the number 1 and the row of `a`

#### Scenario: Same tasks and order as My day
- **GIVEN** today is 2026-12-21, the sort mode is "Priority first", and the open tasks `a 📅 2026-12-21`, `b 📅 2026-12-18` and `c 🔺 📅 2026-12-21`
- **THEN** today's card in the Today panel lists the same three tasks in the same order as today's card in "My day"

#### Scenario: Three days
- **GIVEN** today is 2026-12-21
- **WHEN** the user clicks "3 days" in the panel
- **THEN** the panel shows cards for 2026-12-21, 2026-12-22 and 2026-12-23, labeled "Today", "Tomorrow" and "In 2 days", also after a restart

#### Scenario: Day span apart from My day
- **GIVEN** "My day" shows 7 days
- **WHEN** the user clicks "Today only" in the panel
- **THEN** the panel shows one card and "My day" still shows 7 days

#### Scenario: Collapse a later card
- **GIVEN** the panel shows 3 days
- **WHEN** the user clicks the header of the second card
- **THEN** its tasks are hidden, and clicking again shows them

#### Scenario: Shelved tasks
- **GIVEN** today is 2026-12-21 and the task `- [ ] b 📅 2026-12-21 [shelved::yes]`
- **THEN** the panel does not show `b`

#### Scenario: Completed tasks leave the card
- **GIVEN** today's card in the panel shows `a` and `b`
- **WHEN** the user completes `a`
- **THEN** today's card shows only `b` and the number 1

#### Scenario: Chosen context
- **GIVEN** the context "Work" with the tag `#work` is chosen, today is 2026-12-21, and the tasks `- [ ] a #work 📅 2026-12-21` and `- [ ] b #home 📅 2026-12-21`
- **THEN** the panel shows `a` and not `b`

#### Scenario: Search does not narrow the panel
- **GIVEN** today's card in the panel shows `a` and `b`
- **WHEN** the user searches for `a` in the Quiet Tasks view
- **THEN** the panel still shows `a` and `b`

#### Scenario: Open My day
- **WHEN** the user clicks "Open My day" in the panel
- **THEN** the Quiet Tasks view comes to the front on "My day"

### Requirement: Today panel progress

Today's card in the panel SHALL show the progress bar of "My day" (planning-boards "Day progress bar"):
`done/total (pct%)` of today's tasks with the same counting and tooltip. Clicking it (or Enter /
Space on it) SHALL show or hide the list of today's completed and failed tasks, in the same areas and slim lines as in
"My day" (planning-boards "Completed tasks of a day"; an icon, the title and the list, without a circle); clicking one of them, or Enter / Space on
it, SHALL open its details (see "Task details from the panel"). Whether the list is shown SHALL be kept
apart from the same list in "My day".

#### Scenario: Progress line
- **GIVEN** today has 8 tasks of which 3 are completed
- **THEN** today's card in the panel reads `3/8 (38%)`

#### Scenario: Expand the done list
- **GIVEN** today has 4 tasks of which 1 is completed
- **WHEN** the user clicks the progress bar in the panel
- **THEN** the completed task is listed below it, and the done list in "My day" stays as it was

#### Scenario: Completing an overdue task in the panel
- **GIVEN** automatic postponing is off and an overdue task is on today's card in the panel
- **WHEN** the user completes it
- **THEN** the done list of the panel shows it under "Planned earlier, completed this day"

#### Scenario: Reopen from the done list
- **GIVEN** the done list in the panel shows the completed task `a`
- **WHEN** the user clicks `a` and then "Reopen" in its details
- **THEN** `a` is open again and is shown in today's card

### Requirement: Task rows in the Today panel

The rows of the panel SHALL be the task rows of the Quiet Tasks view (task-rows "Row content", "Row meta
information", "Subtasks in rows"), including the list name after the tags as in "My day". In a row
the user SHALL be able to: complete or reopen the task with its circle; rename it with a
double-click on the title; expand its subtasks and complete them; open the links in its title; and
open the task menu with a right-click, the `⋯` button or, on touch devices, a long-press. The task
menu SHALL have the entries it has in "My day", including "Move to shelf"; "Edit details" SHALL open
the task's details (see "Task details from the panel"). The list name SHALL have its menu (task-rows "List name menu")
without the filter entries. "Open list" SHALL open the list in the Quiet Tasks view, and an open Quiet Tasks view SHALL
follow a list renamed with "Edit list". A tag SHALL have its menu (task-rows "Tag menu") without the filter entries.

The panel SHALL NOT offer batch mode, dragging of tasks, or filtering by a click on a tag or list
name: Shift+click and Ctrl+click select nothing and tags and list names in its rows are not clickable. The
keyboard shortcuts of the Quiet Tasks view (`N`, `/`, `↑`/`↓`, Space, Escape) SHALL NOT act in the panel;
Alt with the arrow keys, and Tab while it is set to indent tasks, act only in its "Add task" and "Add subtask" fields (see inline-add-row "Moving the field with the keyboard").

#### Scenario: Complete in the panel
- **GIVEN** today's card in the panel shows `a`
- **WHEN** the user clicks the circle of `a`
- **THEN** `a` is completed in its list file and the progress bar counts it

#### Scenario: Rename in the panel
- **WHEN** the user double-clicks the title of `a` in the panel, types `b` and presses Enter
- **THEN** the task is renamed to `b`

#### Scenario: Task menu
- **WHEN** the user right-clicks the row of an open task in the panel
- **THEN** the menu offers the entries of the task menu in "My day", including "Move to tomorrow" and "Move to shelf"

#### Scenario: List name menu in the panel
- **WHEN** the user right-clicks the list name `Work` in a row of the panel
- **THEN** the menu offers "Add task", "Edit list", "Open list" and "Open file", but no filter entries
- **WHEN** the user chooses "Open list"
- **THEN** the Quiet Tasks view shows the list `Work`

#### Scenario: Rename a list from the panel
- **GIVEN** the Quiet Tasks view shows the page of the list `Work`
- **WHEN** the user chooses "Edit list" in the menu of the list name `Work` in the panel and renames the list to `Job`
- **THEN** the Quiet Tasks view shows the page of `Job`

#### Scenario: Move to tomorrow
- **GIVEN** the panel shows "Today only" and today's card shows `a`
- **WHEN** the user chooses "Move to tomorrow" in the menu of `a`
- **THEN** `a` is no longer shown in the panel

#### Scenario: Tags are not filters
- **GIVEN** the row of `a` in the panel shows the tag `#work`
- **WHEN** the user clicks `#work`
- **THEN** no filter is set in the Quiet Tasks view and the panel shows the same tasks

#### Scenario: Tag menu in the panel
- **WHEN** the user right-clicks the tag `#work` in a row of the panel
- **THEN** the menu shows `#work` and offers only "Remove tag"

#### Scenario: No batch mode
- **WHEN** the user Shift+clicks or Ctrl+clicks a row in the panel
- **THEN** no batch mode starts and no checkbox is shown

#### Scenario: Narrow rows
- **GIVEN** the panel is 300 pixels wide
- **THEN** each row shows its meta information below the title

### Requirement: Task details from the panel

A click on a task row of the panel, "Edit details" in its menu, or a click on a task of the done
list SHALL open the task's details in a dialog over the workspace (task-detail "Details dialog"),
without opening or changing the Quiet Tasks view and without moving the note the user works in.

#### Scenario: Click a row
- **GIVEN** a note is open in the editor and the Quiet Tasks view is not open
- **WHEN** the user clicks the row of `a` in the panel
- **THEN** the details of `a` open in a dialog, the note stays in its tab and no Quiet Tasks view is opened

#### Scenario: Quiet Tasks view keeps its selection
- **GIVEN** the Quiet Tasks view shows the detail drawer of `b`
- **WHEN** the user clicks the row of `a` in the panel
- **THEN** the dialog shows `a` and the Quiet Tasks view still shows the drawer of `b`

### Requirement: Adding tasks in the Today panel

Each expanded card of the panel SHALL show the "Add task" line of the day cards (inline-add-row),
with the same field, keys, live preview, list chip, hand-over to the "New task" dialog and behavior
on phones. A task added there SHALL get the card's date, and the list of the list chip; the picked
list SHALL be the one remembered for the next new task everywhere. The active tag and list filters
of the Quiet Tasks view SHALL NOT be applied to tasks added in the panel. Shift+`N` SHALL NOT open the
panel's field, and the tooltip of the panel's line SHALL be "Add task", without the key.

#### Scenario: Add for today
- **GIVEN** today is 2026-12-21 and the user's previous new task went to the list `Errands`
- **WHEN** the user clicks "Add task" on today's card in the panel, types `Buy bread` and presses Enter
- **THEN** `- [ ] Buy bread 📅 2026-12-21` is added to `Errands`, its row is shown in the card and the field stays open and focused

#### Scenario: Tooltip without a key
- **THEN** the "Add task" line of the panel has the tooltip "Add task", and the one of "My day" "Add task (Shift+N)"

#### Scenario: Change the list
- **GIVEN** the field of today's card in the panel shows the chip `Errands`
- **WHEN** the user clicks the chip, picks `Work` and adds `Send report`
- **THEN** the task is added to `Work` and the chip shows `Work`

#### Scenario: Typed date wins
- **GIVEN** today is 2026-12-21 and the panel shows "Today only"
- **WHEN** the user adds `Dentist tomorrow` on today's card
- **THEN** the task is added with the date 2026-12-22 and a notice names that date

#### Scenario: Filters of the view are not applied
- **GIVEN** the tag filter `#errand` is active in the Quiet Tasks view
- **WHEN** the user adds `Buy bread` in the panel
- **THEN** the task has no tag

#### Scenario: Empty day
- **GIVEN** today has no tasks
- **THEN** today's card in the panel shows the line "Add task" and not "No tasks"

### Requirement: Today panel stays up to date

The panel SHALL show every change to the tasks at once, whether it was made in the panel, in the
Quiet Tasks view, in a dialog or in a list file changed outside the plugin, and a change made in the
panel SHALL show in an open Quiet Tasks view at once. It SHALL follow the sort mode, the grouping chosen with "Groups",
the grouping rules, the row visibility toggles for tags and lists, the chosen context and the
interface language as the Quiet Tasks view does. On a new day (main-view "Day rollover") the panel SHALL
show the new day within a minute. Redrawing SHALL keep the panel's scroll position and the focus of
an open field.

#### Scenario: Completed in the Quiet Tasks view
- **GIVEN** the panel and "My day" both show `a`
- **WHEN** the user completes `a` in "My day"
- **THEN** `a` leaves today's card in the panel and its progress bar counts it

#### Scenario: Completed in the panel
- **GIVEN** the panel and "My day" both show `a`
- **WHEN** the user completes `a` in the panel
- **THEN** "My day" shows `a` as completed or hides it, as "Hide completed" says

#### Scenario: Changed in the note
- **GIVEN** the panel shows `a`
- **WHEN** the user changes the line of `a` in its list file to `- [x] a 📅 2026-12-21 ✅ 2026-12-21`
- **THEN** `a` leaves today's card in the panel

#### Scenario: Sort mode
- **WHEN** the user switches the sort mode to "Date first" in the Quiet Tasks view
- **THEN** the cards of the panel are sorted "Date first"

#### Scenario: New day
- **GIVEN** the panel is open before midnight on 2026-12-21 with "Today only"
- **WHEN** the date changes
- **THEN** within a minute the panel's card is 2026-12-22, labeled "Today"

#### Scenario: Undo
- **GIVEN** the user completed `a` in the panel
- **WHEN** the user presses Ctrl+Z in the Quiet Tasks view
- **THEN** `a` is open again in the panel and in the view

### Requirement: Today panel on phones

On phones and tablets the command "Open Today panel" SHALL open the panel in the right drawer of
Obsidian. Its rows SHALL behave as task rows do on touch devices (long-press opens the task menu, no
`⋯` button), the "Add task" line SHALL behave as on phones, and the details dialog SHALL be shown
full screen. The panel SHALL NOT handle horizontal swipes, so Obsidian's own gesture closes the
drawer. On a phone the panel SHALL have the same layout as in a sidebar: its header above the day cards,
which take its whole width.

#### Scenario: Layout on a phone
- **GIVEN** the window is 400 pixels wide
- **WHEN** the Today panel is shown
- **THEN** its day cards are below its header

#### Scenario: Open on a phone
- **WHEN** the user runs "Open Today panel" on a phone
- **THEN** Obsidian's right drawer opens and shows the Today panel

#### Scenario: Long-press a row
- **WHEN** the user long-presses a row of the panel on a phone
- **THEN** the task menu opens

#### Scenario: Details on a phone
- **WHEN** the user taps a row of the panel on a phone
- **THEN** the task's details are shown full screen with a "‹ Back" button
