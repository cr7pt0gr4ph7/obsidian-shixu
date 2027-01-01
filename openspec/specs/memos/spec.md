# memos Specification

## Purpose

Defines the "Memos" section: Markdown notes in the memo folder, organized in categories
(subfolders), with an auto-saving editor, a preview and file operations.

## Requirements

### Requirement: Memo files and categories

Every Markdown file in the memo folder (setting "Memo folder", default `Projects/Memos`, or `项目/备忘录`
with a Chinese interface) and its subfolders SHALL be a memo, except files in the task folder when
it lies inside the memo folder.

#### Scenario: Nested memo
- **GIVEN** the memo folder contains `Ideas/2026/plan.md`
- **THEN** `plan` is a memo

#### Scenario: Default memo folder
- **GIVEN** the setting "Memo folder" was never changed and the interface is English
- **THEN** the memos are read from `Projects/Memos`

#### Scenario: Chinese default memo folder
- **GIVEN** the setting "Memo folder" was never changed and the interface is Chinese
- **THEN** the memos are read from `项目/备忘录`

#### Scenario: Task folder inside the memo folder
- **GIVEN** the memo folder is `Notes` and the task folder is `Notes/Tasks`
- **THEN** `Notes/Tasks/Work.md` is not a memo, while `Notes/idea.md` is

### Requirement: Memo categories

A memo's category SHALL be the name of its folder; memos directly in the memo folder SHALL be
"Uncategorized". The category column SHALL list "All" and every category
(the memo folder's direct subfolders and the folders of existing memos), sorted by name with
"Uncategorized" last, each with its number of memos.

#### Scenario: Categories from folders
- **GIVEN** the memo folder contains `a.md` and `Ideas/b.md`
- **THEN** the categories are "Ideas" (1) and "Uncategorized" (1), and "All" shows 2

#### Scenario: Empty subfolder is a category
- **GIVEN** the memo folder has an empty subfolder `Drafts`
- **THEN** the category column lists "Drafts" with 0 memos

#### Scenario: Category order
- **GIVEN** memos in the categories "Work", "Ideas" and "Uncategorized"
- **THEN** the category column lists "All", "Ideas", "Work", "Uncategorized"

#### Scenario: Nested memo category
- **GIVEN** the memo folder contains `Ideas/2026/plan.md`
- **THEN** the category of `plan` is "2026"

### Requirement: Memo list

The memo list SHALL show the memos of the selected category, newest modification first, with their
name, category and relative modification date, filtered by the header's search box (by name). With no
memo selected, the first one SHALL be opened.

#### Scenario: Search memos
- **WHEN** the user types `meet` in the memo search
- **THEN** only memos whose name contains "meet" are listed

#### Scenario: Newest first
- **GIVEN** the memos `a`, modified yesterday, and `b`, modified today
- **WHEN** "All" is selected
- **THEN** `b` is listed before `a`, each with its name, category and relative modification date

#### Scenario: Selected category
- **GIVEN** the memos `a.md` and `Ideas/b.md`
- **WHEN** the user selects "Ideas"
- **THEN** only `b` is listed

#### Scenario: First memo opened
- **GIVEN** no memo is selected
- **WHEN** "Memos" is shown
- **THEN** the first memo of the list is opened in the editor

### Requirement: Creating memos and categories

"New memo" SHALL ask for a name, replace `\ / : * ? " < > |` by `_`, limit it to 80 characters and
create an empty memo in the selected category (the memo folder for "All" and "Uncategorized"), refusing
an existing name with a notice. "New category" SHALL create a subfolder and select it.

#### Scenario: New memo
- **GIVEN** the category "Ideas" is selected
- **WHEN** the user creates the memo `Book list`
- **THEN** `<memo folder>/Ideas/Book list.md` is created and opened in the editor

#### Scenario: Name is cleaned
- **WHEN** the user creates the memo `a/b: c?`
- **THEN** the memo `a_b_ c_.md` is created

#### Scenario: Name limited to 80 characters
- **WHEN** the user enters a name of 100 characters
- **THEN** the memo's file name has the first 80 characters

#### Scenario: New memo in All
- **GIVEN** the category "All" or "Uncategorized" is selected
- **WHEN** the user creates the memo `Book list`
- **THEN** `<memo folder>/Book list.md` is created

#### Scenario: Existing name
- **GIVEN** a memo `Book list` exists in the selected category
- **WHEN** the user creates the memo `Book list`
- **THEN** no memo is created and the notice "A memo with this name already exists" is shown

#### Scenario: New category
- **WHEN** the user clicks "+ New category" and enters `Recipes`
- **THEN** the folder `<memo folder>/Recipes` is created and the category "Recipes" is selected

### Requirement: Editing memos

The editor SHALL save the memo 600 ms after typing stops and before switching memo, category or
section, closing the view or toggling the preview. The footer SHALL show the length (characters
without whitespace in Chinese, words otherwise) and "Saving…", "Synced" or "Saved HH:MM".
If the web app cannot save the memo while it is open, the footer SHALL show "Not saved" until a later save succeeds, a
notice SHALL say so, and what was typed SHALL stay in the editor.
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

#### Scenario: Memo that cannot be saved in the web app
- **GIVEN** the web app is open and another program has locked the file of the memo `a`
- **WHEN** the user types `mine` in the memo
- **THEN** the footer shows "1 word · Not saved", the editor still holds `mine`, and the notice reads `Couldn't save the memo "a". What you typed is still in the editor.`
- **WHEN** the file is no longer locked and the user types on
- **THEN** the memo is saved and the footer shows the save time

#### Scenario: Rename by the title field
- **WHEN** the user changes the title of the memo `a` to `b`
- **THEN** the file `a.md` is renamed to `b.md`

#### Scenario: Rename to an existing name
- **GIVEN** the memos `a` and `b` exist in the same category
- **WHEN** the user changes the title of `a` to `b`
- **THEN** the file is not renamed and the notice "A memo with this name already exists" is shown

### Requirement: Preview

"Preview" / "Edit" and Ctrl/Cmd+E SHALL toggle a read-only preview that renders headings (`#`–`####`),
blockquotes, checkbox items (`- [ ]`, `- [x]`), bullet items, fenced code blocks and inline code,
bold and italic.

#### Scenario: Toggle with the keyboard
- **WHEN** the user presses Ctrl+E in "Memos"
- **THEN** the memo is saved and shown as a preview

#### Scenario: Toggle with the button
- **WHEN** the user clicks "Preview"
- **THEN** the memo is shown read-only as a preview and the button reads "Edit"
- **WHEN** the user clicks "Edit"
- **THEN** the editor is shown again

#### Scenario: Rendered Markdown
- **GIVEN** a memo containing a heading `## Plan`, a blockquote `> note`, the items `- [ ] open` and `- [x] done`, a bullet `- item`, a fenced code block, inline code `` `x` ``, `**bold**` and `*italic*`
- **WHEN** the preview is shown
- **THEN** each is rendered as a heading, a blockquote, an unchecked and a checked checkbox, a bullet item, a code block, inline code, bold and italic text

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

### Requirement: Goal notes are not memos

Files in the goal folder SHALL NOT be memos when the goal folder lies inside the memo folder (see
goals "Goal notes").

#### Scenario: Goal folder inside the memo folder
- **GIVEN** the memo folder is `Notes` and the goal folder is `Notes/Goals`
- **THEN** `Notes/Goals/Ship v2.md` is a goal and not a memo, while `Notes/idea.md` is a memo
