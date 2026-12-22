## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: My lists

"My lists" SHALL show every list with its icon in its color, its name, the number of open top-level
tasks, a pin button and a `⋯` menu button (both shown on hover; a pinned entry always shows its pin).
Clicking a list SHALL show it; clicking its icon SHALL open "List appearance"; right-click or `⋯`
SHALL open the list menu. In the manual order (see "List and tag sort order") lists SHALL be
draggable to reorder them, and tasks dropped on a list SHALL move to it. The group header SHALL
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

#### Scenario: Icon opens List appearance
- **WHEN** the user clicks the icon of `Work` in "My lists"
- **THEN** "List appearance" opens for `Work`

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

"Tags" SHALL list every tag used by any task (at any depth) with the number of open tasks that have
it (hidden when zero), in the chosen order (see "List and tag sort order"), at first by that number,
highest first, and then by name, alphabetically; with no tags it SHALL show a hint on
how to add one. Each tag SHALL have a pin button and a `⋯` menu ("Pin to favorites" / "Unpin from
favorites").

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

### Requirement: Tag tree display

With tree display on, tags SHALL be nested by `/`; parent paths that are not used as
tags themselves SHALL be shown as collapsible group rows, and in each level tags without children
SHALL come before groups. The tags without children and the groups SHALL each follow the chosen
order of "Tags": by name, or by the open tasks of the tag or group, a group counting the open tasks
with any tag below it, each task once (then by name).

#### Scenario: Nested tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is on
- **THEN** a group row `project` is shown with `a` and `b` below it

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
