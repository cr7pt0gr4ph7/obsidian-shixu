# sidebar Specification

## Purpose

Defines the left sidebar of the Shixu view: the section entries with their counts, "My
favorites", "My lists" and "Tags" groups with search, tree display and collapsing, and the
sidebar's width.

## Requirements

### Requirement: Sidebar header

The sidebar SHALL show the plugin's name with a `+` button that opens the "New task" dialog preset
with the shown list (or the list used last).

#### Scenario: Quick add from the sidebar
- **WHEN** the user clicks `+` next to the plugin's name
- **THEN** the "New task" dialog opens

### Requirement: Section entries and counts

The sidebar SHALL list the sections under their group headings and mark the shown section.

#### Scenario: Switch section
- **WHEN** the user clicks "Matrix"
- **THEN** the matrix is shown and its entry is marked active

### Requirement: Section counts

Entries
SHALL show a count badge (hidden when zero) of open top-level tasks: "All" — all open tasks;
"Matrix" — open important or urgent tasks; "Schedule" — open tasks on today with a time; "Unscheduled"
— open tasks with neither date nor start date; "My day" — open tasks on today or overdue;
"Recurring" — open repeating tasks; "Memos" — the number of memos. "My week", "My month" and
"Statistics" SHALL show no count.

#### Scenario: Count of My day
- **GIVEN** two open tasks dated today, one overdue open task and one completed task dated today
- **THEN** "My day" shows the badge 3

### Requirement: My lists

"My lists" SHALL show every list with its icon in its color, its name, the number of open top-level
tasks, a pin button and a `⋯` menu button (both shown on hover; a pinned entry always shows its pin).
Clicking a list SHALL show it; clicking its icon SHALL open "List appearance"; right-click or `⋯`
SHALL open the list menu. Lists SHALL be draggable to reorder them, and tasks dropped on a list
SHALL move to it. The group header SHALL have buttons for search, tree display and "New list".

#### Scenario: Open a list
- **WHEN** the user clicks the list `Home`
- **THEN** the board shows the tasks of `Home` and the entry is marked active

### Requirement: List tree display

With tree display on (saved setting), lists SHALL be grouped by the subfolders in their names. In
each level lists SHALL come before folders; folders SHALL be ordered by their first list. A folder
row SHALL show the number of open tasks in it and below it, and clicking it SHALL collapse or expand
it for the session. Without tree display the full list names SHALL be shown in one flat list.

#### Scenario: Tree of nested lists
- **GIVEN** the lists `Inbox`, `Work/Projects` and `Work/Admin`
- **WHEN** tree display is on
- **THEN** `Inbox` is shown first, then the folder `Work` with `Projects` and `Admin` indented below it

### Requirement: Tags group

"Tags" SHALL list every tag used by any task (at any depth) with the number of open tasks that have
it (hidden when zero), sorted by that number and then by name; with no tags it SHALL show a hint on
how to add one. Each tag SHALL have a pin button and a `⋯` menu ("Pin to favorites" / "Unpin from
favorites").

#### Scenario: Tag counts
- **GIVEN** `#a` is used by two open tasks and `#b` only by a completed task
- **THEN** `a` is listed first with 2 and `b` without a badge

### Requirement: Tag tree display

With tree display on, tags SHALL be nested by `/`; parent paths that are not used as
tags themselves SHALL be shown as collapsible group rows, and in each level tags without children
SHALL come before groups.

#### Scenario: Nested tags
- **GIVEN** the tags `project/a` and `project/b`
- **WHEN** tree display is on
- **THEN** a group row `project` is shown with `a` and `b` below it

### Requirement: My favorites

"My favorites" SHALL show the pinned lists that still exist, then the pinned tags that are still in
use, each in pin order and behaving like the entries in "My lists" and "Tags". With nothing pinned
it SHALL show a hint.

#### Scenario: Pinned tag no longer in use
- **GIVEN** the tag `old` is pinned
- **WHEN** no task has `#old` anymore
- **THEN** `old` is not shown in "My favorites" but stays pinned

### Requirement: Collapsible groups

Clicking the heading of "My favorites", "My lists" or "Tags" SHALL collapse or expand the group; the
state SHALL be saved in the settings.

#### Scenario: Collapse tags
- **WHEN** the user clicks the "Tags" heading
- **THEN** the tags are hidden, also after restarting Obsidian

### Requirement: Sidebar search

The search buttons of "My lists" and "Tags" SHALL open a filter box below the group heading (expanding
a collapsed group); typing SHALL filter the entries by name, case-insensitively, without losing focus.

#### Scenario: Filter lists
- **WHEN** the user opens the list search and types `pro`
- **THEN** only lists whose name contains "pro" are shown

### Requirement: Sidebar search results

In tree display, matching entries SHALL be shown at their place in the tree with their parents, with
all folders and tag groups expanded. With no match, a "No matching lists" / "No matching tags" row of
the same height as an entry SHALL be shown. Escape or the search button SHALL close the box and clear
the filter.

#### Scenario: No match
- **WHEN** the user types a name no list has
- **THEN** a "No matching lists" row is shown

### Requirement: Stable position when favorites change

When pinning or unpinning changes the height of "My favorites" while the sidebar is scrolled, the
entry that was clicked SHALL stay at the same place on screen.

#### Scenario: Pin from far down the list
- **GIVEN** the sidebar is scrolled down to a list
- **WHEN** the user pins it
- **THEN** the list's entry does not jump on screen although "My favorites" grew

### Requirement: Resizable sidebar

Dragging the sidebar's right border SHALL resize it between 150 and 480 pixels; the width SHALL be
saved in the settings, and double-clicking the border SHALL restore the default width of 196 pixels.

#### Scenario: Reset the width
- **WHEN** the user double-clicks the sidebar border
- **THEN** the sidebar is 196 pixels wide

### Requirement: Settings button

A gear button at the bottom of the sidebar, always visible, SHALL open Obsidian's settings on the
plugin's tab.

#### Scenario: Open the settings
- **WHEN** the user clicks the gear button
- **THEN** the Shixu settings tab opens
