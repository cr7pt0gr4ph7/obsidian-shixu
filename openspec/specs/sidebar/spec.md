# sidebar Specification

## Purpose

Defines the left sidebar of the Quiet Tasks view: the section entries with their counts, "My
favorites", "My lists" and "Tags" groups with search, tree display and collapsing, and the
sidebar's width.

## Requirements

### Requirement: Sidebar header

The sidebar SHALL show the plugin's name with a `+` button that opens the "New task" dialog preset
with the shown list (or the list used last).

#### Scenario: Quick add from the sidebar
- **WHEN** the user clicks `+` next to the plugin's name
- **THEN** the "New task" dialog opens

#### Scenario: Preset with the shown list
- **GIVEN** the list `Home` is shown
- **WHEN** the user clicks `+` next to the plugin's name
- **THEN** the "New task" dialog opens with the list `Home`

#### Scenario: Preset with the last list
- **GIVEN** "Matrix" is shown and the user's previous new task went to `Errands`
- **WHEN** the user clicks `+` next to the plugin's name
- **THEN** the "New task" dialog opens with the list `Errands`

### Requirement: Section entries and counts

The sidebar SHALL list the sections under their group headings and mark the shown section.

#### Scenario: Switch section
- **WHEN** the user clicks "Matrix"
- **THEN** the matrix is shown and its entry is marked active

#### Scenario: Group headings
- **WHEN** the sidebar is shown
- **THEN** "All", "Matrix", "Schedule", "Unscheduled", "Recurring" and "Waiting for" are listed under Tasks, "Memos" under Notes, "My day", "My week" and "My month" under Planning, and "Statistics" and "Goals" under Insights

#### Scenario: Open Goals
- **WHEN** the user clicks "Goals"
- **THEN** the goals are shown and the entry "Goals" is marked active

### Requirement: Section counts

Entries
SHALL show a count badge (hidden when zero) of open top-level tasks: "All" — all open tasks;
"Matrix" — open important or urgent tasks; "Schedule" — open tasks on today or overdue with a time; "Unscheduled"
— open tasks with neither date, start date nor deadline; "My day" — open tasks on today or overdue, blocked and waiting ones included, shelved and day-off tasks not, the same number as in the heading of today's card;
"Recurring" — open repeating tasks; "Waiting for" — open waiting tasks, subtasks included (see `waiting-for`); "Memos" — the number of memos; "Goals" — the number of active
goals. "My week", "My month" and "Statistics" SHALL show no count.

#### Scenario: Count of My day
- **GIVEN** two open tasks dated today, one overdue open task and one completed task dated today
- **THEN** "My day" shows the badge 3

#### Scenario: Counts of the task sections
- **GIVEN** today is 2026-12-18 and the open top-level tasks `A` (important, no date), `B` (dated today at `⏰ 09:00`), `C` (`🔁 every week`, dated 2026-12-20) and `D` (start date 2026-12-22 only), and a completed task `E` without a date
- **THEN** "All" shows 4, "Matrix" 1, "Schedule" 1, "Unscheduled" 1 and "Recurring" 1

#### Scenario: Subtasks are not counted
- **GIVEN** an open task with two open subtasks
- **THEN** "All" counts it as 1

#### Scenario: Memo count
- **GIVEN** the memo folder holds 5 memos
- **THEN** "Memos" shows 5

#### Scenario: Zero hidden
- **GIVEN** no open task is recurring
- **THEN** "Recurring" shows no badge

#### Scenario: Sections without a count
- **THEN** "My week", "My month" and "Statistics" never show a badge

#### Scenario: Overdue tasks in the count of Schedule
- **GIVEN** automatic postponing is off, today is 2026-12-18 and the open tasks are `- [ ] late 📅 2026-12-16 ⏰ 09:00`, `- [ ] now 📅 2026-12-18 ⏰ 11:00` and `- [ ] untimed 📅 2026-12-16`
- **THEN** "Schedule" shows the badge 2

#### Scenario: My day counts blocked and waiting tasks
- **GIVEN** today is 2026-12-05, the list `Work` with the open tasks `- [ ] a 📅 2026-12-05 ^a1`, `- [ ] b 📅 2026-12-05 [blockedBy::[[Work#^a1]]]` and `- [ ] c 📅 2026-12-05 [waiting::[[Alice]]]`
- **THEN** "My day" shows the badge 3, also when a shelved and a day-off task are on today

#### Scenario: Count of Waiting for
- **GIVEN** the open task `- [ ] a [waiting::[[Alice]]]`, an open task `p` with the open subtask `  - [ ] s [waiting::Bob]` and the completed task `- [x] d [waiting::[[Alice]]] ✅ 2026-12-05`
- **THEN** "Waiting for" shows the badge 2

#### Scenario: Goal count
- **GIVEN** the goal folder holds 3 active goals, 1 reached goal and 1 dropped goal
- **THEN** "Goals" shows 3

#### Scenario: No active goal
- **GIVEN** every goal is reached or dropped
- **THEN** "Goals" shows no badge

#### Scenario: Deadline-only tasks in the counts
- **GIVEN** today is 2026-12-18 and the open top-level tasks `- [ ] a 🗓️ 2026-12-18`, `- [ ] b 🗓️ 2026-12-15` and `- [ ] c 🗓️ 2026-12-31`
- **THEN** "My day" shows 2 and "Unscheduled" shows no badge

### Requirement: My lists

"My lists" SHALL show every list with its icon in its color, its name, the number of open top-level
tasks, a pin button and a `⋯` menu button (both shown on hover; a pinned entry always shows its pin).
Clicking a list SHALL show it (with Shift or Ctrl held see "Filtering from the sidebar"); clicking its icon SHALL open "Edit list"; right-click or `⋯`
SHALL open the list menu. In the manual order (see "List and tag sort order") lists SHALL be
draggable to reorder them (not on touch devices, see mobile "Touch gestures"), and tasks dropped on a list SHALL move to it. The group header SHALL
have buttons for search, tree display, the sort order and "New list".

