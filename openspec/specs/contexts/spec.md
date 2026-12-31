# contexts Specification

## Purpose

Defines contexts ("Work", "Home"): named sets of tags with an optional default list for new tasks, the "My contexts" group of the sidebar where
they are created, edited and chosen, which tasks belong to a context, and how the chosen context
narrows every board, the sidebar counts and the statistics.

## Requirements
### Requirement: My contexts group

The sidebar SHALL show a collapsible group "My contexts" between the sections and "My favorites".
Each context SHALL be listed by name, in the chosen sort order (see "Context sort order"), with the number of open
top-level tasks in it (hidden when zero) and a `⋯` menu button shown on hover. The number SHALL NOT
depend on the chosen context. Hovering an entry SHALL show a tooltip with the context's tags,
marking those that include their sub-tags, or a hint that it has no tags yet. The heading SHALL have a `+` button that opens the "New context"
dialog. Without contexts the group SHALL show the hint "No contexts yet". Collapsing the group SHALL
be saved like the other sidebar groups.

#### Scenario: Entries with counts
- **GIVEN** the contexts `Work` (`#work`) and `Home` (`#home`), and the open tasks `- [ ] a #work`, `- [ ] b #work` and `- [ ] c #home`
- **THEN** "My contexts" lists `Work` with 2 and `Home` with 1

#### Scenario: Counts ignore the chosen context
- **GIVEN** the contexts `Work` (`#work`) and `Home` (`#home`), and the open task `- [ ] c #home`
- **WHEN** the user chooses `Work`
- **THEN** `Home` still shows 1

#### Scenario: Entry tooltip
- **GIVEN** the context `Work` with the tags `work` (Include sub-tags on) and `office` (off), and the context `Empty` without tags
- **THEN** the tooltip of `Work` reads "Tags: #work (with sub-tags), #office", and that of `Empty` says it has no tags yet

#### Scenario: No contexts
- **GIVEN** no context is defined
- **THEN** "My contexts" shows "No contexts yet" and a `+` button in its heading

#### Scenario: New context button
- **WHEN** the user clicks `+` in the heading of "My contexts"
- **THEN** the "New context" dialog opens

#### Scenario: Collapse the group
- **WHEN** the user clicks the heading "My contexts"
- **THEN** the contexts are hidden, and they stay hidden after Obsidian restarts

### Requirement: Context dialog

