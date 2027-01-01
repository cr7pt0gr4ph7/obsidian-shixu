# task-lists Specification

## Purpose

Defines how the plugin finds lists in the vault, how lists are created, renamed, deleted and
ordered, their color and icon, pinning to favorites, and how the plugin stays in sync with
changes made to list files outside the plugin.

## Requirements

### Requirement: List discovery

Every Markdown file in the task folder (setting "Task folder", default `Projects/Tasks`, or
`项目/事项` with a Chinese interface; `/` means the vault root) and in all of its subfolders SHALL be
a list. Files inside the memo folder SHALL NOT be lists when the memo folder lies inside the task
folder. A list's name SHALL be the file path relative to the task folder without the `.md`
extension, so lists in subfolders carry the path (`Work/Projects`).

#### Scenario: Lists in subfolders
- **GIVEN** the task folder is `Tasks` and contains `Inbox.md` and `Work/Projects.md`
- **THEN** there are two lists, `Inbox` and `Work/Projects`

#### Scenario: Memo folder nested in the task folder
- **GIVEN** the task folder is `/` and the memo folder is `Memos`
- **THEN** Markdown files under `Memos` are not lists

#### Scenario: Default task folder
- **GIVEN** the setting "Task folder" was never changed and the interface is English
- **THEN** the lists are read from `Projects/Tasks`

#### Scenario: Chinese default task folder
- **GIVEN** the setting "Task folder" was never changed and the interface is Chinese
- **THEN** the lists are read from `项目/事项`

#### Scenario: Vault root as task folder
- **GIVEN** the task folder is `/` and the vault contains `Inbox.md` and `Work/Projects.md`
- **THEN** there are two lists, `Inbox` and `Work/Projects`

#### Scenario: Other files are not lists
- **GIVEN** the task folder is `Tasks` and the vault contains `Notes/idea.md` and `Tasks/image.png`
- **THEN** neither is a list

### Requirement: Placeholder inbox

When no list file exists, the plugin SHALL offer one empty list named "Inbox" (localized) without
creating a file. The file and its folder SHALL be created when the first task is added to it.

#### Scenario: First task in a new vault
- **GIVEN** the task folder does not exist
- **WHEN** the user adds a task to "Inbox"
- **THEN** the task folder and `Inbox.md` are created with the task

#### Scenario: Placeholder without a file
- **GIVEN** the interface is English and the task folder contains no list file
- **WHEN** the user opens the view
- **THEN** one empty list "Inbox" is shown and no file is created

#### Scenario: Chinese placeholder
- **GIVEN** the interface is Chinese and the task folder contains no list file
- **THEN** the empty list is named "收件箱"

### Requirement: List order

Lists SHALL be ordered by the saved list order; lists not in it SHALL follow, sorted by name. The
user SHALL be able to reorder lists by dragging them in the sidebar or by dragging kanban column
headers onto another list, and with the list menu items "Move up / left" and "Move down / right". A
dropped list SHALL take the place of the one it is dropped on: before it when moved up, after it when
moved down (see task-rows "Drop indicators" for the line shown there).
The new order SHALL be saved in the settings.

#### Scenario: Drag a list in the sidebar
- **GIVEN** the lists are ordered A, B, C
- **WHEN** the user drags C onto A in the sidebar
- **THEN** the order becomes C, A, B and is kept after a restart

#### Scenario: Drag a list down
- **GIVEN** the lists are ordered A, B, C
- **WHEN** the user drags A onto B in the sidebar
- **THEN** the order becomes B, A, C

#### Scenario: Lists not in the saved order
- **GIVEN** the saved list order is `Work`, `Home` and the lists `Zoo` and `Errands` are not in it
- **THEN** the lists are ordered `Work`, `Home`, `Errands`, `Zoo`

#### Scenario: Drag a kanban column header
- **GIVEN** the lists are ordered A, B, C
- **WHEN** the user drags the column header of C onto column A
- **THEN** the order becomes C, A, B

#### Scenario: Move with the list menu
- **GIVEN** the lists are ordered A, B, C
- **WHEN** the user chooses "Move up / left" in the menu of C
- **THEN** the order becomes A, C, B
- **WHEN** the user chooses "Move down / right" in the menu of A
- **THEN** the order becomes C, A, B

### Requirement: Creating lists

The user SHALL be able to create a list from the `+` button of the sidebar's "My lists" group,
the "New list" column of the kanban board, or "New list" in the list suggestions of the "New task"
dialog and the detail drawer. The name SHALL be trimmed, `/` SHALL separate subfolder
segments, the characters `\ : * ? " < > |` SHALL be replaced by `_`, and empty, `.` and `..`
segments SHALL be dropped.

#### Scenario: New list in a subfolder
- **WHEN** the user creates the list `Work/Q1:Plan`
- **THEN** the file `<task folder>/Work/Q1_Plan.md` is created with the content `# Q1_Plan`

#### Scenario: From the sidebar
- **WHEN** the user clicks `+` in the heading of "My lists" and enters `Garden`
- **THEN** the list `Garden` is created

#### Scenario: From the kanban board
- **WHEN** the user clicks the "New list" column and enters `Garden`
- **THEN** the list `Garden` is created

#### Scenario: From the list suggestions
- **WHEN** the user types `Garden` in the list input of the "New task" dialog and picks "New list"
- **THEN** the list `Garden` is created

#### Scenario: Name trimmed and segments dropped
- **WHEN** the user creates the list `  Work//./../Admin  `
- **THEN** the file `<task folder>/Work/Admin.md` is created

### Requirement: Word-by-word list matching

The list suggestions of the "New task" dialog and the detail drawer SHALL match the typed text word
by word. Words SHALL be runs of letters and digits, compared ignoring case. A list SHALL match when
each typed word is found in a different word of its name, at the start of that word or, failing
that, inside it. Matches SHALL be ordered by tier: first the list whose name equals the text, then
lists with all typed words in the typed order, then lists with some of them in the typed order, then
lists with all words in another order. Within a tier, lists SHALL come first where fewer typed words
are only found inside a word, then where the name's first word matches the first typed word, then
where fewer words of the name were not typed; remaining ties SHALL be ordered alphabetically,
ignoring case and comparing numbers by value.

#### Scenario: Order of the tiers
- **GIVEN** the lists `Home office desk`, `Home desk office`, `Office desk home` and `Desk office home` exist
- **WHEN** the user types `home office desk` in a list input
- **THEN** they are suggested in the order `Home office desk`, `Home desk office`, `Office desk home`, `Desk office home`

#### Scenario: Words at their start first
- **GIVEN** the lists `Homework`, `Wishlist` and `Work` exist
- **WHEN** the user types `w` in a list input
- **THEN** `Wishlist`, `Work` and `Homework` are suggested in this order

#### Scenario: Name starting with the typed word first
- **GIVEN** the lists `Old home`, `Home office` and `Home` exist
- **WHEN** the user types `ho` in a list input
- **THEN** `Home`, `Home office` and `Old home` are suggested in this order

#### Scenario: Alphabetical tie-breaker
- **GIVEN** the lists `work 10`, `Work 9`, `work b` and `Work a` exist
- **WHEN** the user types `work` in a list input
- **THEN** `Work 9`, `work 10`, `Work a` and `work b` are suggested in this order

### Requirement: Duplicate and new list files

If a list with that name already exists, the plugin SHALL show a notice
and create nothing. A new list file SHALL contain only its heading, unless it is created from a list template (see
templates "New list from a template"); the list SHALL get a color and
SHALL be appended to the list order.

#### Scenario: Duplicate name
- **GIVEN** a list `Home` exists
- **WHEN** the user creates the list `Home`
- **THEN** a notice says that a list with this name already exists and no file is changed

#### Scenario: New list file
- **GIVEN** the lists `Inbox` and `Work`
- **WHEN** the user creates the list `Garden`
- **THEN** `Garden.md` contains only `# Garden`, the list gets a color and is shown after `Work`