#### Scenario: Open a list
- **WHEN** the user clicks the list `Home`
- **THEN** the board shows the tasks of `Home` and the entry is marked active

#### Scenario: List entry
- **GIVEN** the red list `Work` with 3 open top-level tasks
- **THEN** its entry shows its icon in red, the name `Work` and 3
- **WHEN** the user hovers over the entry
- **THEN** a pin button and a `⋯` button are shown

#### Scenario: Pinned entry shows its pin
- **GIVEN** the list `Work` is pinned
- **THEN** its entry shows the pin also without hovering

#### Scenario: Icon opens Edit list
- **WHEN** the user clicks the icon of `Work` in "My lists"
- **THEN** "Edit list" opens for `Work`

#### Scenario: List menu
- **WHEN** the user right-clicks `Work` or clicks its `⋯` button
- **THEN** the list menu of `Work` opens

#### Scenario: Reorder lists
- **GIVEN** the lists `Inbox`, `Work` and `Home`, in the manual order
- **WHEN** the user drags `Home` onto `Inbox`
- **THEN** the order becomes `Home`, `Inbox`, `Work`, also in "All"

#### Scenario: Drop a task on a list
- **WHEN** the user drops a task of `Inbox` on `Home` in the sidebar
- **THEN** the task is moved to `Home`

#### Scenario: Group header buttons
- **THEN** the heading of "My lists" has a search button, a tree display button, a sort button and a "New list" button

### Requirement: List tree display

With tree display on (saved setting), lists SHALL be grouped by the subfolders in their names. In
each level lists SHALL come before folders; in the manual order folders SHALL be ordered by their
first list (see "List and tag sort order" for the other orders). A folder
row SHALL show the number of open tasks in it and below it, and clicking it SHALL collapse or expand
it for the session. Without tree display the full list names SHALL be shown in one flat list.

#### Scenario: Tree of nested lists
- **GIVEN** the lists `Inbox`, `Work/Projects` and `Work/Admin`
- **WHEN** tree display is on
- **THEN** `Inbox` is shown first, then the folder `Work` with `Projects` and `Admin` indented below it

#### Scenario: Folder order
- **GIVEN** the lists `B/x`, `A/y` and `C`, in this order, and the manual order
- **WHEN** tree display is on
- **THEN** `C` is shown first, then the folder `B`, then the folder `A`

#### Scenario: Folder count
- **GIVEN** the lists `Work/Projects` with 2 and `Work/Admin/Tax` with 1 open tasks
- **THEN** the folder row `Work` shows 3

#### Scenario: Collapse a folder
- **WHEN** the user clicks the folder row `Work`
- **THEN** its lists are hidden, and clicking again shows them

#### Scenario: Flat display
- **GIVEN** the lists `Inbox` and `Work/Projects`
- **WHEN** tree display is off
- **THEN** the entries `Inbox` and `Work/Projects` are shown in one flat list

#### Scenario: Tree display is saved
- **GIVEN** the user turned tree display on
- **WHEN** Obsidian restarts
- **THEN** the lists are still shown as a tree

### Requirement: Tags group