The "New context" and "Edit context" dialogs SHALL have a name field, a live preview, the color and icon picker
(see "Context color and icon"), the tags and the default list (see "Default list of a context").
The tags SHALL be shown as badges like in "Modify tags" (see task-detail), followed by an input with
tag suggestions (parent paths of nested tags included, the context's own tags left out). Picking a
suggestion, or Enter with a typed tag, SHALL add a badge and empty the input. Each badge SHALL have an
"Include sub-tags" toggle (on for added tags) and a remove button; with sub-tags included the badge
SHALL end in `/…`. Removing a tag SHALL take its badge away at once. A double-click on a
badge's name SHALL edit it (see task-detail "Editing a tag in its chip"), keeping its "Include sub-tags" setting. Nothing SHALL change before "Save",
which SHALL also take over a tag still in the input. A leading `#` SHALL be ignored, and a tag the
context already has (case ignored) SHALL not be added again.
"Save" SHALL be refused with a notice when the name is empty, another context has the same name
(case ignored), or a tag is not a valid tag. Saving SHALL keep a context's position; renaming the
chosen context SHALL keep it chosen. Enter in a field, in the tag input only without text, SHALL save;
Escape SHALL cancel.

#### Scenario: Create a context
- **WHEN** the user opens "New context", types the name `Work`, adds the tags `#work` (sub-tags on) and `office` (sub-tags off) and clicks "Save"
- **THEN** "My contexts" lists `Work`, containing the tag `work` with sub-tags and the tag `office` without

#### Scenario: Edit a context
- **GIVEN** the context `Work` with the tag `work`
- **WHEN** the user chooses "Edit context" on `Work`, renames it to `Job` and saves
- **THEN** "My contexts" lists `Job` in the place of `Work`, with the tag `work`

#### Scenario: Rename the chosen context
- **GIVEN** the context `Work` is chosen
- **WHEN** the user renames it to `Job`
- **THEN** `Job` is chosen

#### Scenario: Duplicate name
- **GIVEN** the context `Work`
- **WHEN** the user saves a new context named `work`
- **THEN** a notice says a context with that name exists and the dialog stays open

#### Scenario: Empty name
- **WHEN** the user clicks "Save" with an empty name
- **THEN** a notice asks for a name and the dialog stays open

#### Scenario: Invalid tag
- **WHEN** the user types the tag `#123` and presses Enter or clicks "Save"
- **THEN** a notice says `123` is not a valid tag, the dialog stays open and the text stays in the input

#### Scenario: Repeated tag
- **GIVEN** the dialog shows the badge `#work` with sub-tags off
- **WHEN** the user enters `#Work`
- **THEN** the only badge is still `#work`, with sub-tags off

#### Scenario: Pick a suggestion for the typed tag
- **GIVEN** a task has the tag `#home/laundry`
- **WHEN** the user types `#home` in the tag input and picks the suggestion `#home` with Enter
- **THEN** the badge `#home` is added, the input is empty, the dialog stays open and `#home` is not suggested again

#### Scenario: Enter in the tag input
- **WHEN** the user types `work` in the tag input and presses Enter twice
- **THEN** the first Enter adds the badge `#work` and the second saves the context

#### Scenario: Include sub-tags of a badge
- **GIVEN** the context `Work` with the tag `work` and its sub-tags
- **WHEN** the user clicks "Include sub-tags" in the badge `#work/…`
- **THEN** the badge shows `#work`, and saving leaves the sub-tags out of the context

#### Scenario: Remove a tag
- **GIVEN** the context `Work` with the tags `work` and `office`
- **WHEN** the user clicks the remove button of `#work`
- **THEN** only the badge `#office` is left; "Save" removes the tag from the context, "Cancel" keeps it

#### Scenario: Edit a tag in its badge
- **GIVEN** the context `Work` with the tag `work` without its sub-tags
- **WHEN** the user double-clicks `#work` in its badge, types `job`, presses Enter and saves
- **THEN** the context has the tag `job` without its sub-tags in the place of `work`

#### Scenario: Save with a typed tag
- **WHEN** the user types `#work` in the tag input and saves without pressing Enter there
- **THEN** the context contains the tag `work` with sub-tags

### Requirement: Context color and icon

Each context SHALL have a color and an icon, chosen from the same theme colors, custom color and
icons as a list's in "Edit list", with the same pages, swipes and keys (see task-lists "Pages of icons",
"Swipes on the icons" and "Keyboard in the color and icon palettes") and the same "Randomize colors"
button (see task-lists "Random color in the list appearance dialog"). The context dialog SHALL show the color and icon picker
between the name and the tags, and above the picker the same live preview as "Edit list" (see task-lists
"List appearance dialog"): the icon in its color, the name and the color's name. A new context SHALL start with the first theme color no other
context has and the `layers` icon. The sidebar entry SHALL show the icon in the context's color;
clicking the icon SHALL open "Edit context" without choosing the context.

#### Scenario: Icon in its color
- **GIVEN** the context `Work` with the color blue and the icon briefcase
- **THEN** its entry in "My contexts" shows a briefcase icon in blue

#### Scenario: Default color and icon
- **GIVEN** the context `Work` is blue
- **WHEN** the user opens "New context"
- **THEN** green and the `layers` icon are selected

#### Scenario: Change color and icon
- **WHEN** the user picks rose and the rocket icon in "Edit context" of `Work` and saves
- **THEN** the entry of `Work` shows a rocket icon in rose

#### Scenario: Live preview of a context
- **WHEN** the user changes the name, color or icon in "Edit context"
- **THEN** the preview shows the new name, color and icon before "Save" is clicked

#### Scenario: Random context color
- **GIVEN** the context `Work` is blue
- **WHEN** the user clicks "Randomize colors" in "Edit context" of `Work` and saves
- **THEN** `Work` has a theme color other than blue

#### Scenario: Icon opens Edit context
- **WHEN** the user clicks the icon of `Work` in "My contexts"
- **THEN** the "Edit context" dialog opens and `Work` is not chosen

### Requirement: Default list of a context

