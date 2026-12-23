## ADDED Requirements

### Requirement: Memo menu

Right-clicking a memo in the list, clicking its `⋯` button (shown on hover or focus) or long-pressing it on a
touch device SHALL open a menu with the memo's actions: "Open note"; "Rename memo", which asks for the name;
"Move to category" with a submenu of the other categories (left out when there are none); and "Delete", which asks
for confirmation. They SHALL do what the editor's controls do for the open memo (see "Editing memos" and "Moving,
opening and deleting memos"), for the memo the menu was opened on. Opening the menu SHALL NOT select the memo, and
the memo open in the editor SHALL stay open unless it is the one deleted; its unsaved text SHALL be saved first.

#### Scenario: Menu of a memo
- **GIVEN** the memos `a.md` and `Ideas/b.md`
- **WHEN** the user right-clicks `a`, or clicks its `⋯` button
- **THEN** the menu offers "Open note", "Rename memo", "Move to category" with "Ideas" and "Delete", and the selection stays as it was

#### Scenario: Long-press a memo
- **GIVEN** a touch device
- **WHEN** the user holds a memo for 500 ms
- **THEN** its menu opens

#### Scenario: Rename from the menu
- **GIVEN** the memo `b` is open in the editor
- **WHEN** the user chooses "Rename memo" in the menu of `a` and enters `c`
- **THEN** the file `a.md` is renamed to `c.md` and `b` stays open

#### Scenario: Move from the menu
- **WHEN** the user chooses "Move to category" → "Ideas" in the menu of `a`
- **THEN** the file is moved into the `Ideas` folder and the notice "Moved to "Ideas"" is shown

#### Scenario: Delete from the menu
- **GIVEN** the memo `b` is open in the editor with unsaved text
- **WHEN** the user chooses "Delete" in the menu of `a` and confirms
- **THEN** `a.md` is moved to the trash, and `b` stays open with its text saved

## MODIFIED Requirements

### Requirement: Editing memos

The editor SHALL save the memo 600 ms after typing stops and before switching memo, category or
section, closing the view or toggling the preview. The footer SHALL show the length (characters
without whitespace in Chinese, words otherwise) and "Saving…", "Synced" or "Saved HH:MM".
Changing the memo's name in the title field, or with "Rename memo" in its menu (see "Memo menu"),
SHALL rename the file (refused with a notice if the name exists).

#### Scenario: Autosave
- **WHEN** the user types in a memo and stops
- **THEN** the file is saved and the footer shows the save time

#### Scenario: Saving after 600 ms
- **WHEN** the user types in a memo
- **THEN** the footer shows "Saving…" and the file is written 600 ms after the last key press

#### Scenario: Save before leaving
- **WHEN** the user types in a memo and immediately selects another category, another section or toggles the preview
- **THEN** the memo is saved first

#### Scenario: Footer status
- **GIVEN** the interface is English
- **WHEN** a memo containing `Buy milk today` is opened
- **THEN** the footer shows "3 words · Synced"
- **WHEN** the memo is saved at 14:05
- **THEN** the footer shows "3 words · Saved 14:05"

#### Scenario: Rename by the title field
- **WHEN** the user changes the title of the memo `a` to `b`
- **THEN** the file `a.md` is renamed to `b.md`

#### Scenario: Rename to an existing name
- **GIVEN** the memos `a` and `b` exist in the same category
- **WHEN** the user changes the title of `a` to `b`
- **THEN** the file is not renamed and the notice "A memo with this name already exists" is shown

### Requirement: Moving, opening and deleting memos

The user SHALL be able to move a memo to another category with the "Move to category" selector, its menu
(see "Memo menu") or by dragging it onto a category, open it in the editor ("Open note"), and delete it
after confirmation (moved to the trash).

#### Scenario: Drag to a category
- **WHEN** the user drags a memo onto "Ideas"
- **THEN** the file is moved into the `Ideas` folder and a notice confirms it

#### Scenario: Move with the selector
- **WHEN** the user picks "Ideas" in the "Move to category…" selector of a memo
- **THEN** the file is moved into the `Ideas` folder and the notice "Moved to "Ideas"" is shown

#### Scenario: Open note
- **WHEN** the user clicks "Open note"
- **THEN** the memo file is opened in Obsidian's editor

#### Scenario: Delete a memo
- **WHEN** the user clicks "Delete" and confirms "Delete the memo "a"?"
- **THEN** the file is moved to the trash

#### Scenario: Cancel deleting
- **WHEN** the user clicks "Delete" and cancels the confirmation
- **THEN** the memo is kept