#### Scenario: New list file from a template
- **GIVEN** the list template `Project` holds the task `- [ ] Design`
- **WHEN** the user creates the list `Shop` with the template `Project`
- **THEN** `Shop.md` contains `# Shop` and `- [ ] Design`, the list gets a color and is appended to the list order

### Requirement: Undoing a list deletion

Deleting a list SHALL be one undo step of the running session. Undoing it SHALL write the list's file
again, byte for byte as it was when it was deleted, and give the list its saved color, icon, place in
the list order and place among the favorites back. A context whose default list it was SHALL have it
again, unless it got another one since. The copy in the trash SHALL be left alone. If
another file has the list's path by then, that file SHALL NOT be changed: the deleted list SHALL come
back under the first free name with a number (`Old 2`), with that name as its heading, the notice
SHALL name it, and the earlier undo steps of the list SHALL apply to it there. The view SHALL stay on
the section it shows.

#### Scenario: Undo brings the list back
- **GIVEN** the pinned list `Old` with the star icon and the color rose stands between `Home` and `Work`
- **WHEN** the user deletes it and presses Ctrl+Z
- **THEN** `Old.md` has the content it had, `Old` is pinned, rose, with the star icon, between `Home` and `Work`, and the notice reads `Undone: delete list "Old"`

#### Scenario: Another list took the name
- **GIVEN** the user deleted the list `Old` and created a new list `Old`
- **WHEN** the user undoes the deletion
- **THEN** the new `Old.md` is unchanged, the deleted list is back as `Old 2` with its color, pin and place, and the notice reads `Undone: delete list "Old" (now named "Old 2")`

#### Scenario: Earlier steps stay undoable
- **GIVEN** the user completed `a` in the list `Old` and then deleted the list
- **WHEN** the user undoes twice
- **THEN** the list is back and `a` is open again

#### Scenario: Edit from outside just before
- **GIVEN** a sync tool added a task to `Old.md` that the plugin has not read yet
- **WHEN** the user deletes the list `Old` and undoes it
- **THEN** `Old.md` holds the added task

#### Scenario: Logged
- **WHEN** the user deletes the list `Old`, undoes it and opens "Activity"
- **THEN** it shows the entry `Undone: delete list "Old"`, and clicking it opens the list `Old`

### Requirement: Default list for incoming tasks

New tasks from external apps, `obsidian://quiet-tasks` links and the plugin API that name neither a list nor a
parent SHALL go to one list chosen in the settings, `Inbox` by default, the same on all synced devices (see settings
"Capture settings"). An existing list whose name differs only in case SHALL count as the chosen one.

If the list does not exist, it SHALL be created when the first such task is added, and not before: opening or closing
the "New task" dialog, or a refused task, SHALL create nothing. This also holds after the list was deleted. An app or link
that names this list SHALL be treated like one that names none. When the user renames the list in the plugin, the setting
SHALL follow.

A task added there SHALL NOT change which list new tasks in the view and tasks captured from notes go to: those keep going to
the list of the user's previous new task.

#### Scenario: Created with the first task
- **GIVEN** the only list is `Work`, and "Default list for incoming tasks" is `Inbox`
- **WHEN** a link adds `Call Anna` without asking
- **THEN** `Inbox.md` is created with `- [ ] Call Anna`

#### Scenario: Dialog cancelled
- **GIVEN** the only list is `Work`, and "Default list for incoming tasks" is `Inbox`
- **WHEN** a link opens the "New task" dialog
- **THEN** `Inbox` is selected
- **WHEN** the user closes the dialog
- **THEN** no file is created

#### Scenario: Two tasks at once
- **GIVEN** the only list is `Work`, and "Default list for incoming tasks" is `Inbox`
- **WHEN** a script adds two tasks without waiting in between
- **THEN** both are in `Inbox`

#### Scenario: List renamed
- **GIVEN** "Default list for incoming tasks" is `Inbox`
- **WHEN** the user renames `Inbox` to `Unsorted`
- **THEN** the setting is `Unsorted`

### Requirement: Renaming lists