A context SHALL have an optional default list, which "New task" in its menu chooses (see "New task in
a context"). The context dialog SHALL show it below the tags as "Default list for new tasks": a list
input with list suggestions like the one of the "New task" dialog (see new-task-dialog "List input"),
in the list's color, which is empty with the placeholder "None" when no list is chosen. Emptying the input or
clicking the `×` next to it, shown while a list is chosen, SHALL choose none. A new context SHALL
have no default list. When the list is renamed in Quiet Tasks, the context SHALL keep it as its default list under the
new name; when it is deleted there, the context SHALL have none.

#### Scenario: Choose a default list
- **GIVEN** the lists `Home` and `Office` and the context `Work` without a default list
- **WHEN** the user types `office` in "Default list for new tasks" of "Edit context" and saves
- **THEN** `Office` is the default list of `Work`, also after Obsidian restarts

#### Scenario: Remove the default list
- **GIVEN** the context `Work` with the default list `Office`
- **WHEN** the user empties "Default list for new tasks", or clicks the `×` next to it, and saves
- **THEN** `Work` has no default list

#### Scenario: Default list renamed
- **GIVEN** the context `Work` with the default list `Office`
- **WHEN** the user renames the list `Office` to `Job`
- **THEN** `Job` is the default list of `Work`

#### Scenario: Default list deleted
- **GIVEN** the context `Work` with the default list `Office`
- **WHEN** the user deletes the list `Office`
- **THEN** `Work` has no default list

### Requirement: New task in a context

"New task" in a context's menu SHALL open the "New task" dialog with the context's default list. If
the context has none, or the list does not exist, the list SHALL be the one the header's `+` would choose. The
other fields SHALL be preset as by the header's `+` (see main-view "Context defaults for new tasks").
The context's first tag SHALL be filled into the tags input as well, unless the active tag or a
default tag of the chosen list already puts the task in the context, or the context has no tags. The
chosen context SHALL NOT change.

#### Scenario: Default list chosen
- **GIVEN** the context `Work` (`#work`) with the default list `Office`, and the previous new task was created in `Home`
- **WHEN** the user chooses "New task" in the menu of `Work`
- **THEN** the "New task" dialog opens with the list `Office` and the tag `#work`, and no context is chosen

#### Scenario: No default list
- **GIVEN** the context `Work` (`#work`) without a default list, and the previous new task was created in `Home`
- **WHEN** the user chooses "New task" in the menu of `Work`
- **THEN** the "New task" dialog opens with the list `Home` and the tag `#work`

#### Scenario: Default list missing
- **GIVEN** the context `Work` with the default list `Gone`, whose file no longer exists, and the previous new task was created in `Home`
- **WHEN** the user chooses "New task" in the menu of `Work`
- **THEN** the "New task" dialog opens with the list `Home`

#### Scenario: Already in the context
- **GIVEN** the context `Work` (`#work` with sub-tags) with the default list `Office`, which has the default tag `#work/office`
- **WHEN** the user chooses "New task" in the menu of `Work`
- **THEN** the tags input holds `#work/office` only

### Requirement: Tasks in a context

A top-level task SHALL belong to a context when the task or one of its subtasks has one of the
context's tags. Tags SHALL be compared without case. A tag with "Include sub-tags" SHALL also match
the tags nested below it (`#work` matches `#work/meetings`); without, only the tag itself. A context
without tags SHALL contain no task.

#### Scenario: Own tag
- **GIVEN** the context `Work` with the tag `work`
- **THEN** `- [ ] report #work` belongs to `Work` and `- [ ] laundry #home` does not

#### Scenario: Tag of a subtask
- **GIVEN** the context `Work` with the tag `work`
- **THEN** the task `- [ ] project` with the subtask `  - [ ] step #work` belongs to `Work`

#### Scenario: Case is ignored
- **GIVEN** the context `Work` with the tag `work`
- **THEN** `- [ ] report #Work` belongs to `Work`

#### Scenario: Include sub-tags
- **GIVEN** the context `Work` with the tag `work` and "Include sub-tags" on
- **THEN** `- [ ] call #work/meetings` belongs to `Work`, and `- [ ] walk #workout` does not

#### Scenario: Without sub-tags
- **GIVEN** the context `Work` with the tag `work` and "Include sub-tags" off
- **THEN** `- [ ] call #work/meetings` does not belong to `Work`

#### Scenario: Context without tags
- **GIVEN** the context `Empty` without tags
- **THEN** no task belongs to `Empty`

### Requirement: Choosing a context

Clicking a context in the sidebar SHALL choose it and mark its entry; clicking the chosen context
again SHALL clear the choice. A plain click SHALL choose only that context: it replaces whatever is
chosen. For Shift+click and Ctrl+click see "Several and excluded contexts". While a context is chosen, the heading of "My contexts" SHALL show a `×` button that
clears the choice. The choice SHALL be saved and kept after Obsidian restarts. Choosing a context
on "Memos" or "Statistics" SHALL NOT switch the board. On phones choosing a context SHALL close the
sidebar drawer.

#### Scenario: Choose a context
- **WHEN** the user clicks `Work` in "My contexts"
- **THEN** `Work` is marked as chosen

#### Scenario: Choose another context
- **GIVEN** `Work` is chosen
- **WHEN** the user clicks `Home`
- **THEN** `Home` is chosen and `Work` is not

#### Scenario: Clear by clicking again
- **GIVEN** `Work` is chosen
- **WHEN** the user clicks `Work`
- **THEN** no context is chosen

#### Scenario: Clear with the heading button
- **GIVEN** `Work` is chosen
- **WHEN** the user clicks `×` in the heading of "My contexts"
- **THEN** no context is chosen and the `×` is gone

#### Scenario: Kept after a restart
- **GIVEN** `Work` is chosen
- **WHEN** Obsidian restarts
- **THEN** `Work` is still chosen

### Requirement: Several and excluded contexts

A Shift+click on a context in the sidebar SHALL add it to the chosen ones, and with Ctrl (Cmd on macOS) held
a click and a Shift+click SHALL add it as a hidden one; the same click again SHALL take it out, and either SHALL replace
its opposite. Every place narrowed by the choice SHALL show the tasks that are in at least one of the
contexts chosen, or all tasks if none is, without the tasks of the hidden contexts. A task SHALL count as one of a hidden
context only if it has one of its tags itself, not if only a subtask does. "Unassigned" SHALL be chosen and hidden
in the same way. The entry of a hidden context SHALL be shown in red with a `-` before its name, and while Ctrl or Cmd is
held the entry under the pointer SHALL be marked in red. The whole choice SHALL be
saved, SHALL follow a renamed context and SHALL lose a deleted one.

#### Scenario: Add a context with Shift
- **GIVEN** the contexts `Work` and `Home`, the tasks `- [ ] a #work`, `- [ ] b #home` and `- [ ] c`, and `Work` is chosen
- **WHEN** the user Shift+clicks `Home` in "My contexts"
- **THEN** both entries are marked as chosen, and `a` and `b` are shown
- **WHEN** the user Shift+clicks `Work`
- **THEN** only `Home` is chosen

#### Scenario: Hide a context with Ctrl
- **GIVEN** the contexts `Work` and `Home`, and the tasks `- [ ] a #work`, `- [ ] b #home` and `- [ ] c`
- **WHEN** the user Ctrl+clicks `Work` in "My contexts"
- **THEN** its entry reads `-Work` in red, and `b` and `c` are shown
- **WHEN** the user Ctrl+clicks `Home`
- **THEN** both contexts are hidden and only `c` is shown

#### Scenario: Opposite replaced
- **GIVEN** `Work` is chosen
- **WHEN** the user Ctrl+clicks `Work`
- **THEN** `Work` is hidden and no longer chosen

#### Scenario: A plain click leaves one context
- **GIVEN** `Work` is chosen and `Home` is hidden
- **WHEN** the user clicks `Work`
- **THEN** only `Work` is chosen

#### Scenario: Subtask in a hidden context
- **GIVEN** the context `Work` with the tag `work`, and the task `- [ ] project` with the subtask `- [ ] step #work`
- **WHEN** `Work` is hidden
- **THEN** `project` is shown

#### Scenario: Several contexts kept after a restart
- **GIVEN** `Work` is chosen and "Unassigned" is hidden
- **WHEN** Obsidian restarts
- **THEN** the choice is the same

#### Scenario: Rename and delete with several contexts
- **GIVEN** `Work` is chosen and `Home` is hidden
- **WHEN** the user renames `Work` to `Job`, then deletes `Home`
- **THEN** only `Job` is chosen

### Requirement: Unassigned tasks

While at least one context exists, "My contexts" SHALL end with an entry "Unassigned" that shows the
number of open top-level tasks belonging to no context (hidden when zero). Clicking it SHALL choose
it in place of a context: every board, count and statistic then covers only the tasks that belong
to no context, as for a chosen context. Choosing a context replaces it and choosing it replaces a
chosen context; clicking it again or the `×` in the heading SHALL clear it. The choice SHALL be
saved. Its tooltip SHALL explain that it stands for the tasks in no context. "Unassigned" SHALL
have no menu and no `⋯` button. Deleting the last context while
"Unassigned" is chosen SHALL clear the choice.

#### Scenario: Unassigned entry
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] a #work`, `- [ ] b #home` and `- [ ] c`
- **THEN** "My contexts" ends with "Unassigned" showing 2

