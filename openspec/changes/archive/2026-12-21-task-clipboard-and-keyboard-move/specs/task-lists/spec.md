## MODIFIED Requirements

### Requirement: List menu

A list's menu (right-click or `⋯` on a sidebar entry or a list section/column header) SHALL offer:
"New task" in that list, "Paste" into that list (see task-clipboard "Clipboard controls"), "Icon & color", "Rename list", "Move up / left", "Move down / right",
"Pin to favorites" or "Unpin from favorites", "Open file" (opens the list file in the editor) and
"Delete list".

#### Scenario: Open the list file
- **WHEN** the user chooses "Open file" in a list's menu
- **THEN** the list's Markdown file opens in the current editor tab

#### Scenario: Menu items
- **WHEN** the user right-clicks the list `Work` in the sidebar
- **THEN** the menu offers "New task", "Paste (Ctrl+V)", "Icon & color", "Rename list", "Move up / left", "Move down / right", "Pin to favorites", "Open file" and "Delete list"

#### Scenario: Pinned list menu
- **GIVEN** the list `Work` is pinned
- **WHEN** the user opens its menu
- **THEN** it offers "Unpin from favorites" instead of "Pin to favorites"

#### Scenario: Menu of a section header
- **WHEN** the user clicks `⋯` in the header of the `Work` column of the kanban board
- **THEN** the same list menu opens