The user SHALL be able to rename a list with the "Name" field at the top of its "Edit list" dialog (see "List appearance
dialog"), which holds the list's name with its folders. When the dialog opens, the field SHALL have the focus with its text
selected, and Enter in it SHALL do the same as "Apply". On "Apply" the file SHALL be moved to
the new name's path (creating folders as needed) and its first heading line SHALL be replaced with
the new name. The list's color, icon, position in the list order and favorite pin SHALL carry over,
and contexts with it as their default list SHALL keep it (see contexts "Default list of a context"),
as SHALL "Default list for incoming tasks".
If the list has no saved icon and the new name has another default icon, the icon shown in the dialog SHALL be saved.
Renaming SHALL be refused if the target file exists or the name is empty: a notice SHALL say so, the dialog SHALL stay
open and nothing else changed in it SHALL be saved.

Renaming SHALL NOT be an undo step: renaming back does the same. Earlier undo steps of the list SHALL apply to it under its
new name, which its heading keeps. A list deleted before under the old or the new name SHALL stay another list, with its
own undo steps.

#### Scenario: Name field
- **GIVEN** the user opened "Edit list" for `Home`
- **THEN** the "Name" field has the focus and its text `Home` is selected
- **WHEN** the user types `Family`
- **THEN** the preview shows the name `Family`, and Enter renames the list

#### Scenario: Rename with other changes
- **WHEN** the user picks teal, enters `#out` as default tags, changes the name `Misc` to `Errands` and clicks "Apply"
- **THEN** `Misc.md` is gone and `Errands.md` has the color teal and the default tag

#### Scenario: Default icon of the old name
- **GIVEN** the list `Misc` has no saved icon and shows the folder icon
- **WHEN** the user renames it to `Fitness`
- **THEN** `Fitness` keeps the folder icon

#### Scenario: Characters a file name can't have
- **GIVEN** the list `Work` is shown
- **WHEN** the user renames it to `Work: 2027`
- **THEN** the view shows the list `Work_ 2027`

#### Scenario: Rename keeps appearance
- **GIVEN** the list `Home` has the color green and is pinned
- **WHEN** the user renames it to `Family`
- **THEN** `Family.md` exists with the heading `# Family`, is green and pinned, and `Home.md` is gone

#### Scenario: Rename into a subfolder
- **WHEN** the user renames the list `Home` to `Private/Home`
- **THEN** the folder `Private` is created, `Private/Home.md` holds the list with the heading `# Home` and its position in the list order is kept

#### Scenario: Rename the open list
- **GIVEN** the list `Work` is shown and is not the first list
- **WHEN** the user renames it to `Job`
- **THEN** the view shows the list `Job`

#### Scenario: Rename keeps the icon
- **GIVEN** the list `Home` has the star icon
- **WHEN** the user renames it to `Family`
- **THEN** `Family` has the star icon

#### Scenario: Target exists
- **GIVEN** the lists `Home` and `Family` exist
- **WHEN** the user renames `Home` to `Family`
- **THEN** a notice is shown and no file is changed

#### Scenario: Refused name
- **GIVEN** the lists `Home` and `Family` exist
- **WHEN** the user picks teal for `Home`, changes its name to `Family` or empties it, and clicks "Apply"
- **THEN** a notice is shown, the dialog stays open and `Home` keeps its name and color

#### Scenario: Earlier changes can still be undone
- **GIVEN** the user completed `a` in the list `Old` and renamed it to `New`
- **WHEN** the user undoes
- **THEN** `a` is open again in `New`, whose heading is `# New`, and there is no list `Old`

#### Scenario: Undo a move to a renamed list
- **GIVEN** the user moved `a` from `Home` to `Old` and renamed `Old` to `New`
- **WHEN** the user undoes
- **THEN** `a` is in `Home` and not in `New`, and the notice names `New`

#### Scenario: New name of a deleted list
- **GIVEN** the user deleted the list `New`, completed `mine` in `Old` and renamed `Old` to `New`
- **WHEN** the user undoes twice
- **THEN** `mine` is open again in `New`, and the deleted list is back as `New 2`

#### Scenario: Old name of a deleted list
- **GIVEN** the user deleted the list `Old`, created another one of that name, added `second` to it and renamed it to `New`
- **WHEN** the user undoes twice
- **THEN** `second` is gone from `New`, and the deleted list is back as `Old`

### Requirement: Renaming folders

"Rename folder" in the menu of a folder (see sidebar "Folder menu") SHALL ask for the folder's name, prefilled with the
current one, without the folders above it, which stay. Characters a folder's name can't have, `/` among them, SHALL
become `_`. The folder itself SHALL be renamed in the vault, so that its other files come along. Its lists SHALL keep
everything that carries over when a list is renamed (see "Renaming lists"), and links to them SHALL follow as they do
there. The folder and file settings that lead into the folder, such as "Memo folder" or "Focus log file", SHALL follow.
The view SHALL keep the list it shows, the opened task, its list filters and the collapsed folders.

Renaming SHALL NOT be an undo step: renaming back does the same. Earlier undo steps of the lists SHALL apply to them
in the renamed folder, and a list deleted from it before SHALL come back there.

If another folder or a file has the name, in any case, or the folder cannot be renamed, a notice SHALL say so and nothing
SHALL be changed.

#### Scenario: Rename a folder
- **GIVEN** the lists `Work/Plan`, which is rose, and `Work/Admin/Tax`, which is pinned
- **WHEN** the user chooses "Rename folder" in the menu of `Work` and enters `Job`
- **THEN** `Job/Plan.md` and `Job/Admin/Tax.md` exist, the folder `Work` is gone, and the lists keep their color, pin and place

#### Scenario: Rename a folder inside a folder
- **WHEN** the user renames the folder `Work/Admin` to `Office/2026`
- **THEN** its lists are in `Work/Office_2026`, and the other lists in `Work` stay where they are

#### Scenario: View follows the folder
- **GIVEN** the list `Work/Plan` is shown with a task open in the details
- **WHEN** the user renames the folder `Work` to `Job`
- **THEN** the list `Job/Plan` is shown with the task still open

#### Scenario: List with the folder's name
- **GIVEN** the pinned list `Work` beside the folder `Work`
- **WHEN** the user renames the folder to `Job`
- **THEN** the list is still called `Work` and is pinned

#### Scenario: Name is taken
- **GIVEN** the folders `Work` and `Job`
- **WHEN** the user renames `Work` to `job`
- **THEN** a notice says that the name is taken, and no file is changed

#### Scenario: Other files in the folder
- **GIVEN** the folder `Work` also holds `plan.png` and the memo folder
- **WHEN** the user renames it to `Job`
- **THEN** both are in `Job`, and the setting "Memo folder" names the new path

#### Scenario: Earlier changes can still be undone
- **GIVEN** the user completed `a` in `Work/Plan`, deleted the list `Work/Old` and renamed the folder `Work` to `Job`
- **WHEN** the user undoes twice
- **THEN** `Job/Old` is back, `a` in `Job/Plan` is open again, and there is no folder `Work`

#### Scenario: Folder cannot be renamed
- **GIVEN** another program keeps the folder `Work` from being renamed
- **WHEN** the user renames it
- **THEN** a notice tells why, and the lists keep their names, colors and pins

#### Scenario: Logged
- **WHEN** the user renames the folder `Work` to `Job` and opens "Activity"
- **THEN** it shows the entry `Renamed folder "Work" to "Job"`

### Requirement: Moving folders

"Move folder" in the menu of a folder (see sidebar "Folder menu") SHALL open a picker that filters as the user types. It
SHALL offer "Top level (no folder)" and the folders in "My lists", but not the folder itself, the folders in it or the one it
is in. Picking one SHALL move the folder there under its own name, and a notice SHALL say so. The folder SHALL then be in
sight in the sidebar, with the folders above it expanded.

Everything that carries over when a folder is renamed SHALL carry over here too, and moving SHALL NOT be an undo step either
(see "Renaming folders"). If the picked folder holds a folder or file of that name, in any case, or the folder cannot be moved,
a notice SHALL say so and nothing SHALL be changed: two folders are never joined.

#### Scenario: Folders offered
- **GIVEN** the lists `Work/Admin/Tax/2026`, `Work/Plan` and `Archive/Old/Notes`
- **WHEN** the user chooses "Move folder" in the menu of `Work/Admin`
- **THEN** the picker offers "Top level (no folder)", `Archive` and `Archive/Old`

#### Scenario: Move a folder into another one
- **GIVEN** the rose, pinned list `Work/Plan` is shown, and the folder `Archive` is collapsed
- **WHEN** the user moves the folder `Work` to `Archive`
- **THEN** `Archive/Work/Plan` is shown, rose and pinned, `Archive` is expanded, and the notice reads `Moved "Work" to "Archive"`

#### Scenario: Move a folder to the top level
- **WHEN** the user moves the folder `Work/Admin` to "Top level (no folder)"
- **THEN** its lists are in `Admin`, and the other lists in `Work` stay where they are

#### Scenario: Target has a folder of that name
- **GIVEN** the folders `Work` and `Archive/Work`
- **WHEN** the user moves `Work` to `Archive`
- **THEN** a notice says that `Archive/Work` already exists, and no file is changed

#### Scenario: Logged
- **WHEN** the user moves the folder `Work` to `Archive` and opens "Activity"
- **THEN** it shows the entry `Moved folder "Work" to "Archive"`

### Requirement: Deleting lists

The user SHALL be able to delete a list from its menu ("Delete list") after confirming a dialog
that names the list and its number of tasks. The file SHALL be moved to the trash according to
Obsidian's settings, and the list's color, icon, order entry and pin SHALL be removed, also as
the default list of contexts. If the
deleted list was open, the view SHALL switch to "All". If the file cannot be moved to the trash, the
list and its settings SHALL stay as they are. Deleting a list can be undone (see "Undoing a list
deletion").

#### Scenario: Delete the open list
- **GIVEN** the list `Old` is shown
- **WHEN** the user deletes it and confirms
- **THEN** `Old.md` is moved to the trash, a notice confirms it and the view shows "All"

#### Scenario: Confirmation dialog
- **GIVEN** the interface is English and the list `Old` has 3 tasks
- **WHEN** the user chooses "Delete list" in its menu
- **THEN** the dialog asks "Delete the list "Old" and its 3 tasks?"

#### Scenario: File cannot be moved to the trash
- **GIVEN** the pinned list `Old`, whose file Obsidian cannot move to the trash
- **WHEN** the user deletes it and confirms
- **THEN** the list, its file and its pin are kept and no undo step is made

#### Scenario: Cancel deleting
- **WHEN** the user chooses "Delete list" and cancels the dialog
- **THEN** the list and its file are kept

#### Scenario: Appearance and pin removed
- **GIVEN** the list `Old` is pinned and has a saved color and icon
- **WHEN** the user deletes it and confirms
- **THEN** `Old` is no longer in "My favorites", and a new list `Old` created later gets a default color and icon

#### Scenario: Delete another list
- **GIVEN** "Matrix" is shown
- **WHEN** the user deletes the list `Old` from the sidebar and confirms
- **THEN** "Matrix" stays shown

### Requirement: Deleting folders

"Delete folder" in the menu of a folder (see sidebar "Folder menu") SHALL delete the folder with all lists in it, also those in
folders inside it, after confirming a dialog that names the folder and the numbers of lists and tasks. The folder SHALL be
moved to the trash as a whole, according to Obsidian's settings. If it holds other files than lists, hidden ones included,
those SHALL stay where they are, and only the lists, and folders inside it with nothing but lists, SHALL be moved to the trash.

What is removed from the settings is the same as for a single list (see "Deleting lists"). List filters for the deleted lists
SHALL go, and if one of the lists was open, the view SHALL switch to "All". If something cannot be moved to the trash, a notice
SHALL say so, and lists that were moved already SHALL be written again with their settings. Deleting a folder can be undone
(see "Undoing a folder deletion").

#### Scenario: Delete the folder of the open list
- **GIVEN** the lists `Work/Plan`, which is shown, and `Work/Admin/Tax` have 1 task each
- **WHEN** the user chooses "Delete folder" in the menu of `Work`
- **THEN** the dialog asks `Delete the folder "Work" with 2 lists and 2 tasks?`, and after confirming it the folder is in the trash, a notice confirms it and the view shows "All"

#### Scenario: Cancel deleting
- **WHEN** the user chooses "Delete folder" and cancels the dialog
- **THEN** the folder and its lists are kept

#### Scenario: Other files in the folder
- **GIVEN** the folder `Work` holds the list `Plan`, the folder `Done` with lists only, and the folder `Admin` with the list `Tax` and `scan.png`
- **WHEN** the user deletes `Work` and confirms
- **THEN** all its lists are in the trash, `Done` as a folder, and `Work/Admin/scan.png` stays

#### Scenario: List with the folder's name
- **GIVEN** the list `Work` beside the folder `Work`
- **WHEN** the user deletes the folder and confirms
- **THEN** the list `Work` is kept

#### Scenario: Something cannot be moved to the trash
- **GIVEN** the second of two lists in `Work` cannot be moved to the trash, and `Work` also holds `plan.png`
- **WHEN** the user deletes `Work` and confirms
- **THEN** a notice tells why, both lists are there with their color, place and pin, and no undo step is made

#### Scenario: Logged
- **WHEN** the user deletes the folder `Work` with 2 lists, undoes it and opens "Activity"
- **THEN** it shows the entries `Deleted folder "Work" (2 lists)` and `Undone: delete folder "Work"`

### Requirement: Undoing a folder deletion

Deleting a folder SHALL be one undo step of the running session. Undoing it SHALL bring back every list in it as undoing the
deletion of that list would (see "Undoing a list deletion"). A list whose path another file has by then SHALL get a free name,
which no other list of the folder has, and the notice SHALL name it; in "Activity" the entry SHALL list it, and clicking it there
SHALL open it. If a file cannot be written, the step SHALL stay with the lists that are still missing.

#### Scenario: Undo brings the folder back
- **GIVEN** the user completed `a` in `Work/Plan` and deleted the folder `Work`, whose lists are pinned and have colors
- **WHEN** the user presses Ctrl+Z twice
- **THEN** the first brings back all lists with their text, color, icon, place and pin, and the notice reads `Undone: delete folder "Work"`; the second reopens `a`

#### Scenario: A new list took a name
- **GIVEN** the user deleted the folder `Work` with the lists `Plan` and `Plan 2`, and created a new list `Work/Plan`
- **WHEN** the user undoes the deletion
- **THEN** the new list is unchanged, `Plan 2` is back, the other one is back as `Plan 3`, and the notice reads `Undone: delete folder "Work" (renamed: Work/Plan 3)`

#### Scenario: Undo that stops halfway
- **GIVEN** the disk is full after the first of two lists is written again
- **WHEN** the user undoes the deletion, makes room and undoes again
- **THEN** both lists are back once

#### Scenario: Folder above renamed since
- **GIVEN** the user deleted the folder `Work/Admin` and renamed `Work` to `Job`
- **WHEN** the user undoes the deletion
- **THEN** its lists are back in `Job/Admin`

### Requirement: List color and icon

Each list SHALL have a color and one of 48 icons. A color SHALL be one of 12 theme colors (blue,
green, purple, orange, teal, rose, indigo, amber, pink, sky, emerald, slate) or a custom hex color
(`#rgb` or `#rrggbb`), shown everywhere the list's color is used. Color and icon SHALL be resolved independently:
from the list file's frontmatter (see "List appearance in the frontmatter") while settings "Storing
the list appearance" is on, otherwise from the settings. A list with no color from either source SHALL get the first theme color no other list uses
(cycling through the palette when all are used), and that color SHALL be saved in the settings, not
in the file.

#### Scenario: Default color
- **GIVEN** the existing lists use blue and green
- **WHEN** a new list is created
- **THEN** it gets purple
- **AND** the list file contains only its heading

#### Scenario: Palette cycles
- **GIVEN** 12 lists use all 12 colors
- **WHEN** a new list is created
- **THEN** it gets blue

#### Scenario: Default color is saved
- **GIVEN** a list without a saved color
- **WHEN** the plugin assigns it a color
- **THEN** the list keeps that color after another list is deleted and Obsidian restarts

#### Scenario: Colors and icons offered
- **WHEN** the user opens "Edit list"
- **THEN** it offers 12 colors and, on three pages, 48 icons

### Requirement: Default list icon

A list without a saved icon SHALL get an icon from its name: rocket for project names,
briefcase for work, book-open for study and reading, home for home and family, trending-up for
investing, flame for passions and hobbies, and heart for health and fitness (English and Chinese
keywords, also inside a word). A name with none of these SHALL get award for competitions, tournaments
and awards, or else the icon of the second and third
page of the icon palette (see "Pages of icons") that has a keyword in it, such as plane for trips,
shopping-cart for shopping or eighth-notes for music. An English keyword of these SHALL count only as
a whole word. Any other name SHALL get folder.

#### Scenario: Default icon from the name
- **WHEN** a list is named `Fitness`
- **THEN** it shows the heart icon until the user picks another one

#### Scenario: Icons from English names
- **THEN** `Side project` shows the rocket icon, `Work` the briefcase, `Reading` book-open, `Family` home, `Investing` trending-up, `Hobbies` flame and `Misc` folder

#### Scenario: Icons of the later pages from names
- **THEN** `Travel 2027` shows the plane, `Groceries` the shopping cart, `Car` the car, `Chess tournament` the award, `音乐` the notes and `Work trip` the briefcase

#### Scenario: Keyword inside a word
- **THEN** `Cards` and `Startup` show the folder icon, not those for `car` and `art`

#### Scenario: Icons from Chinese names
- **THEN** `项目` shows the rocket icon, `工作` the briefcase, `学习` book-open, `家庭` home, `理财` trending-up, `兴趣` flame and `健身` heart

### Requirement: List appearance dialog

The user SHALL be able to change color and icon in the "Edit list" dialog, opened from a
list's icon or from the list menu ("Edit list"); it shows a live preview and, for each color,
which lists already use it. The color choices SHALL end with a "Custom color" swatch
(see "Custom color in the list appearance dialog"), and their heading SHALL have a "Randomize colors"
button (see "Random color in the list appearance dialog"). The dialog SHALL also hold the list's name (see "Renaming
lists"), its goals (see "Goals in the list dialog") and its defaults for new tasks (see "List defaults in the list dialog"). "Apply" SHALL save only what the user changed in the
dialog: a changed color or icon is written into the list file (see "Writing the list appearance")
and removed from the settings, or, while settings "Storing the list appearance" is off, saved in the
settings only; changed defaults are written into the list file (see "Writing the list defaults").

#### Scenario: Apply appearance
- **WHEN** the user picks teal and the star icon and clicks "Apply"
- **THEN** the list shows the teal star icon everywhere and the choice is saved

#### Scenario: Open from the list menu
- **WHEN** the user chooses "Edit list" in a list's menu
- **THEN** the "Edit list" dialog opens for that list

#### Scenario: Live preview
- **WHEN** the user picks a color or an icon in the dialog
- **THEN** the preview shows the new color and icon before "Apply" is clicked

#### Scenario: Colors in use
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "Edit list" for `Home`
- **THEN** blue is marked as used by `Work`

#### Scenario: Cancel the dialog
- **WHEN** the user picks teal and closes the dialog without "Apply"
- **THEN** the list keeps its color

#### Scenario: Apply without changes
- **WHEN** the user opens the dialog and clicks "Apply" without changing anything
- **THEN** neither the list file nor the saved colors and icons change

### Requirement: Pages of icons

The dialogs with a color and icon picker ("Edit list" and the context dialog) SHALL show the icons on
pages of 16, in the space one page takes. Two chevrons at the right end of the "Icon" heading, "Previous
icons" and "More icons", SHALL turn the page without changing the chosen icon. On the first page the
left one and on the last page the right one SHALL be dimmed and do nothing. The dialog SHALL open with
the page that holds the chosen icon.

#### Scenario: Turn the page
- **GIVEN** "Edit list" of a list with the rocket icon
- **WHEN** the user clicks the right chevron
- **THEN** the second page is shown, starting with the car, and the preview still shows the rocket

#### Scenario: Last page
- **WHEN** the user clicks the right chevron on the third page
- **THEN** the third page stays

#### Scenario: Opens with the chosen icon
- **GIVEN** a list with the ship icon
- **WHEN** the user opens "Edit list"
- **THEN** the third page is shown with the ship selected

### Requirement: Swipes on the icons

On touch screens a swipe to the left over the icons SHALL turn to the next page and one to the right to
the previous page, when it is released at least 40 pixels from its start. On the last and the first page
such a swipe SHALL do nothing. What counts as a swipe SHALL be decided as on task rows (see mobile
"Swipe recognition"). A swipe SHALL NOT change the chosen icon.

#### Scenario: Swipe to the next page and back
- **GIVEN** the first page of icons on a touch screen
- **WHEN** the user swipes 80 pixels to the left over the icons
- **THEN** the second page is shown and the chosen icon stays the same
- **AND** a swipe of 80 pixels to the right shows the first page again

#### Scenario: Scroll, short swipe or no page
- **GIVEN** the first page of icons on a touch screen
- **WHEN** the user swipes 80 pixels to the right, 30 pixels to the left, or scrolls down over the icons
- **THEN** the first page stays

### Requirement: Keyboard in the color and icon palettes

The colors and the icons in these dialogs SHALL each be one Tab stop: the chosen one, or the first icon
of the page if the chosen one is on another. The arrow keys SHALL move to the neighbor in their
direction and choose it, with the number of columns shown. Down SHALL lead from above the gap of a
shorter last row to its last color. At the left edge of the icons Left SHALL turn to the previous page
and at the right edge Right to the next one, each going on in the same row from the other side. At any
other edge the keys SHALL do nothing. The "Custom color" swatch SHALL only take the focus while there
is no custom color; Enter or Space opens the system's picker.

#### Scenario: Move in the colors
- **GIVEN** green, the second color, is chosen and has the focus
- **WHEN** the user presses Right and then Down
- **THEN** first purple is chosen, then the color below it, emerald

#### Scenario: Next page at the right edge
- **GIVEN** the last icon in the second row of the first page has the focus
- **WHEN** the user presses Right
- **THEN** the second page is shown, and the first icon of its second row is chosen and has the focus

#### Scenario: Previous page at the left edge
- **WHEN** the user then presses Left
- **THEN** the first page is shown again with the last icon of its second row chosen

#### Scenario: No page to turn to
- **WHEN** the user presses Left on the first icon of the first page
- **THEN** nothing changes

### Requirement: List menu

A list's menu (right-click or `⋯` on a sidebar entry, a list section/column header or the title of the
list's own page) SHALL offer:
"New task" in that list, "Paste tasks from clipboard" into that list (see task-clipboard "Clipboard controls"), except in the sidebar "Select all" (see task-rows "Select all from a card's menu"), "Edit list" (opens the dialog with the list's
name, appearance, goals and defaults, see "List appearance dialog"), "Move up / left", "Move down / right",
"Pin to favorites" or "Unpin from favorites", "Save as template…" (see templates "Saving a list as a template"), "Open file" (opens the list file in the editor) and
"Delete list", in the sidebar on phones and tablets preceded by "Show tasks from this list" and "Hide tasks from this list" (see sidebar "Show and hide in the menus on phones and tablets"). Separators SHALL set apart "New task", the paste, "Select all", the entries from "Edit list" to "Open file", and "Delete list". Once the page's header shows its own `⋯` button (on phones and in narrow views), that
menu SHALL hold these entries instead of a second `⋯` beside the title (see mobile "Mobile overflow
menu").

#### Scenario: Menu on the list's page
- **GIVEN** the list `Work` is shown
- **WHEN** the user clicks `⋯` beside the title, or right-clicks the title
- **THEN** the list menu opens, with "Select all"

#### Scenario: Open the list file
- **WHEN** the user chooses "Open file" in a list's menu
- **THEN** the list's Markdown file opens in the current editor tab

#### Scenario: Menu items
- **WHEN** the user right-clicks the list `Work` in the sidebar
- **THEN** the menu offers "New task", "Paste tasks from clipboard (Ctrl+V)", "Edit list", "Move up / left", "Move down / right", "Pin to favorites", "Save as template…", "Open file" and "Delete list"

#### Scenario: Pinned list menu
- **GIVEN** the list `Work` is pinned
- **WHEN** the user opens its menu
- **THEN** it offers "Unpin from favorites" instead of "Pin to favorites"

#### Scenario: Menu of a section header
- **WHEN** the user clicks `⋯` in the header of the `Work` column of the kanban board
- **THEN** the list menu opens, with "Select all"

#### Scenario: Save as template in the list menu
- **WHEN** the user opens the menu of the list `Work`
- **THEN** it offers "Save as template…" before "Open file"

### Requirement: Pinning to favorites

The user SHALL be able to pin and unpin lists and tags to the sidebar's "My favorites" group, from
the pin button that appears on a sidebar entry or from its menu. Pinned entries SHALL be kept in
the settings in the order they were pinned or dragged to (see sidebar "Reordering favorites"). Pinning an entry while "My favorites" is collapsed and
has no visible entries SHALL expand it.

#### Scenario: First pin expands favorites
- **GIVEN** "My favorites" is collapsed and empty
- **WHEN** the user pins the list `Work`
- **THEN** "My favorites" expands and shows `Work`

#### Scenario: Pin a tag from its menu
- **WHEN** the user chooses "Pin to favorites" in the `⋯` menu of `#work`
- **THEN** `work` is shown in "My favorites"

#### Scenario: Unpin with the pin button
- **GIVEN** the list `Work` is pinned
- **WHEN** the user clicks its pin button
- **THEN** `Work` is removed from "My favorites"

#### Scenario: Pin order is saved
- **GIVEN** the user pinned `Home`, then `Work`
- **WHEN** Obsidian restarts
- **THEN** "My favorites" shows `Home` before `Work`

#### Scenario: Collapsed favorites with entries stay collapsed
- **GIVEN** "My favorites" is collapsed and holds `Home`
- **WHEN** the user pins the list `Work`
- **THEN** "My favorites" stays collapsed

### Requirement: Sync with external changes

When a file in the task folder or memo folder is created, modified, deleted or renamed outside the
plugin, the plugin SHALL re-read the lists (for task-folder changes) and refresh the view, at most
once per 250 ms burst of changes. Changes the plugin wrote itself in the last 1.2 seconds SHALL NOT
trigger a re-read.

#### Scenario: Edit a list file in the editor
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user adds `- [ ] New` to a list file in the Markdown editor
- **THEN** the task appears in the view shortly after

#### Scenario: File deleted outside the plugin
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user deletes a list file in Obsidian's file explorer
- **THEN** the list disappears from the view

#### Scenario: File renamed outside the plugin
- **WHEN** the user renames `Home.md` to `Family.md` in the file explorer
- **THEN** the view shows the list `Family` instead of `Home`

#### Scenario: Memo changed outside the plugin
- **GIVEN** "Memos" is shown
- **WHEN** a memo file is created in the memo folder by another plugin
- **THEN** the memo appears in the memo list

#### Scenario: Burst of changes
- **WHEN** a sync tool changes 20 list files within 100 ms
- **THEN** the plugin re-reads the lists once

#### Scenario: Own writes are ignored
- **WHEN** the user completes a task in the view
- **THEN** the plugin's own write of the list file does not cause a re-read

### Requirement: Saving in the background

A change to tasks SHALL show in the view at once, before its list files are written. The plugin SHALL
then write each changed list file in the background, one write per file at a time; changes made while
a file is being written SHALL be written together afterwards, and each SHALL stay its own undo step.
Re-reading the lists SHALL wait until the queued writes are done, so it doesn't drop changes not yet
written.

#### Scenario: The view changes before the file
- **WHEN** the user completes a task and writing its list file takes a second
- **THEN** the view shows the task completed right away, and the file has it completed once the write is done

#### Scenario: Changes in quick succession
- **WHEN** the user completes three tasks of one list while the first write is still running
- **THEN** the file is written twice, ends up with all three completed, and Undo takes them back one by one

#### Scenario: Reloading waits for saves
- **WHEN** the lists are re-read while a write is still queued
- **THEN** the re-read happens after the write, and the change stays

### Requirement: Failed saves

A write SHALL replace a list file only if the file still holds the text the plugin last read or wrote.
When a write fails, or the file was changed (or deleted) outside the plugin in the meantime, the plugin
SHALL read the list back from its file, which undoes the list's changes not yet written, remove those
changes from the undo history and show a notice naming the list and the cause. Other lists of the same
change that were written SHALL stay as they are.

#### Scenario: Write error
- **WHEN** the user completes a task and writing its list file fails
- **THEN** the task shows as open again, Undo has no step for it, and a notice says the changes to the list couldn't be saved and were undone

#### Scenario: Changed outside the plugin
- **GIVEN** the user completed a task and its list file is not written yet
- **WHEN** another app adds a line to the file before the write
- **THEN** the file keeps the other app's text, the view shows the file as it is (the task open), and a notice says the list was changed outside Quiet Tasks

#### Scenario: Only the failed list
- **WHEN** a batch action changes the lists A and B and only the write of B fails
- **THEN** A keeps the change, B is read back from its file, and Undo takes back the change to A

### Requirement: Stable task identity across reloads

When lists are re-read, a task SHALL keep its identity (and therefore stay selected and expanded in
the view) if a task with the same list, title, date and status existed before.

#### Scenario: Selection survives an external edit
- **GIVEN** the task `a` is open in the detail drawer
- **WHEN** another line of its list file is edited outside the plugin
- **THEN** the detail drawer still shows `a`

#### Scenario: Expanded task stays expanded
- **GIVEN** the subtasks of `a` are expanded
- **WHEN** another line of its list file is edited outside the plugin
- **THEN** the subtasks of `a` are still expanded

#### Scenario: Changed task gets a new identity
- **GIVEN** the task `a` is open in the detail drawer
- **WHEN** its title is changed to `b` outside the plugin
- **THEN** the detail drawer closes

### Requirement: List appearance in the frontmatter

While "Store list appearance in frontmatter" is on (see settings "Storing the list appearance"),
the plugin SHALL read a list's color and icon from the color and icon properties of its file's
frontmatter (named `color` and `icon` by default, see settings "List property names"), e.g.
`color: teal`, `color: "#2563eb"`, `icon: star`; theme color names and hex colors SHALL be read
case-insensitively. A missing property or a value that is not one of the theme colors, a hex color
or one of the icons SHALL be ignored, and the color or icon saved for the list in the settings, if any, SHALL be used
instead.

#### Scenario: Appearance from the frontmatter
- **GIVEN** the list file `Work.md` starts with
  ```
  ---
  color: teal
  icon: star
  ---
  ```
- **THEN** the list `Work` is shown with the teal star icon

#### Scenario: Frontmatter wins over the settings
- **GIVEN** the settings save the color green for `Work` and its file has `color: teal`
- **THEN** `Work` is teal

#### Scenario: Custom hex color
- **GIVEN** the list file has `color: "#2563eb"`
- **THEN** the list's icon, pill and task circles are shown in `#2563eb`

#### Scenario: Unknown value
- **GIVEN** the list file has `color: red` and the settings save no color for it
- **THEN** the list gets an automatic color and the frontmatter line stays unchanged

#### Scenario: Edited outside the plugin
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user changes `icon: star` to `icon: rocket` in the list file in the editor
- **THEN** the list shows the rocket icon shortly after

### Requirement: Writing the list appearance

While "Store list appearance in frontmatter" is on, "Apply" in the "Edit list" dialog SHALL
write the color property and the icon property into the list file's frontmatter, each only if the
user changed it in the dialog, replacing their values if present and otherwise adding them as the
last lines of the frontmatter (creating the frontmatter if the file has none), and keep all other
frontmatter lines unchanged. A hex color SHALL be written in double quotes (`color: "#2563eb"`).

#### Scenario: File without frontmatter
- **GIVEN** the list file `Home.md` has no frontmatter and `Home` is shown blue with the folder icon
- **WHEN** the user applies teal and the star icon
- **THEN** the file starts with
  ```
  ---
  icon: star
  color: teal
  ---
  # Home
  ```

#### Scenario: Other properties are kept
- **GIVEN** the list file's frontmatter is
  ```
  ---
  # project notes
  tags: [work]
  color: green
  ---
  ```
- **WHEN** the user applies teal and the star icon
- **THEN** the frontmatter is
  ```
  ---
  # project notes
  tags: [work]
  color: teal
  icon: star
  ---
  ```

#### Scenario: Custom color is kept
- **GIVEN** the list file has `color: "#2563eb"` and `icon: star`
- **WHEN** the user picks the rocket icon in "Edit list", keeps the selected custom color and
  clicks "Apply"
- **THEN** the frontmatter has `color: "#2563eb"` and `icon: rocket`

#### Scenario: Automatic color is not written
- **GIVEN** the list `Home` has an automatically assigned color and its file has no frontmatter
- **WHEN** the user picks the star icon, keeps the color and clicks "Apply"
- **THEN** the file's frontmatter has `icon: star` and no color property, and `Home` keeps its color

### Requirement: Custom color in the list appearance dialog

The "Custom color" swatch of the "Edit list" dialog SHALL show the list's custom hex color if
it has one (selected), and otherwise a neutral swatch. It SHALL carry a "+" mark, replaced by a
check mark while the custom color is selected. Choosing it SHALL open the system color picker, and
the picked color SHALL become the selected color. The preview and the icon grid SHALL
use the selected color immediately. "Apply" SHALL save a picked custom color as lowercase
`#rrggbb`. The swatch's tooltip SHALL read "Choose a custom color", followed on a second line,
when there is a custom color, by that color as `#rrggbb` and the other lists with the same hex color.

#### Scenario: Pick a custom color
- **GIVEN** the list `Work` is blue
- **WHEN** the user opens "Edit list", clicks "Custom color", picks `#2563EB` and clicks
  "Apply"
- **THEN** `Work.md` has `color: "#2563eb"` in its frontmatter and the list is shown in that color

#### Scenario: Back to a theme color
- **GIVEN** the list has `color: "#2563eb"`
- **WHEN** the user selects green in "Edit list" and clicks "Apply"
- **THEN** the list file has `color: green`

#### Scenario: Custom swatch tooltip
- **GIVEN** the list `Work` has `color: "#2563eb"` and the list `Side` has `color: "#2563EB"`
- **WHEN** the user opens "Edit list" for `Work`
- **THEN** the custom swatch's tooltip reads "Choose a custom color" and, on a second line,
  "#2563eb (used by Side)"

### Requirement: Random color in the list appearance dialog

In the row of the "Color" heading, at the right edge, the "Edit list" dialog SHALL show a
`refresh-cw` icon button without a circle around it and with the tooltip "Randomize colors". Clicking it SHALL select one of
the other theme colors at random, never the one already selected, as if the user had clicked that
color: the preview and the icon grid follow at once, and only "Apply" saves it. A custom color SHALL
stay on the "Custom color" swatch.

#### Scenario: Pick a random color
- **GIVEN** the list `Home` is blue
- **WHEN** the user opens "Edit list" and clicks "Randomize colors"
- **THEN** a theme color other than blue is selected and shown in the preview, and "Apply" saves it

#### Scenario: Random color replaces a custom color
- **GIVEN** the list has `color: "#2563eb"`
- **WHEN** the user clicks "Randomize colors" in "Edit list"
- **THEN** a theme color is selected and the "Custom color" swatch still shows `#2563eb`

### Requirement: Goal notes are not lists

Files in the goal folder SHALL NOT be lists when the goal folder lies inside the task folder (see
goals "Goal notes"), and files in the task folder SHALL NOT be goals when the task folder lies inside
the goal folder.

#### Scenario: Goal folder inside the task folder
- **GIVEN** the task folder is `Projects` and the goal folder is `Projects/Goals`
- **THEN** `Projects/Goals/Ship v2.md` is a goal and not a list, while `Projects/Work.md` is a list

#### Scenario: Task folder inside the goal folder
- **GIVEN** the goal folder is `Planning` and the task folder is `Planning/Tasks`
- **THEN** `Planning/Tasks/Work.md` is a list and not a goal, while `Planning/Ship v2.md` is a goal

### Requirement: Goals of a list

A list file MAY name goals in its frontmatter under the list goal property (`goal` by default, see
settings "List goal property name"): one wikilink in quotes, `goal: "[[Ship v2]]"`, or a list of
them. A plain name without brackets SHALL be read as a link to the note of that name. Each link SHALL
belong to the goal whose note Obsidian resolves it to; links that resolve to no goal note SHALL be
ignored and kept. The property SHALL be read whether or not "Store list appearance in frontmatter" is
on.

#### Scenario: One goal
- **GIVEN** the goal `Ship v2` and the list file `Website.md` with the frontmatter `goal: "[[Ship v2]]"`
- **THEN** the list `Website` is linked to the goal `Ship v2`

#### Scenario: Several goals
- **GIVEN** `Website.md` has the frontmatter property `goal` with the list items `"[[Ship v2]]"` and `"[[Learn Rust]]"`
- **THEN** the list `Website` is linked to both goals

#### Scenario: Plain name
- **GIVEN** `Website.md` has the frontmatter `goal: Ship v2`
- **THEN** the list `Website` is linked to the goal `Ship v2`

#### Scenario: Unknown goal
- **GIVEN** `Website.md` has `goal: "[[Old goal]]"` and no such goal note exists
- **THEN** the list is linked to no goal and the file is not changed

#### Scenario: Appearance toggle is off
- **GIVEN** "Store list appearance in frontmatter" is off and `Website.md` has `goal: "[[Ship v2]]"`
- **THEN** the list `Website` is linked to the goal `Ship v2`

### Requirement: Goals in the list dialog

The list's dialog (opened with "Edit list" in the list menu) SHALL offer a "Goals" input with
pills and suggestions like the drawer's (see goals "Goals in the drawer" and "Goal suggestions"),
showing the list's goals. "Apply" SHALL write the chosen goals into the list file's frontmatter under
the list goal property: one link as `goal: "[[Ship v2]]"`, several as a YAML list, none by removing
the property. Only that property's lines SHALL change. Applying SHALL be one undo step.

#### Scenario: Link a list
- **GIVEN** the goal `Ship v2` and the list file `Website.md` without frontmatter
- **WHEN** the user opens the dialog of `Website`, picks `Ship v2` under "Goals" and clicks "Apply"
- **THEN** `Website.md` starts with a frontmatter block holding `goal: "[[Ship v2]]"`, and its tasks are unchanged

#### Scenario: Unlink a list
- **GIVEN** `Website.md` has the frontmatter `color: teal` and `goal: "[[Ship v2]]"`
- **WHEN** the user removes the pill `Ship v2` in the dialog and clicks "Apply"
- **THEN** the frontmatter holds only `color: teal`

#### Scenario: Undo
- **WHEN** the user undoes after linking `Website` to `Ship v2`
- **THEN** `Website.md` is as it was before and the list is linked to no goal

### Requirement: List defaults in the frontmatter

The plugin SHALL read a list's default date and default tags for new tasks from the default date
and default tags properties of its file's frontmatter (named `default-date` and `default-tags` by
default, see settings "List property names"), whether settings "Storing the list appearance" is on
or off. The default date SHALL be one of `today`, `tomorrow`, `in N days` (N from 1 to 365), an
English weekday name `monday` … `sunday`, meaning the coming such day, 1 to 7 days ahead, or a
calendar date `YYYY-MM-DD`; it SHALL
be read case-insensitively and resolved to a calendar date when a task is created. A calendar date
that has passed SHALL give a new task no date. The default tags
SHALL be a YAML list of tags or one text with tags separated by spaces or commas, each with or
without a leading `#`. A missing property, any other date value and entries
that are not valid tags SHALL be ignored, and the plugin SHALL NOT change the file because of them.

#### Scenario: Defaults from the frontmatter
- **GIVEN** the list file `Errands.md` starts with
  ```
  ---
  default-date: tomorrow
  default-tags: [out, errand]
  ---
  ```
- **THEN** the list `Errands` has the default date "Tomorrow" and the default tags `#out` and `#errand`

#### Scenario: Read while the appearance is stored in the settings
- **GIVEN** "Store list appearance in frontmatter" is off and `Errands.md` has `default-tags: [out]`
- **THEN** the list `Errands` has the default tag `#out`

#### Scenario: Weekday
- **GIVEN** today is Monday 2026-12-07 and a list has `default-date: monday`
- **THEN** a new task in it gets the default date 2026-12-14

#### Scenario: Days ahead
- **GIVEN** today is 2026-12-18 and a list has `default-date: In 3 days`
- **THEN** a new task in it gets the default date 2026-12-21

#### Scenario: Calendar date
- **GIVEN** today is 2026-12-18 and a list file has `default-date: 2027-01-01`
- **THEN** a new task in the list gets the date 2027-01-01

#### Scenario: Calendar date has passed
- **GIVEN** today is 2026-12-18 and a list file has `default-date: 2026-12-17`
- **THEN** a new task in the list gets no date and the line stays unchanged

#### Scenario: Unknown date is ignored
- **GIVEN** a list file has `default-date: 2027-02-30` or `default-date: next week`
- **THEN** the list has no default date and the line stays unchanged

#### Scenario: Tags as a block list
- **GIVEN** a list file's frontmatter has
  ```
  default-tags:
    - out
    - "#errand"
  ```
- **THEN** the list has the default tags `#out` and `#errand`

#### Scenario: Tags as text
- **GIVEN** a list file has `default-tags: out, errand`
- **THEN** the list has the default tags `#out` and `#errand`

#### Scenario: Invalid tag is skipped
- **GIVEN** a list file has `default-tags: [out, 2026]`
- **THEN** the list has only the default tag `#out`

#### Scenario: Defaults edited outside the plugin
- **GIVEN** the Quiet Tasks view is open
- **WHEN** the user changes `default-date: today` to `default-date: tomorrow` in the list file in the editor
- **THEN** the next new task in that list is preset with tomorrow's date

### Requirement: Writing the list defaults

"Apply" in the list dialog SHALL write a changed default date or changed default tags into the list
file's frontmatter, whether settings "Storing the list appearance" is on or off: the property's
value SHALL be replaced if the property is present, including a value that spans several lines, and
otherwise the property SHALL be added as the last line of the frontmatter (creating the frontmatter
if the file has none). The default date SHALL be written as `today`, `tomorrow`, `in N days`, a
lower-case weekday name or a date `YYYY-MM-DD`; the default tags as one line with a YAML list without `#`, e.g.
`default-tags: [out, errand]`. A default set to "None", or tags left empty, SHALL remove the
property from the frontmatter. All other frontmatter lines SHALL stay unchanged, and a default the
user did not change SHALL NOT be written.

#### Scenario: Defaults in a file without frontmatter
- **GIVEN** the list file `Errands.md` has no frontmatter
- **WHEN** the user picks "Today", enters `#out #errand` as default tags and clicks "Apply"
- **THEN** the file starts with
  ```
  ---
  default-date: today
  default-tags: [out, errand]
  ---
  # Errands
  ```

#### Scenario: Other properties are kept with the defaults
- **GIVEN** the list file's frontmatter is
  ```
  ---
  # shopping
  tags: [home]
  color: teal
  ---
  ```
- **WHEN** the user picks "Tomorrow" as default date and clicks "Apply"
- **THEN** the frontmatter is
  ```
  ---
  # shopping
  tags: [home]
  color: teal
  default-date: tomorrow
  ---
  ```

#### Scenario: Block list is replaced
- **GIVEN** the list file's frontmatter is
  ```
  ---
  default-tags:
    - out
  icon: star
  ---
  ```
- **WHEN** the user adds `#errand` to the default tags and clicks "Apply"
- **THEN** the frontmatter is
  ```
  ---
  default-tags: [out, errand]
  icon: star
  ---
  ```

#### Scenario: Removing a default
- **GIVEN** the list file's frontmatter has `icon: star` and `default-date: today`
- **WHEN** the user picks "None" as default date and clicks "Apply"
- **THEN** the frontmatter has `icon: star` and no `default-date` line

#### Scenario: Written while the appearance is stored in the settings
- **GIVEN** "Store list appearance in frontmatter" is off
- **WHEN** the user enters `#out` as default tags of `Errands` and clicks "Apply"
- **THEN** `Errands.md` has `default-tags: [out]` and no icon or color property is added

#### Scenario: Unchanged default is not written
- **GIVEN** the list file has `default-date: Friday`
- **WHEN** the user adds the default tag `#out` and clicks "Apply"
- **THEN** the line `default-date: Friday` is unchanged and `default-tags: [out]` is added

### Requirement: List defaults in the list dialog

The list dialog (see "List appearance dialog") SHALL have a section "New tasks" below the colors and
icons with: "Default date", the pills "None", "Today", "Tomorrow", "In 2 days" and "Next Monday", of
which the list's current default is selected, followed by the date field "Or on a date"; and "Default tags", a tags input with tag suggestions
that holds the list's default tags. A valid default date that is none of the pills (e.g. `friday`,
`in 5 days`) SHALL be shown as a further, selected pill and kept unless the user picks another.
A calendar date SHALL be shown in the date field with no pill selected. Entering a date SHALL
deselect the pills, choosing a pill SHALL empty the date field, and emptying the date field SHALL
select "None". For a date that has passed, the section SHALL say that new tasks start without a date.
Closing the dialog without "Apply" SHALL change nothing.

#### Scenario: Section shows the current defaults
- **GIVEN** `Errands.md` has `default-date: tomorrow` and `default-tags: [out]`
- **WHEN** the user opens the list dialog for `Errands`
- **THEN** "Tomorrow" is selected under "Default date" and the "Default tags" input holds `#out`

#### Scenario: No defaults
- **GIVEN** the list `Home` has no defaults
- **WHEN** the user opens the list dialog for `Home`
- **THEN** "None" is selected and the "Default tags" input is empty

#### Scenario: Date outside the pills
- **GIVEN** `Errands.md` has `default-date: friday`
- **WHEN** the user opens the list dialog for `Errands`
- **THEN** a pill "Friday" is shown and selected after "Next Monday"

#### Scenario: A specific date
- **GIVEN** today is 2026-12-18 and "Today" is the default date of `Errands`
- **WHEN** the user enters 2027-01-31 under "Or on a date" and clicks "Apply"
- **THEN** `Errands.md` has `default-date: 2027-01-31`, and reopening the dialog shows that date and no selected pill

#### Scenario: Pill replaces the date
- **GIVEN** `Errands.md` has `default-date: 2027-01-31`
- **WHEN** the user picks "Tomorrow" in the dialog
- **THEN** the date field is empty and "Tomorrow" is selected

#### Scenario: Date has passed
- **GIVEN** today is 2026-12-18 and `Errands.md` has `default-date: 2026-12-01`
- **WHEN** the user opens the dialog
- **THEN** the date field shows 2026-12-01 and the text "This date has passed. New tasks start without a date." is below it

#### Scenario: Tag suggestions for the defaults
- **GIVEN** the tag `#errand` exists
- **WHEN** the user types `#err` in "Default tags"
- **THEN** `#errand` is suggested

#### Scenario: Cancel keeps the defaults
- **WHEN** the user picks "Today" as default date and closes the dialog without "Apply"
- **THEN** the list file is unchanged

### Requirement: Focus log file is not a list

The file set as the focus log (see settings "Focus settings") SHALL NOT be a list, even when it lies
inside the task folder: it SHALL NOT appear in the sidebar and its lines SHALL NOT be tasks.

#### Scenario: Focus log inside the task folder
- **GIVEN** the task folder is `/` and the focus log is `Projects/Focus log.md`
- **WHEN** the plugin reads the lists
- **THEN** there is no list `Projects/Focus log` and no task from its lines

#### Scenario: Another file of that name
- **GIVEN** the task folder is `Projects/Tasks` and the focus log is `Projects/Focus log.md`
- **WHEN** the vault contains `Projects/Tasks/Focus log.md`
- **THEN** `Focus log` is a list like any other

### Requirement: Template files are not lists

Files in the template folder (see settings "Template folder setting") SHALL NOT be lists when the
template folder lies inside the task folder: they SHALL NOT appear in the sidebar, and their lines
SHALL NOT be tasks in any board, count, tag list, search or statistic. They SHALL NOT be memos or
goals either when the template folder lies inside the memo folder or the goal folder. Files of the
task folder SHALL NOT be templates when the task folder lies inside the template folder.

#### Scenario: Template folder inside the task folder
- **GIVEN** the task folder is `Projects` and the template folder is `Projects/Templates`
- **THEN** `Projects/Templates/Tasks/Packing.md` is a task template and not a list, its tag `#trip` is not in the sidebar, and `Projects/Work.md` is a list

#### Scenario: Task folder is the vault root
- **GIVEN** the task folder is `/` and the template folder is `Projects/Templates`
- **THEN** there is no list `Projects/Templates/Lists/Project`

#### Scenario: Task folder inside the template folder
- **GIVEN** the template folder is `Planning` and the task folder is `Planning/Tasks`
- **THEN** `Planning/Tasks/Work.md` is a list and no task template

### Requirement: Layout and grouping in the frontmatter

While "Store list appearance in frontmatter" is on, the plugin SHALL read a list's layout and
groupings from the properties `layout` (`list`, `board` or `matrix`), `list-group-by` and
`board-group-by` (`status` or `list`) of its file's frontmatter, and SHALL write them there as soon
as the user switches the layout or the grouping of that list, keeping the rest of the frontmatter. A
missing or invalid value SHALL mean the List layout, the List layout grouped by list and the Board
layout grouped by status, and SHALL be left in the file. While the setting is off, the properties
SHALL be ignored and no file SHALL be changed for them.

#### Scenario: Written when switched
- **GIVEN** the setting is on and `Work.md` has the frontmatter `color: teal`
- **WHEN** the user switches `Work` to "Board", then to "By list"
- **THEN** the frontmatter of `Work.md` is `color: teal` and `layout: board`, then also `board-group-by: list`

#### Scenario: Read from the file
- **GIVEN** the setting is on and `Work.md` has `layout: list` and `list-group-by: status`
- **THEN** `Work` is shown in the List layout with one section per status group

#### Scenario: Invalid value
- **GIVEN** the setting is on and `Work.md` has `layout: grid` and `list-group-by: color`
- **THEN** `Work` is shown in the List layout grouped by list and the file is not changed

#### Scenario: Ignored while off
- **GIVEN** the setting is off and `Work.md` has `layout: board`
- **THEN** `Work` is shown in the layout saved in the settings