#### Scenario: No entry without contexts
- **GIVEN** no context is defined
- **THEN** "My contexts" shows no "Unassigned" entry

#### Scenario: Show unassigned tasks
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] a #work`, `- [ ] b #home` and `- [ ] c` in `Inbox`
- **WHEN** the user clicks "Unassigned" and shows "All"
- **THEN** "All" shows `b` and `c`, and "All" counts 2

#### Scenario: Switch between Unassigned and a context
- **GIVEN** "Unassigned" is chosen
- **WHEN** the user clicks `Work`
- **THEN** `Work` is chosen and "Unassigned" is not

#### Scenario: Unassigned kept after a restart
- **GIVEN** "Unassigned" is chosen
- **WHEN** Obsidian restarts
- **THEN** "Unassigned" is still chosen

#### Scenario: Deleting the last context
- **GIVEN** the only context `Work`, and "Unassigned" is chosen
- **WHEN** the user deletes `Work`
- **THEN** nothing is chosen and every task is shown

### Requirement: Context pills in All

While at least one context exists, the filter bar of "All" SHALL end with a separator followed by
one pill per context, in the order of "My contexts", and a pill "Unassigned", each with the icon
`shapes` before its name. Clicking a pill SHALL
choose only that context or "Unassigned", like a click on its sidebar entry; clicking the pill of a chosen or hidden one
SHALL take it out of the choice. The pills of the chosen ones SHALL be shown active, those of the hidden ones in red with a `-` before the icon. The pills SHALL NOT appear in
the Matrix layout of "All", in a single list or on other boards, which show only
the pill of the chosen context (see below), and "Remove all filters" SHALL leave the choice alone.

