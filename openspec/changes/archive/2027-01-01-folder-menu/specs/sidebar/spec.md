## ADDED Requirements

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
