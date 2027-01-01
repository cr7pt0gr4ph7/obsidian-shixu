## ADDED Requirements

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