#### Scenario: Pills after the tags
- **GIVEN** the contexts `Work` and `Home`, in that order
- **WHEN** the user shows "All"
- **THEN** the filter bar ends with a separator and the pills `Work`, `Home` and `Unassigned`, each with the icon `shapes`

#### Scenario: Choose a context from its pill
- **GIVEN** the context `Work` with the tag `work`, and the tasks `- [ ] a #work` and `- [ ] b`
- **WHEN** the user clicks the pill `Work` in "All"
- **THEN** `Work` is chosen, its pill and its sidebar entry are active, and only `a` is shown

#### Scenario: Clear from the pill
- **GIVEN** "Unassigned" is chosen
- **WHEN** the user clicks the pill `Unassigned`
- **THEN** nothing is chosen

#### Scenario: Pills of several contexts
- **GIVEN** `Work` is chosen and `Home` is hidden
- **WHEN** the user clicks the pill `-Home` in "All"
- **THEN** `Work` is still chosen and `Home` is no longer hidden

#### Scenario: No pills without contexts or outside All
- **GIVEN** no context is defined, or a single list is shown while nothing is chosen
- **THEN** the filter bar shows no context pills

### Requirement: Pill of the chosen context

While a context or "Unassigned" is chosen, every filter bar without the context pills of "All" SHALL show
the choice as one removable pill with the icon `shapes` per chosen or hidden entry, such as `Work ×`, `-Home ×` or `Unassigned ×`, before the pills of the tag, list and goal filters: on the
boards whose bar shows only the active filters (such as "My day" and "My week"), whose bar SHALL then be shown even
without another filter, in "Statistics", in a single list and in the matrix. The pill SHALL have the tooltip
"Show all tasks (clear context)", or "Remove '-Home' filter" as one of several, and clicking it SHALL take only that entry out of the choice. "Memos", "Goals" and
"Activity", which the context does not narrow, SHALL NOT show it.

