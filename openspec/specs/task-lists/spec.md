# task-lists Specification

## Purpose

Defines how the plugin finds lists in the vault, how lists are created, renamed, deleted and
ordered, their color and icon, pinning to favorites, and how the plugin stays in sync with
changes made to list files outside the plugin.

## Requirements

### Requirement: List discovery

Every Markdown file in the task folder (setting "Task folder", default `Shixu/Tasks`, or
`时序/事项` with a Chinese interface; `/` means the vault root) and in all of its subfolders SHALL be
a list. Files inside the memo folder SHALL NOT be lists when the memo folder lies inside the task
folder. A list's name SHALL be the file path relative to the task folder without the `.md`
extension, so lists in subfolders carry the path (`Work/Projects`).

#### Scenario: Lists in subfolders
- **GIVEN** the task folder is `Tasks` and contains `Inbox.md` and `Work/Projects.md`
- **THEN** there are two lists, `Inbox` and `Work/Projects`

#### Scenario: Memo folder nested in the task folder
- **GIVEN** the task folder is `/` and the memo folder is `Memos`
- **THEN** Markdown files under `Memos` are not lists

### Requirement: Placeholder inbox

When no list file exists, the plugin SHALL offer one empty list named "Inbox" (localized) without
creating a file. The file and its folder SHALL be created when the first task is added to it.

#### Scenario: First task in a new vault
- **GIVEN** the task folder does not exist
- **WHEN** the user adds a task to "Inbox"
- **THEN** the task folder and `Inbox.md` are created with the task

### Requirement: List order

Lists SHALL be ordered by the saved list order; lists not in it SHALL follow, sorted by name. The
user SHALL be able to reorder lists by dragging them in the sidebar or by dragging kanban column
headers onto another list, and with the list menu items "Move up / left" and "Move down / right".
The new order SHALL be saved in the settings.

#### Scenario: Drag a list in the sidebar
- **GIVEN** the lists are ordered A, B, C
- **WHEN** the user drags C onto A in the sidebar
- **THEN** the order becomes C, A, B and is kept after a restart

### Requirement: Creating lists

The user SHALL be able to create a list from the `+` button of the sidebar's "My lists" group or
the "New list" column of the kanban board. The name SHALL be trimmed, `/` SHALL separate subfolder
segments, the characters `\ : * ? " < > |` SHALL be replaced by `_`, and empty, `.` and `..`
segments SHALL be dropped.

#### Scenario: New list in a subfolder
- **WHEN** the user creates the list `Work/Q1:Plan`
- **THEN** the file `<task folder>/Work/Q1_Plan.md` is created with the content `# Q1_Plan`

### Requirement: Duplicate and new list files

If a list with that name already exists, the plugin SHALL show a notice
and create nothing. A new list file SHALL contain only its heading, the list SHALL get a color and
SHALL be appended to the list order.

#### Scenario: Duplicate name
- **GIVEN** a list `Home` exists
- **WHEN** the user creates the list `Home`
- **THEN** a notice says that a list with this name already exists and no file is changed

### Requirement: Renaming lists

The user SHALL be able to rename a list from its menu ("Rename list"). The file SHALL be moved to
the new name's path (creating folders as needed) and its first heading line SHALL be replaced with
the new name. The list's color, icon, position in the list order and favorite pin SHALL carry over.
Renaming SHALL be refused if the target file exists.

#### Scenario: Rename keeps appearance
- **GIVEN** the list `Home` has the color green and is pinned
- **WHEN** the user renames it to `Family`
- **THEN** `Family.md` exists with the heading `# Family`, is green and pinned, and `Home.md` is gone

### Requirement: Deleting lists

The user SHALL be able to delete a list from its menu ("Delete list") after confirming a dialog
that names the list and its number of tasks. The file SHALL be moved to the trash according to
Obsidian's settings, and the list's color, icon, order entry and pin SHALL be removed. If the
deleted list was open, the view SHALL switch to "All".

#### Scenario: Delete the open list
- **GIVEN** the list `Old` is shown
- **WHEN** the user deletes it and confirms
- **THEN** `Old.md` is moved to the trash, a notice confirms it and the view shows "All"

### Requirement: List color and icon

Each list SHALL have one of 12 theme colors (blue, green, purple, orange, teal, rose, indigo, amber,
pink, sky, emerald, slate) and one of 16 icons. A list without a saved color SHALL get the first
color no other list uses (cycling through the palette when all are used), and the color SHALL be
saved.

#### Scenario: Default color
- **GIVEN** the existing lists use blue and green
- **WHEN** a new list is created
- **THEN** it gets purple

### Requirement: Default list icon

A list without a saved icon SHALL get an icon from its name: rocket for project names,
briefcase for work, book-open for study and reading, home for home and family, trending-up for
investing, flame for passions and hobbies, heart for health and fitness, and folder otherwise
(English and Chinese keywords).

#### Scenario: Default icon from the name
- **WHEN** a list is named `Fitness`
- **THEN** it shows the heart icon until the user picks another one

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "List
appearance" dialog, opened from a list's icon or from the list menu ("Icon & color"); it shows a
live preview and, for each color, which lists already use it.

#### Scenario: Apply appearance
- **WHEN** the user picks teal and the star icon and clicks "Apply"
- **THEN** the list shows the teal star icon everywhere and the choice is saved

### Requirement: List menu

A list's menu (right-click or `⋯` on a sidebar entry or a list section/column header) SHALL offer:
"New task" in that list, "Icon & color", "Rename list", "Move up / left", "Move down / right",
"Pin to favorites" or "Unpin from favorites", "Open file" (opens the list file in the editor) and
"Delete list".

#### Scenario: Open the list file
- **WHEN** the user chooses "Open file" in a list's menu
- **THEN** the list's Markdown file opens in the current editor tab

### Requirement: Pinning to favorites

The user SHALL be able to pin and unpin lists and tags to the sidebar's "My favorites" group, from
the pin button that appears on a sidebar entry or from its menu. Pinned entries SHALL be kept in
the settings in the order they were pinned. Pinning an entry while "My favorites" is collapsed and
has no visible entries SHALL expand it.

#### Scenario: First pin expands favorites
- **GIVEN** "My favorites" is collapsed and empty
- **WHEN** the user pins the list `Work`
- **THEN** "My favorites" expands and shows `Work`

### Requirement: Sync with external changes

When a file in the task folder or memo folder is created, modified, deleted or renamed outside the
plugin, the plugin SHALL re-read the lists (for task-folder changes) and refresh the view, at most
once per 250 ms burst of changes. Changes the plugin wrote itself in the last 1.2 seconds SHALL NOT
trigger a re-read.

#### Scenario: Edit a list file in the editor
- **GIVEN** the Shixu view is open
- **WHEN** the user adds `- [ ] New` to a list file in the Markdown editor
- **THEN** the task appears in the view shortly after

### Requirement: Stable task identity across reloads

When lists are re-read, a task SHALL keep its identity (and therefore stay selected and expanded in
the view) if a task with the same list, title, date and status existed before.

#### Scenario: Selection survives an external edit
- **GIVEN** the task `a` is open in the detail drawer
- **WHEN** another line of its list file is edited outside the plugin
- **THEN** the detail drawer still shows `a`
