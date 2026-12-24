## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: List menu

A list's menu (right-click or `⋯` on a sidebar entry, a list section/column header or the title of the
list's own page) SHALL offer:
"New task" in that list, "Paste" into that list (see task-clipboard "Clipboard controls"), "Icon & color", "Edit defaults" (opens the same dialog with the focus on
the list's default date, see "List defaults in the list dialog"), "Rename list", "Move up / left", "Move down / right",
"Pin to favorites" or "Unpin from favorites", "Save as template…" (see templates "Saving a list as a template"), "Open file" (opens the list file in the editor) and
"Delete list". Once the page's header shows its own `⋯` button (on phones and in narrow views), that
menu SHALL hold these entries instead of a second `⋯` beside the title (see mobile "Mobile overflow
menu").

#### Scenario: Menu on the list's page
- **GIVEN** the list `Work` is shown
- **WHEN** the user clicks `⋯` beside the title, or right-clicks the title
- **THEN** the same list menu opens

#### Scenario: Open the list file
- **WHEN** the user chooses "Open file" in a list's menu
- **THEN** the list's Markdown file opens in the current editor tab

#### Scenario: Menu items
- **WHEN** the user right-clicks the list `Work` in the sidebar
- **THEN** the menu offers "New task", "Paste (Ctrl+V)", "Icon & color", "Edit defaults", "Rename list", "Move up / left", "Move down / right", "Pin to favorites", "Save as template…", "Open file" and "Delete list"

#### Scenario: Pinned list menu
- **GIVEN** the list `Work` is pinned
- **WHEN** the user opens its menu
- **THEN** it offers "Unpin from favorites" instead of "Pin to favorites"

#### Scenario: Menu of a section header
- **WHEN** the user clicks `⋯` in the header of the `Work` column of the kanban board
- **THEN** the same list menu opens

#### Scenario: Save as template in the list menu
- **WHEN** the user opens the menu of the list `Work`
- **THEN** it offers "Save as template…" before "Open file"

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