#### Scenario: Pill on a planning board
- **GIVEN** the context `Work` with the tag `work` is chosen, and the tasks `- [ ] a #work` and `- [ ] b` are due today
- **WHEN** "My day" is shown
- **THEN** the filter bar shows the pill `Work ×`, and only `a` is shown
- **WHEN** the user clicks the pill
- **THEN** nothing is chosen, `a` and `b` are shown and the filter bar is hidden

#### Scenario: Pill next to other filters
- **GIVEN** `Work` is chosen and "My week" is filtered to `#urgent`
- **THEN** the filter bar shows the pills `Work ×` and `#urgent ×`, in that order
- **WHEN** the user clicks `Work ×`
- **THEN** only the filter `#urgent` stays active

#### Scenario: Pill per context
- **GIVEN** `Work` is chosen and `Home` is hidden
- **WHEN** "My day" is shown
- **THEN** the filter bar shows the pills `Work ×` and `-Home ×`
- **WHEN** the user clicks `Work ×`
- **THEN** only `Home` is still hidden

#### Scenario: Pill for Unassigned
- **GIVEN** "Unassigned" is chosen
- **WHEN** "My month" is shown
- **THEN** the filter bar shows the pill `Unassigned ×`

#### Scenario: Pill in a single list, the matrix and Statistics
- **GIVEN** `Work` is chosen
- **WHEN** a single list, "Matrix", the Matrix layout of "All" or "Statistics" is shown
- **THEN** the filter bar shows the pill `Work ×` once, and no pill for another context

#### Scenario: No pill on boards the context does not narrow
- **GIVEN** `Work` is chosen
- **WHEN** "Memos", "Goals" or "Activity" is shown
- **THEN** no pill for the context is shown

### Requirement: Chosen context narrows every board

While a context is chosen, every board SHALL show only the top-level tasks in that context, in
addition to its own filters, the tag and list filters and the search; "Matches in other views"
SHALL only list tasks in the context. "Remove all filters" SHALL NOT clear the context. Memos SHALL
NOT be affected.

#### Scenario: Board shows only the context
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] report #work` and `- [ ] laundry #home` in `Inbox`
- **WHEN** the user chooses `Work` and shows "All"
- **THEN** "All" shows `report` and not `laundry`

#### Scenario: Together with a tag filter
- **GIVEN** the context `Work` with the tags `work` and `office` is chosen, and the tasks `- [ ] a #work #urgent`, `- [ ] b #office` and `- [ ] c #home #urgent`
- **WHEN** the user filters by `#urgent`
- **THEN** only `a` is shown

#### Scenario: Other matches stay in the context
- **GIVEN** the context `Work` with the tag `work` is chosen, and the tasks `- [ ] report #work` and `- [ ] report card #home` are not shown by the current board
- **WHEN** the user searches for `report`
- **THEN** "Matches in other views" lists `report` and not `report card`

#### Scenario: Remove all filters keeps the context
- **GIVEN** `Work` is chosen and the tag filter `#urgent` is active
- **WHEN** the user clicks "Remove all filters"
- **THEN** the tag filter is removed and `Work` is still chosen

### Requirement: Counts in a chosen context

While a context is chosen, the section counts, the list and list folder counts, the tag counts in
"Tags" and "My favorites" and the statistics SHALL count only tasks in that context. A tag count
SHALL count the open tasks and subtasks with the tag inside top-level tasks of the context. The
memo count SHALL stay the same.

#### Scenario: Section and list counts
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] a #work` in `Inbox` and `- [ ] b #home` in `Inbox`
- **WHEN** the user chooses `Work`
- **THEN** "All" and `Inbox` show 1

#### Scenario: Tag counts
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] a #work #call` and `- [ ] b #home #call`
- **WHEN** the user chooses `Work`
- **THEN** `#call` in "Tags" shows 1

#### Scenario: Statistics
- **GIVEN** the context `Work` with the tag `work`, and the open tasks `- [ ] a #work` and `- [ ] b #home`
- **WHEN** the user chooses `Work` and shows "Statistics"
- **THEN** the open tasks card shows 1