"Tags" SHALL list every tag used by any task (at any depth), once whatever its case (see "Tags in different cases"), except hidden ones (see "Hidden tags"), with the number of open tasks that have
it (hidden when zero), in the chosen order (see "List and tag sort order"), at first by that number,
highest first, and then by name, alphabetically; with no tags it SHALL show a hint on
how to add one. Each tag SHALL have a pin button and a `⋯` menu ("Pin to favorites" / "Unpin from
favorites"; on phones and tablets also "Show tasks with this tag" and "Hide tasks with this tag", see "Show and hide in the menus on phones and tablets").

#### Scenario: Tag counts
- **GIVEN** `#a` is used by two open tasks and `#b` only by a completed task
- **THEN** `a` is listed first with 2 and `b` without a badge

#### Scenario: Tags of subtasks
- **GIVEN** only an open subtask has the tag `#deep`
- **THEN** `deep` is listed in "Tags" with 1

#### Scenario: Order by count and name
- **GIVEN** `#b` and `#a` each have one open task and `#c` has two
- **THEN** the tags are listed as `c`, `a`, `b`

#### Scenario: No tags
- **GIVEN** no task has a tag
- **THEN** "Tags" shows the hint "No tags yet (type #tag in a task)"

#### Scenario: Pin a tag
- **WHEN** the user clicks the pin button of `#work`, or chooses "Pin to favorites" in its `⋯` menu
- **THEN** `work` is shown in "My favorites", and the menu then offers "Unpin from favorites"

### Requirement: Filtering from the sidebar

A click on a list or tag in the sidebar SHALL select only it: a list opens its page without a list filter, and a tag SHALL
replace the active tag, list and goal filters, or clear them while it is the only one. A Shift+click SHALL instead add the list or tag to the
active filters, and with Ctrl (Cmd on macOS) held a click and a Shift+click SHALL add it as a negative filter, which
hides its tasks; the same click again SHALL remove the filter, and either SHALL replace its opposite. The filters SHALL
combine as those from task rows do (see main-view "Filtering from a task row"): the tasks of any of the lists and with
all of the tags. Contexts SHALL behave the same (see contexts "Several and excluded contexts").

On the page of a list, a list added with Shift SHALL show "All", filtered to the list of the page and the
added one, and a list added with Ctrl SHALL show "All" without the tasks of that list. On "Memos", "Goals"
and "Activity", which the filters do not narrow, "All" SHALL be shown as well; every other board SHALL stay. On phones the
sidebar drawer SHALL close.

The entry of a list or tag filtered for SHALL be marked active, and that of a negative filter SHALL be shown in red with a `-`
before its name. While Ctrl or Cmd is held, the entry under the pointer SHALL be marked in red.

#### Scenario: Add a list with Shift
- **GIVEN** "All" is shown, filtered to the list `Work`
- **WHEN** the user Shift+clicks the list `Home` in the sidebar
- **THEN** "All" shows the tasks of `Work` and `Home`, and both entries are marked active

#### Scenario: Add a tag with Shift
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user Shift+clicks the tag `y` in the sidebar
- **THEN** only tasks tagged `#x` and `#y` are shown
- **WHEN** the user Shift+clicks `x`
- **THEN** only the filter `#y` stays active

#### Scenario: Hide with Ctrl
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user Ctrl+clicks the list `Work` and then the tag `y` in the sidebar
- **THEN** the filters `#x`, `-Work` and `-#y` are active, and the entries read `-Work` and `-y` in red

#### Scenario: Opposite replaced
- **GIVEN** the filter `-#x` is active
- **WHEN** the user Shift+clicks the tag `x` in the sidebar
- **THEN** the filter `#x` is active instead

#### Scenario: Add a list on the page of another
- **GIVEN** the page of the list `Work` is shown
- **WHEN** the user Shift+clicks the list `Home`
- **THEN** "All" is shown, filtered to `Work` and `Home`

#### Scenario: Hide a list on the page of another
- **GIVEN** the page of the list `Work` is shown
- **WHEN** the user Ctrl+clicks the list `Home`
- **THEN** "All" is shown with the tasks of every list but `Home`

#### Scenario: A click selects only one
- **GIVEN** "All" is filtered to `Work`, `Home` and `#x`
- **WHEN** the user clicks the tag `y` in the sidebar
- **THEN** only the filter `#y` is active
- **WHEN** the user Shift+clicks the list `Home` and then clicks the list `Work`
- **THEN** the page of `Work` is shown, and only the filter `#y` is active

#### Scenario: From a board without filters
- **GIVEN** "Memos" is shown
- **WHEN** the user Ctrl+clicks the tag `x` in the sidebar
- **THEN** "All" is shown without the tasks tagged `#x`

### Requirement: Show and hide in the menus on phones and tablets

On phones and tablets, which have no Shift and Ctrl keys, the menu of a list, tag or context in the sidebar SHALL offer
"Show tasks from this list" and "Hide tasks from this list" ("… with this tag", "… in this context"), set apart by
separators, as the last entries before "Delete list" or "Delete context". "Show …" SHALL do what a Shift+click on the
entry does and "Hide …" what a Ctrl+click does, and the one that is active SHALL be ticked. On computers, in "Unassigned", which has no menu, and in the
menus of a list outside the sidebar the entries SHALL NOT appear.

#### Scenario: End of a list's menu
- **GIVEN** a phone
- **WHEN** the user opens the menu of the list `Work` in the sidebar
- **THEN** it ends with a separator, "Show tasks from this list", "Hide tasks from this list", a separator and "Delete list"

#### Scenario: End of a context's menu
- **GIVEN** a phone
- **WHEN** the user opens the menu of the context `Work`
- **THEN** it ends with a separator, "Show tasks in this context", "Hide tasks in this context", a separator and "Delete context"

#### Scenario: Hide a tag from its menu
- **GIVEN** a phone and the tag `x`
- **WHEN** the user chooses "Hide tasks with this tag" in the menu of `x` in the sidebar
- **THEN** the filter `-#x` is active, the sidebar drawer is closed, and the entry is ticked in the menu
- **WHEN** the user chooses it again
- **THEN** no filter is active

#### Scenario: Not on computers
- **GIVEN** a computer
- **THEN** the menus of lists, tags and contexts in the sidebar have no "Show tasks …" and "Hide tasks …"

### Requirement: Tags in different cases

Tags that differ only in case, such as `#Work` and `#work`, SHALL be one tag, as in Obsidian: one entry with one number in
the sidebar, one filter, one figure in "Statistics", one suggestion and one pin in "My favorites". Shown for all tasks together,
the tag SHALL have the spelling used most in the tasks of all lists, completed ones and subtasks included; on a tie, the one that
comes first in the sidebar's list order and then in the file. Tags outside the task lists SHALL NOT count. Of nested tags each path SHALL be decided on
its own, with the tags below a path counting for it too. A task row SHALL show a tag as the task has it. The spelling of a tag a
task already has SHALL NOT be changed; a tag that is added by dropping a task or picking a suggestion SHALL get the shown spelling, a
typed one the spelling as typed. Removing a tag from a task SHALL remove each of its spellings there.

#### Scenario: One entry for two spellings
- **GIVEN** the open tasks `- [ ] a #Work`, `- [ ] b #work` and `- [ ] c #work`
- **THEN** "Tags" lists only `work`, with 3, and the row of `a` shows `#Work`

#### Scenario: Same number of uses
- **GIVEN** the tasks `- [ ] a #Work` and `- [ ] b #work`, in this order
- **THEN** "Tags" lists only `Work`, with 2

#### Scenario: Nested tags in different cases
- **GIVEN** the tasks `- [ ] a #Work/a`, `- [ ] b #work/b` and `- [ ] c #work/B`, and tree display is on
- **THEN** one group `work` is shown with the number 3, and below it `a` with 1 and `b` with 2

#### Scenario: Filter by a tag in different cases
- **GIVEN** the tasks `- [ ] a #Work`, `- [ ] b #work`, `- [ ] c #work` and `- [ ] d`
- **WHEN** the user clicks the tag `#Work` in the row of `a`
- **THEN** `a`, `b` and `c` are shown, `work` is marked in "Tags", and a click on it there clears the filter

#### Scenario: Drop on a tag in another case
- **GIVEN** the tasks `- [ ] a #Work`, `- [ ] b #work`, `- [ ] c #work` and `- [ ] d`
- **WHEN** the user drops `a`, then `d`, on `work` in the sidebar
- **THEN** `a` is unchanged and `d` has `#work`

#### Scenario: Favorite pinned in another case
- **GIVEN** `Work` and `work` are both pinned in the settings, and `#work` is the spelling used most
- **THEN** "My favorites" shows `work` once, and unpinning it removes both

### Requirement: Hidden tags

"Tags" SHALL leave out the tags hidden in the settings (see settings "Hidden tag settings"), in the flat and the tree display
and in its search. A hidden tag hides the tags nested below it only with "Include sub-tags"; case is ignored. The number of a
group row SHALL NOT count tasks for their hidden tags. When all tags are hidden, "Tags" SHALL say so. Hiding a tag changes no
task, and the tag SHALL stay in "My favorites", in the filter bar, in tag suggestions and in what filters and the search find.

#### Scenario: Tag hidden with its sub-tags
- **GIVEN** the tags `Work`, `Work/calls`, `worker` and `home`, and `#work` is hidden with "Include sub-tags" on
- **THEN** "Tags" lists `home` and `worker`

#### Scenario: Tag hidden without its sub-tags
- **GIVEN** the same tags, and `#work` is hidden with "Include sub-tags" off
- **THEN** "Tags" lists `home`, `Work/calls` and `worker`

#### Scenario: Number of a group with hidden tags
- **GIVEN** `#project/a` and `#project/b` each have one open task, and `#project/b` is hidden
- **WHEN** tree display is on
- **THEN** the group `project` shows 1 and only `a` below it

#### Scenario: All tags hidden
- **GIVEN** `#work` is the only tag, and it is hidden
- **THEN** "Tags" shows "All tags are hidden"

#### Scenario: Hidden favorite
- **GIVEN** `#work` is pinned to "My favorites" and hidden
- **THEN** "My favorites" shows it and "Tags" does not

### Requirement: Tag tree display

With tree display on, tags SHALL be nested by `/`; parent paths that are not used as
tags themselves SHALL be shown as collapsible group rows with the number of open tasks with any tag below them, each task
counted once (hidden when zero), and in each level tags without children
SHALL come before groups. The tags without children and the groups SHALL each follow the chosen
order of "Tags": by name, or by the open tasks of the tag or group, a group counting the open tasks
with any tag below it, each task once (then by name).

#### Scenario: Nested tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is on
- **THEN** a group row `project` is shown with `a` and `b` below it

#### Scenario: Number of a tag group
- **GIVEN** the open tasks `- [ ] one #project/a #project/b`, `- [ ] two #project/b` and `- [ ] three #home #home/garden`, and the completed task `- [x] four #project/a`
- **WHEN** tree display is on
- **THEN** the group `project`, which is not a tag itself, shows 2, `a` shows 1 and `b` shows 2, and `home`, which is a tag, keeps its own number 1

#### Scenario: Tags before groups
- **GIVEN** the tags `project/a`, `home` and `area/x`
- **WHEN** tree display is on
- **THEN** `home` is shown first, then the groups `area` and `project`

#### Scenario: Group order
- **GIVEN** `#area/x` has one open task, `#project/a` has two, and the order is "Task count"
- **WHEN** tree display is on
- **THEN** the group `project` is shown before the group `area`

#### Scenario: Collapse a tag group
- **GIVEN** tree display is on and the tags `project/a` and `project/b`
- **WHEN** the user clicks the group row `project`
- **THEN** `a` and `b` are hidden, and clicking again shows them

#### Scenario: Flat tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is off
- **THEN** `project/a` and `project/b` are listed without a group row

### Requirement: List and tag sort order

The headings of "My lists" and "Tags" SHALL each have a sort button after the tree display button
that shows the current order and switches to the next one on a click, like the one of "My
contexts". "My lists" SHALL cycle "Manual" (the order the lists were dragged into) →
"Alphabetically" → "Task count" → "Manual"; "Tags" SHALL switch between "Alphabetically" and "Task
count". "Alphabetically" SHALL order by name, case ignored, numbers in numeric order; "Task count"
SHALL put the most open tasks first, lists with the same count keeping their manual order and tags
with the same count going by name. Its tooltip SHALL name the current order and the next one. Both
orders SHALL be saved; "My lists" SHALL start in the manual order and "Tags" in "Task count". A
sorted "My lists" SHALL NOT change the manual order, which "All" keeps using, and lists SHALL be
draggable only in the manual order; tasks can still be dropped on them.

In tree display lists SHALL still come before folders and tags without children before groups, and
each part SHALL be sorted by the chosen order: folders and groups by their own name, or by the open
tasks at or below them. A task with several tags below one group SHALL count once for that group.

#### Scenario: Cycle through the list orders
- **GIVEN** the lists `Work` (1 open task), `errands` (none) and `Home` (2 open tasks), in that order
- **WHEN** the user clicks the sort button of "My lists" once, twice and three times
- **THEN** "My lists" shows `errands`, `Home`, `Work`, then `Home`, `Work`, `errands`, then again `Work`, `errands`, `Home`

#### Scenario: Switch the tag order
- **GIVEN** `#b` and `#a` each have one open task and `#c` has two
- **THEN** "Tags" shows `c`, `a`, `b` and its sort button says the order is by task count
- **WHEN** the user clicks the sort button of "Tags"
- **THEN** "Tags" shows `a`, `b`, `c`, and a second click shows `c`, `a`, `b` again

#### Scenario: Orders kept after a restart
- **GIVEN** "My lists" is sorted alphabetically and "Tags" by name
- **WHEN** Obsidian restarts
- **THEN** both groups are still sorted by name

#### Scenario: No list dragging in a sorted order
- **GIVEN** "My lists" is sorted by task count
- **THEN** the lists cannot be dragged, and dropping one on another changes nothing
- **WHEN** the user drops a task on a list
- **THEN** the task is moved to it

#### Scenario: Folders by task count
- **GIVEN** tree display is on, "My lists" is sorted by task count and the lists `A/x` (1 open task), `B/y` (1), `B/z` (1) and `C` (none)
- **THEN** `C` is shown first, then the folder `B`, then the folder `A`

#### Scenario: Folders by name
- **GIVEN** tree display is on, "My lists" is sorted alphabetically and the lists `b/x`, `A/y`, `c` and `B`, in this order
- **THEN** the order is `B`, `c`, then the folder `A`, then the folder `b`

#### Scenario: Tag groups count each task once
- **GIVEN** tree display is on, "Tags" is sorted by task count, and the open tasks `t1 #area/x #area/y`, `t2 #area/x`, `t3 #project/a`, `t4 #project/b` and `t5 #project/a`
- **THEN** the group `project` (3 tasks) is shown before the group `area` (2 tasks)

### Requirement: Group heading menus

Right-clicking the heading of "My contexts", "My lists" or "Tags", or long-pressing it on a touch
device, SHALL open a menu and SHALL NOT collapse or expand the group. It SHALL offer, in this order:
"New context" ("My contexts") or "New list" ("My lists"); below the header "Sort mode" the orders of
the group (see "List and tag sort order" and contexts "Context sort order"), the current one
ticked; and, for "My lists" and "Tags", "View as tree", ticked while the tree display is on. Choosing
an order SHALL apply and save it like the sort button does. While no context exists, the menu of "My
contexts" SHALL offer only "New context". The headings SHALL keep their buttons and, as these cover
every entry, have no `⋯` button.

#### Scenario: Menu of My lists
- **GIVEN** "My lists" is in the manual order and shown flat
- **WHEN** the user right-clicks its heading
- **THEN** the menu offers "New list", then below the header "Sort mode" the entries "Manual" (ticked), "Alphabetically" and "Task count", then "View as tree" (not ticked)

#### Scenario: Choose an order
- **WHEN** the user right-clicks the heading of "My lists" and chooses "Task count"
- **THEN** the lists are sorted by task count, the order is saved and the sort button shows it

#### Scenario: Menu of Tags
- **WHEN** the user right-clicks the heading "Tags"
- **THEN** the menu starts with the header "Sort mode", followed by "Alphabetically", "Task count" (ticked) and "View as tree"
- **WHEN** the user chooses "View as tree"
- **THEN** the tags are shown as a tree, and the entry is ticked when the menu is opened again

#### Scenario: Menu of My contexts
- **GIVEN** at least one context exists
- **WHEN** the user right-clicks the heading of "My contexts"
- **THEN** the menu offers "New context" and, below the header "Sort mode", "Manual", "Alphabetically" and "Task count"

#### Scenario: Menu without contexts
- **GIVEN** no context is defined
- **WHEN** the user right-clicks the heading of "My contexts"
- **THEN** the menu offers only "New context"

#### Scenario: Long press on a heading
- **GIVEN** a touch device
- **WHEN** the user holds the heading of "My lists" for 500 ms
- **THEN** its menu opens and the group stays expanded

### Requirement: Folder menu

In tree display, right-clicking a folder in "My lists", clicking its `⋯` button, which takes the place of the count while the
row is hovered or has the focus, or long-pressing it on a touch device, SHALL open a menu and SHALL NOT collapse or
expand the folder. It SHALL offer "Add list" and, after a separator, "Move folder" (see task-lists "Moving folders") and
"Rename folder" (see task-lists "Renaming folders"). "Move folder" SHALL be left out while there is nowhere to move the
folder to. Last, after another separator, it SHALL offer "Delete folder" (see task-lists "Deleting folders").

"Add list" SHALL open the "New list" dialog (see task-lists "Creating lists"), whose title names the folder. The typed name
SHALL be taken relative to the folder. The new list SHALL then be in sight in the sidebar, with the folder expanded.

#### Scenario: Menu entries
- **GIVEN** the list `Work/Plan`, no other folder, and tree display
- **WHEN** the user right-clicks the folder `Work`, or clicks its `⋯` button
- **THEN** the menu offers "Add list", "Rename folder" and "Delete folder", and the folder stays expanded

#### Scenario: Add a list
- **GIVEN** the folder `Work` is collapsed
- **WHEN** the user chooses "Add list" in its menu and enters `Ideas` in the dialog `New list in "Work"`
- **THEN** `Work/Ideas.md` exists with the heading `# Ideas`, and `Ideas` is shown in the expanded folder

#### Scenario: Add a list whose name is taken
- **GIVEN** the lists `Plan` and `Work/Plan`
- **WHEN** the user adds the list `Plan` in the folder `Work`
- **THEN** a notice says that `Work/Plan` already exists, and no file is changed

### Requirement: My favorites

"My favorites" SHALL show the pinned lists that still exist, then the pinned tags that are still in
use, each in the order they were pinned or dragged to (see "Reordering favorites") and behaving like the entries in "My lists" and "Tags". With nothing pinned
it SHALL show a hint.

#### Scenario: Pinned tag no longer in use
- **GIVEN** the tag `old` is pinned
- **WHEN** no task has `#old` anymore
- **THEN** `old` is not shown in "My favorites" but stays pinned

#### Scenario: Lists before tags
- **GIVEN** the user pinned `#urgent`, then the list `Home`, then the list `Work`
- **THEN** "My favorites" shows `Home`, `Work`, then `urgent`

#### Scenario: Favorite entries behave like the originals
- **GIVEN** the list `Home` is pinned
- **WHEN** the user clicks `Home` in "My favorites"
- **THEN** the list `Home` is shown

#### Scenario: Deleted list
- **GIVEN** the list `Old` is pinned
- **WHEN** the list `Old` is deleted
- **THEN** `Old` is not shown in "My favorites"

#### Scenario: Nothing pinned
- **GIVEN** nothing is pinned
- **THEN** "My favorites" shows the hint "Nothing pinned yet (right-click a list or tag → Pin to favorites)"

### Requirement: Reordering favorites

On devices with a fine pointer, the entries of "My favorites" SHALL be draggable onto each other to change the order
of the favorites, which is saved: a list among the pinned lists, a tag among the pinned tags. A line SHALL show the
place: above the entry under the pointer when the favorite moves up, below it when it moves down. Lists stay above tags,
so an entry of the other kind SHALL refuse the drop. The drag SHALL NOT change the order of "My lists", and "My lists" and
the board SHALL NOT take a dragged favorite.

#### Scenario: Drag a favorite
- **GIVEN** "My favorites" with the lists C, A, B and the tags y, x, and "My lists" with A, B, C
- **WHEN** the user drags C onto A, B onto A, and x onto y in "My favorites"
- **THEN** a line is shown below A for the first drop, "My favorites" shows B, A, C, x, y, and "My lists" still shows A, B, C

#### Scenario: Lists and tags stay apart
- **WHEN** the user drags the favorite list C over a favorite tag, over the list A in "My lists" or over a list section of the board
- **THEN** nothing is marked, and dropping it there changes nothing

### Requirement: Dropping tasks on tags and My day

Besides the lists (see task-lists) and the contexts (see contexts "Dropping tasks on a context"), the sidebar SHALL take dropped tasks and batch selections on its tags, in "Tags" and in
"My favorites", and on "My day", each highlighted while a task is dragged over it. A tag SHALL be added to the
tasks, subtasks included, which stay where they are, with the notice "Added #work to 1 task"; a task that has exactly this tag itself (case ignored)
SHALL stay unchanged, whatever nested tags it has and whatever tags its subtasks or the task it belongs to have. Of a selection, a
subtask SHALL get the tag also when the task it belongs to is selected too; subtasks that only come along with their task SHALL
NOT get it. "My day" SHALL move the tasks to today as a drop on today's card does, a subtask as a top-level task,
without giving them a place in its order. Each drop SHALL be one undo step and SHALL keep batch mode and the selection. The other
sections SHALL refuse a dragged task.

#### Scenario: Drop on a tag
- **GIVEN** the task `a` with the subtask `s`, and the tag `work` in use
- **WHEN** the user drops `a`, then `s`, on `work` in the sidebar
- **THEN** both have `#work`, `s` is still a subtask of `a`, and a notice "Added #work to 1 task" is shown each time

#### Scenario: Selection on a tag
- **GIVEN** batch mode with three tasks selected, one of them with `#work`
- **WHEN** the user drops them on `work`
- **THEN** all have `#work`, the notice reads "Added #work to 2 tasks", batch mode stays on with the three tasks selected, and one undo removes the added tags

#### Scenario: Selected task with a selected subtask on a tag
- **GIVEN** batch mode with the task `- [ ] a #work` and its subtask `s` selected, but not its subtask `t`
- **WHEN** the user drops them on `work`
- **THEN** `s` has `#work`, `a` and `t` are unchanged, and the notice reads "Added #work to 1 task"

#### Scenario: Nested tag on its parent tag
- **GIVEN** the task `- [ ] a #work/meetings`
- **WHEN** the user drops `a` on `work`
- **THEN** the task reads `- [ ] a #work/meetings #work`

#### Scenario: Drop on My day
- **GIVEN** the task `a 📅 2026-12-09` with the subtask `s`, today being 2026-12-05
- **WHEN** the user drops `s`, then `a`, on "My day" in the sidebar
- **THEN** `s` is a top-level task after `a`, both are due 2026-12-05, and the notice reads "Rescheduled to Today"

### Requirement: Collapsible groups

Clicking the heading of "My favorites", "My lists" or "Tags" SHALL collapse or expand the group; the
state SHALL be saved in the settings.

#### Scenario: Collapse tags
- **WHEN** the user clicks the "Tags" heading
- **THEN** the tags are hidden, also after restarting Obsidian

#### Scenario: Expand again
- **GIVEN** "My lists" is collapsed
- **WHEN** the user clicks the "My lists" heading
- **THEN** the lists are shown again

#### Scenario: Collapse favorites
- **WHEN** the user clicks the "My favorites" heading
- **THEN** the favorites are hidden

### Requirement: Expanding groups while dragging

Holding a drag over the heading of a collapsed group for 0.7 seconds SHALL expand the group, and holding it over the
heading of an expanded group for 1.5 seconds SHALL collapse it. Holding a drag over the entries of a group SHALL NOT
collapse it. A group SHALL change at most once until the pointer has left its heading and entries. The new state SHALL be
saved as after a click on the heading, and SHALL stay when the pointer leaves the group and when the drag ends.

Only a group with entries that can take what is dragged SHALL react: "My favorites", "My lists" and "Tags" to tasks ("My
lists" not to a single subtask, "My favorites" to it only with a pinned tag), "My lists" in the manual order to a list,
"My favorites" to one of its entries, and "My contexts" to a context.

#### Scenario: Expand by holding a task
- **GIVEN** "My lists" is collapsed
- **WHEN** the user drags a task over the "My lists" heading and holds it there for 0.7 seconds
- **THEN** the lists are shown, and the task can be dropped on one of them

#### Scenario: Passing over a heading
- **GIVEN** "My lists" is collapsed
- **WHEN** the user drags a task over the "My lists" heading and leaves it before 0.7 seconds have passed
- **THEN** "My lists" stays collapsed

#### Scenario: Collapse by holding a task
- **GIVEN** "My lists" is expanded
- **WHEN** the user holds a dragged task over the "My lists" heading for 1.5 seconds
- **THEN** the lists are hidden

#### Scenario: One change per visit
- **GIVEN** holding a dragged task over the "My lists" heading has just expanded the group
- **WHEN** the user goes on holding it there, or moves it over the lists and back to the heading
- **THEN** "My lists" stays expanded; it collapses only if the pointer leaves the group, comes back and is held over the heading for 1.5 seconds

#### Scenario: Holding over the entries
- **GIVEN** "My lists" is expanded
- **WHEN** the user holds a dragged task over one of the lists for longer than 1.5 seconds
- **THEN** "My lists" stays expanded

#### Scenario: State after the drag
- **GIVEN** "Tags" is collapsed and "My lists" is expanded
- **WHEN** one drag held over both headings has expanded "Tags" and collapsed "My lists", and ends with a drop or is cancelled
- **THEN** "Tags" stays expanded and "My lists" collapsed, also after restarting Obsidian

#### Scenario: Groups that can't take the drag
- **GIVEN** all groups are collapsed
- **WHEN** the user holds a dragged task over the "My contexts" heading, or a dragged subtask over the "My lists" heading
- **THEN** the group stays collapsed

### Requirement: Sidebar by keyboard

Every visible entry of the sidebar SHALL take the keyboard focus: the sections, the headings of the
collapsible groups, contexts and "Unassigned", lists, folders, tags and tag groups. Tab SHALL reach
them in the order shown, each followed by its buttons. While the focus is in the sidebar and not in a
search box, `↓` and `↑` SHALL move it to the next and previous entry and stop at the last and first one,
instead of selecting tasks. Enter SHALL do what a click on the entry does; Space SHALL expand or
collapse an entry that can be, and otherwise do the same as Enter. The focused entry SHALL be marked
(see main-view "Visible keyboard focus") and show its pin and `⋯` buttons. Entries that open something
SHALL be announced as links and say which one is current, entries that only expand as buttons, and
those that expand SHALL say whether they are expanded. A click on an entry SHALL leave the focus on the
view, so that the view's shortcuts keep acting on its tasks. The entries of the closed drawer SHALL NOT
take the focus.

#### Scenario: Move and open with the keys
- **GIVEN** the focus is on the section "All" in the sidebar
- **WHEN** the user presses `↓` until the list `Work` has the focus, and then Enter
- **THEN** the list `Work` is shown, no task was selected, and `Work` still has the focus

#### Scenario: Ends of the sidebar
- **GIVEN** the last entry of the sidebar has the focus
- **WHEN** the user presses `↓`
- **THEN** it keeps the focus and no task is selected

#### Scenario: Tag with tags below it
- **GIVEN** the tag tree shows the collapsed tag `work` with `work/meetings` below it
- **WHEN** the user focuses `work` and presses Space
- **THEN** it is expanded and no tag filter is set
- **WHEN** the user presses Enter
- **THEN** the board is filtered by `#work`, and `work` stays expanded

#### Scenario: Folder and heading
- **GIVEN** the list tree shows the folder `Work`
- **WHEN** the user focuses it and presses Enter, and then Space
- **THEN** the folder is collapsed and then expanded again
- **WHEN** the user moves on to the heading "Tags" and presses Space
- **THEN** the tags are hidden

#### Scenario: Context
- **WHEN** the user focuses the context `Work` and presses Space
- **THEN** the context is chosen

#### Scenario: Buttons of an entry
- **GIVEN** the focus is on the `⋯` button of the list `Work`
- **WHEN** the user presses Enter
- **THEN** the list menu opens and the list is not shown

#### Scenario: Click keeps the shortcuts
- **GIVEN** the user clicked the list `Work` in the sidebar
- **WHEN** the user presses `↓`
- **THEN** the first task of `Work` is selected

#### Scenario: Closed drawer
- **GIVEN** a phone with the sidebar's drawer closed
- **WHEN** the user moves through the view with Tab
- **THEN** no entry of the sidebar takes the focus

### Requirement: Sidebar search

The search buttons of "My lists" and "Tags" SHALL open a filter box below the group heading (expanding
a collapsed group); typing SHALL filter the entries by name, case-insensitively, without losing focus.
The search of "My lists" SHALL also show the lists that the same text finds as a search of the tasks (see main-view
"Matching lists").

#### Scenario: Filter lists
- **WHEN** the user opens the list search and types `pro`
- **THEN** only lists whose name contains "pro" are shown

#### Scenario: Filter lists with a search query
- **GIVEN** the lists `Work`, `Home` and `Garden`
- **WHEN** the user opens the list search and types `work OR home`
- **THEN** only `Work` and `Home` are shown

#### Scenario: Search in a collapsed group
- **GIVEN** "Tags" is collapsed
- **WHEN** the user clicks the search button of "Tags"
- **THEN** "Tags" is expanded and a filter box is shown below its heading

#### Scenario: Case-insensitive filter keeps focus
- **WHEN** the user types `WOR` in the tag search
- **THEN** only tags whose name contains "wor" are shown and the filter box keeps focus

### Requirement: Sidebar search results

In tree display, matching entries SHALL be shown at their place in the tree with their parents, with
all folders and tag groups expanded. With no match, a "No matching lists" / "No matching tags" row of
the same height as an entry SHALL be shown. Escape or the search button SHALL close the box and clear
the filter.

#### Scenario: No match
- **WHEN** the user types a name no list has
- **THEN** a "No matching lists" row is shown

#### Scenario: Matches in the tree
- **GIVEN** tree display is on, the folder `Work` is collapsed and contains the list `Work/Projects`
- **WHEN** the user searches the lists for `proj`
- **THEN** the folder `Work` is shown expanded with `Projects` below it

#### Scenario: Matching tags in the tree
- **GIVEN** tree display is on and the tags `project/alpha` and `project/beta`
- **WHEN** the user searches the tags for `alp`
- **THEN** the group `project` is shown expanded with only `alpha` below it

#### Scenario: No matching tags
- **WHEN** the user types a name no tag has
- **THEN** a "No matching tags" row of the same height as a tag entry is shown

#### Scenario: Close the search
- **GIVEN** the list search holds `pro`
- **WHEN** the user presses Escape in the box or clicks the search button
- **THEN** the box closes and all lists are shown again

### Requirement: Stable position when favorites change

When pinning or unpinning changes the height of "My favorites" while the sidebar is scrolled, the
entry that was clicked SHALL stay at the same place on screen.

#### Scenario: Pin from far down the list
- **GIVEN** the sidebar is scrolled down to a list
- **WHEN** the user pins it
- **THEN** the list's entry does not jump on screen although "My favorites" grew

#### Scenario: Unpin from far down the list
- **GIVEN** the sidebar is scrolled down to a pinned list
- **WHEN** the user unpins it
- **THEN** the list's entry does not jump on screen although "My favorites" shrank

### Requirement: Opened list in sight

When a list is opened from outside the sidebar, with "Open list" in the menu of a list name (see task-rows "List name menu",
also in the Today panel), a link, a script or the notice of a new task, the sidebar SHALL scroll so that the entry of the
list is in sight, not covered by the row of buttons at the bottom. It SHALL NOT scroll if an entry of the list, in "My
favorites" or "My lists", is in sight already. Otherwise it SHALL show the entry in "My lists", or the one in "My favorites" if "My
lists" does not show the list. If neither shows it, "My lists" and, in tree display, the folders around the list SHALL be
expanded first; other folders stay as they are. The sidebar search SHALL stay as it is, also if it leaves the list out, and a hidden sidebar or
closed drawer SHALL stay hidden or closed, with nothing expanded in it.

#### Scenario: Open a list further down
- **GIVEN** the sidebar is scrolled to the top, and the entry of `Work` is below its visible part
- **WHEN** the user chooses "Open list" in the menu of the list name `Work` in a task row
- **THEN** the page of `Work` opens, and the sidebar is scrolled so that the entry of `Work` is visible and marked active

#### Scenario: Entry already in sight
- **GIVEN** the entry of `Work` is visible in "My favorites" and its entry in "My lists" is not
- **WHEN** the user chooses "Open list" in the menu of the list name `Work`
- **THEN** the sidebar does not scroll

#### Scenario: Collapsed lists
- **GIVEN** "My lists" is collapsed
- **WHEN** the user chooses "Open list" in the menu of the list name `Work`
- **THEN** the page of `Work` opens, "My lists" is expanded and the entry of `Work` is visible

#### Scenario: Collapsed folders
- **GIVEN** "My lists" is shown as a tree, and the folders `Area`, `Area/Deep` and `Other` are collapsed
- **WHEN** the user chooses "Open list" in the menu of the list name `Area/Deep/Work`
- **THEN** `Area` and `Area/Deep` are expanded and the entry of the list is visible, while `Other` stays collapsed

#### Scenario: List left out by the search
- **GIVEN** the search of "My lists" holds `home`
- **WHEN** the user chooses "Open list" in the menu of the list name `Work`
- **THEN** the page of `Work` opens, and the search and the sidebar stay as they are

### Requirement: Resizable sidebar

Dragging the sidebar's right border SHALL resize it between 150 and 480 pixels; the width SHALL be
saved in the settings, and double-clicking the border SHALL restore the default width of 196 pixels.

#### Scenario: Reset the width
- **WHEN** the user double-clicks the sidebar border
- **THEN** the sidebar is 196 pixels wide

#### Scenario: Resize within limits
- **WHEN** the user drags the sidebar border to 100 pixels, then to 600 pixels
- **THEN** the sidebar is 150 pixels wide, then 480 pixels wide

#### Scenario: Width is saved
- **GIVEN** the user resized the sidebar to 260 pixels
- **WHEN** Obsidian restarts
- **THEN** the sidebar is 260 pixels wide

### Requirement: Names cut off in the sidebar

An entry of "My lists", "Tags" or "My favorites" whose name doesn't fit its row SHALL show the full
name in a tooltip. In tree display an entry below a folder or tag group SHALL show its full path, e.g.
`#project/a`, whether or not its name is cut off. A group row whose name fits SHALL have no tooltip.

#### Scenario: Long list name
- **GIVEN** a list whose name is cut off in the sidebar
- **WHEN** the user points at it
- **THEN** a tooltip shows the full name
- **WHEN** the user points at a list whose name fits
- **THEN** no tooltip is shown

#### Scenario: Tag group without a tag of its own
- **GIVEN** tree display is on and the tag `project/a`, but no tag `project`
- **THEN** `a` has the tooltip "#project/a" and the group row `project` has none

### Requirement: Settings button

A gear button at the bottom of the sidebar, always visible, SHALL open Obsidian's settings on the
plugin's tab.

#### Scenario: Open the settings
- **WHEN** the user clicks the gear button
- **THEN** the Quiet Tasks settings tab opens

#### Scenario: Always visible
- **GIVEN** the sidebar is scrolled to the end of a long list of tags
- **THEN** the gear button is still visible at the bottom of the sidebar

### Requirement: Hiding the sidebar

In the desktop layout the command "Toggle sidebar" SHALL hide the sidebar, giving its width to the
board, and show it again. While the sidebar is hidden, a narrow handle at the left edge of the view
with the tooltip "Show sidebar" SHALL show it again when clicked. The plugin SHALL remember whether
the sidebar is hidden across restarts. In the phone layout the command SHALL instead open or close
the sidebar drawer, and the remembered state SHALL have no effect.

#### Scenario: Hide and show on desktop
- **GIVEN** the Quiet Tasks view is the active tab in the desktop layout
- **WHEN** the user runs "Toggle sidebar"
- **THEN** the sidebar is hidden and the board uses the full width
- **WHEN** the user runs "Toggle sidebar" again
- **THEN** the sidebar is shown with its previous width

#### Scenario: Show from the edge handle
- **GIVEN** the sidebar is hidden
- **WHEN** the user clicks the handle at the left edge of the view
- **THEN** the sidebar is shown

#### Scenario: Remembered
- **GIVEN** the user hid the sidebar
- **WHEN** Obsidian restarts and the user opens the view
- **THEN** the sidebar is hidden

#### Scenario: Phone layout
- **GIVEN** the view is 400 pixels wide and the sidebar drawer is closed
- **WHEN** the user runs "Toggle sidebar"
- **THEN** the drawer opens
- **WHEN** the user runs "Toggle sidebar" again
- **THEN** the drawer closes

#### Scenario: Hidden state does not affect the phone layout
- **GIVEN** the user hid the sidebar in the desktop layout
- **WHEN** the view becomes 400 pixels wide
- **THEN** the phone header's menu button opens the drawer as usual and no edge handle is shown
