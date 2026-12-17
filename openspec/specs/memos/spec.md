# memos Specification

## Purpose

Defines the "Memos" section: Markdown notes in the memo folder, organized in categories
(subfolders), with an auto-saving editor, a preview and file operations.

## Requirements

### Requirement: Memo files and categories

Every Markdown file in the memo folder (setting "Memo folder", default `Shixu/Memos`, or `时序/备忘录`
with a Chinese interface) and its subfolders SHALL be a memo, except files in the task folder when
it lies inside the memo folder.

#### Scenario: Nested memo
- **GIVEN** the memo folder contains `Ideas/2026/plan.md`
- **THEN** `plan` is a memo

### Requirement: Memo categories

A memo's category SHALL be the name of its folder; memos directly in the memo folder SHALL be
"Uncategorized". The category column SHALL list "All" and every category
(the memo folder's direct subfolders and the folders of existing memos), sorted by name with
"Uncategorized" last, each with its number of memos.

#### Scenario: Categories from folders
- **GIVEN** the memo folder contains `a.md` and `Ideas/b.md`
- **THEN** the categories are "Ideas" (1) and "Uncategorized" (1), and "All" shows 2

### Requirement: Memo list

The memo list SHALL show the memos of the selected category, newest modification first, with their
name, category and relative modification date, filtered by the header's search box (by name). With no
memo selected, the first one SHALL be opened.

#### Scenario: Search memos
- **WHEN** the user types `meet` in the memo search
- **THEN** only memos whose name contains "meet" are listed

### Requirement: Creating memos and categories

"New memo" SHALL ask for a name, replace `\ / : * ? " < > |` by `_`, limit it to 80 characters and
create an empty memo in the selected category (the memo folder for "All" and "Uncategorized"), refusing
an existing name with a notice. "New category" SHALL create a subfolder and select it.

#### Scenario: New memo
- **GIVEN** the category "Ideas" is selected
- **WHEN** the user creates the memo `Book list`
- **THEN** `<memo folder>/Ideas/Book list.md` is created and opened in the editor

### Requirement: Editing memos

The editor SHALL save the memo 600 ms after typing stops and before switching memo, category or
section, closing the view or toggling the preview. The footer SHALL show the length (characters
without whitespace in Chinese, words otherwise) and "Saving…", "Synced" or "Saved HH:MM".
Changing the memo's name in the title field SHALL rename the file (refused with a notice if the name
exists).

#### Scenario: Autosave
- **WHEN** the user types in a memo and stops
- **THEN** the file is saved and the footer shows the save time

### Requirement: Preview

"Preview" / "Edit" and Ctrl/Cmd+E SHALL toggle a read-only preview that renders headings (`#`–`####`),
blockquotes, checkbox items (`- [ ]`, `- [x]`), bullet items, fenced code blocks and inline code,
bold and italic.

#### Scenario: Toggle with the keyboard
- **WHEN** the user presses Ctrl+E in "Memos"
- **THEN** the memo is saved and shown as a preview

### Requirement: Moving, opening and deleting memos

The user SHALL be able to move a memo to another category with the "Move to category" selector or by
dragging it onto a category, open it in the editor ("Open note"), and delete it after confirmation
(moved to the trash).

#### Scenario: Drag to a category
- **WHEN** the user drags a memo onto "Ideas"
- **THEN** the file is moved into the `Ideas` folder and a notice confirms it