### Requirement: Reorder contexts

While the sort order is manual, contexts SHALL be reordered by dragging their entries in "My
contexts", and with "Move up" and "Move down" in their menu (see "Context menu"). A context dropped on
another SHALL take its place: before it when moved up, after it when moved down. While dragging,
a line SHALL show where the context will land. The order SHALL be saved and SHALL also apply to the
context pills in "All". "Unassigned" SHALL stay last and SHALL be neither draggable nor a drop target. For tasks dragged onto a context, see "Dropping tasks on a context".

#### Scenario: Move a context up
- **GIVEN** the contexts `Work`, `Home` and `Errands`, in that order
- **WHEN** the user drags `Errands` onto `Work`
- **THEN** the order becomes `Errands`, `Work`, `Home`, and stays so after Obsidian restarts

#### Scenario: Move a context down
- **GIVEN** the contexts `Work`, `Home` and `Errands`, in that order
- **WHEN** the user drags `Work` onto `Errands`
- **THEN** the order becomes `Home`, `Errands`, `Work`, also in the context pills of "All"

#### Scenario: Drop indicator
- **GIVEN** the contexts `Work`, `Home` and `Errands`, in that order
- **WHEN** the user drags `Errands` over `Work`, or `Work` over `Errands`
- **THEN** a line shows above `Work`, or below `Errands`, respectively

#### Scenario: Unassigned stays last
- **WHEN** the user drags a context onto "Unassigned"
- **THEN** nothing changes

### Requirement: Dropping tasks on a context

A context in "My contexts" SHALL take dropped tasks and batch selections, in every sort order, and SHALL be highlighted while a
task is dragged over it. The context's first tag SHALL be added to each dropped task that has none of the context's tags itself
(sub-tags as in "Tasks in a context"); the tasks, subtasks included, SHALL stay where they are, with the notice "Added #work to
1 task". Each task SHALL be judged by its own tags only: not by those of its subtasks, although they put it in the context, and
not by those of the task it belongs to. A subtask that is dragged itself or is part of the selection SHALL be treated like any
other task, also when the task it belongs to is selected too. Subtasks that only come along with their task SHALL NOT get the
tag. When no task changes, there SHALL be no notice and no undo step. Each drop SHALL be one undo step and SHALL
keep batch mode and the selection. A context without tags and "Unassigned" SHALL refuse a dragged task. A drop SHALL NOT change
the chosen context.

#### Scenario: Drop on a context
- **GIVEN** the context `Work` with the tags `work` and `office`, and the task `- [ ] a #home`
- **WHEN** the user drops `a` on `Work` in the sidebar
- **THEN** `Work` is highlighted until the drop, the task reads `- [ ] a #home #work`, the notice reads "Added #work to 1 task", and no context is chosen

#### Scenario: Task with a tag of the context
- **GIVEN** the context `Work` with the tags `work` (with sub-tags) and `office`, and the tasks `- [ ] a #office` and `- [ ] b #work/meetings`
- **WHEN** the user drops each of them on `Work`
- **THEN** nothing changes, and there is no notice and no undo step

#### Scenario: Task in the context through a subtask
- **GIVEN** the context `Work` (`#work`), and the task `- [ ] a` with the subtask `  - [ ] s #work`
- **WHEN** the user drops `a` on `Work`
- **THEN** `a` has `#work` too, and `s` is unchanged

#### Scenario: Subtask on a context
- **GIVEN** the context `Work` (`#work`), the task `- [ ] a #work` with the subtask `s`, and the task `- [ ] b` with the subtask `t`
- **WHEN** the user drops `s`, then `t`, on `Work`
- **THEN** both have `#work` and are still subtasks of `a` and `b`, and `a` and `b` are unchanged

#### Scenario: Selected task with a selected subtask
- **GIVEN** the context `Work` (`#work`), and batch mode with the task `- [ ] a` and its subtask `s` selected, but not its subtask `t`
- **WHEN** the user drops them on `Work`
- **THEN** `a` and `s` have `#work`, `t` is unchanged, the notice reads "Added #work to 2 tasks", and one undo removes both tags

#### Scenario: Selection on a context
- **GIVEN** the context `Work` with the tags `work` and `office`, and batch mode with `- [ ] a`, `- [ ] b #office` and `- [ ] c` selected
- **WHEN** the user drops them on `Work`
- **THEN** `a` and `c` have `#work`, `b` is unchanged, the notice reads "Added #work to 2 tasks", batch mode stays on with the three tasks selected, and one undo removes the added tags

#### Scenario: Contexts that refuse a task
- **GIVEN** the context `Empty` without tags
- **WHEN** the user drags a task over `Empty`, then over "Unassigned", and drops it there
- **THEN** neither is highlighted and the task is unchanged

### Requirement: Context sort order

While contexts exist, the heading of "My contexts" SHALL show a sort button right before its `+`
button. It SHALL show the current order and switch to the next one on a click: "Manual" (a down
arrow with an M; the order the contexts were created or dragged into) → "Alphabetically" (Lucide's
`arrow-down-a-z`; by name, case ignored, numbers in numeric order) → "Task count" (Lucide's
`arrow-down-1-0`; most open tasks first) → "Manual". Contexts with the same count SHALL keep their
manual order. Its tooltip SHALL name the current order and the next one. The order SHALL be saved,
SHALL also apply to the context pills in "All", and SHALL NOT change the manual order. Contexts
SHALL be draggable only in the manual order. "Unassigned" SHALL stay last.

#### Scenario: Cycle through the orders
- **GIVEN** the contexts `Work` (1 open task), `errands` (none) and `Home` (2 open tasks), in that order
- **WHEN** the user clicks the sort button once, twice and three times
- **THEN** "My contexts" shows `errands`, `Home`, `Work`, then `Home`, `Work`, `errands`, then again `Work`, `errands`, `Home`

#### Scenario: Sort button shows the order
- **GIVEN** contexts exist and the order is manual
- **THEN** the sort button shows the manual icon, and its tooltip says the order is manual and a click sorts by name

#### Scenario: Order kept after a restart and used by the pills
- **GIVEN** the order is "Alphabetically"
- **WHEN** Obsidian restarts and the user shows "All"
- **THEN** the contexts and the context pills are still ordered by name

#### Scenario: No dragging in a sorted order
- **GIVEN** the order is "Task count"
- **THEN** the contexts cannot be dragged, and dropping one on another changes nothing

#### Scenario: No sort button without contexts
- **GIVEN** no context is defined
- **THEN** the heading of "My contexts" shows only its `+` button

### Requirement: Context menu

Right-clicking a context or clicking its `⋯` button SHALL open a menu that starts with "New task" (see
"New task in a context") and a separator, followed by "Edit context", which opens the "Edit context" dialog, "Move up" and "Move down", which swap the context with the one above
or below it (offered only in the manual order, see "Context sort order"), and "Delete context", which asks for confirmation and then removes
the context. On phones and tablets "Show tasks in this context" and "Hide tasks in this context" SHALL come between
separators before "Delete context" (see sidebar "Show and hide in the menus on phones and tablets"). Deleting the only chosen context SHALL clear the choice. Deleting a context SHALL NOT change
any task.

#### Scenario: New task at the top
- **WHEN** the user right-clicks `Work`
- **THEN** the menu starts with "New task", followed by a separator and "Edit context"

#### Scenario: Edit from the menu
- **WHEN** the user right-clicks `Work` and chooses "Edit context"
- **THEN** the "Edit context" dialog opens with the name `Work` and its tags

#### Scenario: Move with the menu
- **GIVEN** the contexts `Work`, `Home` and `Errands`, in that order
- **WHEN** the user chooses "Move up" in the menu of `Errands`
- **THEN** the order becomes `Work`, `Errands`, `Home`
- **WHEN** the user chooses "Move down" in the menu of `Work`, then again
- **THEN** the order becomes `Errands`, `Home`, `Work`, and "Move down" once more changes nothing

#### Scenario: No move entries in a sorted order
- **GIVEN** the contexts are sorted alphabetically
- **THEN** the menu of a context offers "New task", "Edit context" and "Delete context" only

#### Scenario: Delete the chosen context
- **GIVEN** `Work` is chosen
- **WHEN** the user chooses "Delete context" on `Work` and confirms
- **THEN** `Work` is no longer listed, no context is chosen and the tasks tagged `#work` are unchanged
