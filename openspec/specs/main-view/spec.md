# main-view Specification

## Purpose

Defines the Shixu view as a whole: how it is opened, its sections (boards), the header with its
per-section controls, search and tag filtering, view preferences, keyboard shortcuts, the day
rollover and how the view keeps scroll and focus when it updates.

## Requirements

### Requirement: Opening the view

The plugin SHALL add a ribbon icon and the command "Open task panel" that open the Shixu view, and
commands that open it on a given section: "Open My day", "Open All tasks", "Open Eisenhower
matrix", "Open My week", "Open My month", "Open schedule timeline" and "Open statistics & review".
Only one Shixu view SHALL exist: if one is open it SHALL be revealed, otherwise a new tab SHALL be opened. The view SHALL become the
active, focused tab, so that keys such as Escape act on it.

#### Scenario: Open a section by command
- **GIVEN** the Shixu view is open on "My day" in a background tab
- **WHEN** the user runs "Open Eisenhower matrix"
- **THEN** the same tab comes to the front, becomes active and shows the matrix

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring"; Notes — "Memos"; Planning — "My day", "My week", "My month"; Insights —
"Statistics"; plus one section per list (opened from the sidebar). On opening, the view SHALL show
the section chosen in Settings → "Default view" ("My day" by default) and load the lists.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
appearance", and its name; for "My month": the month and year) and, depending on the section:
date navigation (see the boards), the list/board layout switch ("All"), report buttons ("My day",
"My month"), the sort button (not in "Schedule"), the "Batch" button (not in "My month" and
"Schedule") and the "Undo" button (while undo is possible).

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, "Report" (daily report), the sort button, "Batch", the search box, "Hide completed" and `+`

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows "Undo" with the step's label as tooltip

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Hide completed" toggle (or "Completed
only" in "My month") and the `+` button that opens the "New task" dialog. "Memos" SHALL only show
its own search box and "Statistics" none of these controls.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title

### Requirement: Sort mode

The sort button SHALL cycle through "Priority first" (open tasks first, then important+urgent,
important, urgent, normal, then by date with undated last, then by time), "Date first" (open first,
then date, then priority, then time) and "Manual" (open first, otherwise file order; in "My day" and
"My week" by `[order::n]`). The mode SHALL be shared by all boards and saved as the setting
"Default sort order".

#### Scenario: Cycle the sort mode
- **GIVEN** the sort mode is "Priority first"
- **WHEN** the user clicks the sort button twice
- **THEN** the mode is "Manual" and stays so after a restart

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring"; on
by default) and planning boards ("My day", "My week"; on by default). While a search query is
entered, the list boards, "Unscheduled" and "Matrix" SHALL show completed and failed tasks
regardless; a tag filter or quick filter SHALL NOT have this effect.

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

### Requirement: Completed only in My month

"My month" SHALL show a "Completed only" toggle instead of "Hide completed". It SHALL be off each time
the view opens and SHALL NOT be saved in the settings. While it is on, the day stream SHALL show only
completed tasks; failed tasks SHALL be left out.

#### Scenario: Not remembered
- **GIVEN** the user turned "Completed only" on in "My month"
- **WHEN** the user closes and reopens the Shixu view
- **THEN** "Completed only" is off

### Requirement: Search

Typing in the header's search box SHALL filter the tasks of the current board to those whose title,
note, `#tags` or list name contains the text (case-insensitive), or that have such a subtask. The
search SHALL cover the full history, including completed tasks. The `×` button SHALL clear it, and `/`
SHALL focus the search box. On boards without their own filter bar a removable pill SHALL show the
active query.

#### Scenario: Search finds a completed task
- **WHEN** the user types `invoice` in "All"
- **THEN** open and completed tasks mentioning "invoice" are listed, with the completed group expanded

### Requirement: Tag filter

Clicking a tag in the sidebar, a tag chip on a task or a tag pill SHALL filter the task boards to
tasks that have that tag or have a subtask with it; clicking the same tag again SHALL clear the
filter. Selecting a tag while "Memos" or "Statistics" is shown SHALL switch to "All". On boards
without their own filter bar a removable `#tag ×` pill SHALL show the active tag, and the "Tags"
group in the sidebar SHALL show a clear button.

#### Scenario: Filter by tag across lists
- **WHEN** the user clicks `#project` in the sidebar
- **THEN** all boards show only tasks tagged `#project` (directly or through a subtask)

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; `/` focuses the search; `↑`/`↓` select the previous/next
visible task (wrapping around) and open it in the detail drawer; Space completes or reopens the
selected task; Ctrl/Cmd+Z undoes. Keys typed with an input method editor SHALL be ignored.

#### Scenario: Select the next task
- **WHEN** the user presses `↓` with no task selected
- **THEN** the first visible task is opened in the detail drawer

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, leave the zoomed matrix quadrant, leave batch mode, close the detail drawer (saving pending
edits), or clear the search and tag filter. While the view is the active tab, Escape SHALL NOT make
Obsidian switch to another tab.

#### Scenario: Escape closes the drawer
- **GIVEN** a task is open in the detail drawer and no field has focus
- **WHEN** the user presses Escape
- **THEN** pending edits are saved, the drawer closes and the Shixu tab stays active

#### Scenario: Escape in a field
- **GIVEN** the search box has focus
- **WHEN** the user presses Escape
- **THEN** the search box loses focus and nothing else changes

### Requirement: Context defaults for new tasks

The `+` button of the header and `N` SHALL open "New task" with: today's date in "My day" and
"Schedule", the selected day in "My month", today or the chosen day in "Matrix" when that date filter
is active, the shown list in a list section, the matrix's list filter, otherwise the list used for
the previous new task; and the active tag filled in.

#### Scenario: New task in a list
- **GIVEN** the list `Home` is shown and `#errand` is the active tag
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the list `Home` and the tag `#errand` preset

### Requirement: Day rollover

While the view is open, the plugin SHALL check every minute whether the date changed. On a new day
it SHALL run the automatic postponing (if enabled) and redraw, and "My month"'s selected day SHALL
follow if it was the previous day. Within a day it SHALL move the schedule's current-time line.

#### Scenario: Open overnight
- **GIVEN** the view is open on "My day" before midnight
- **WHEN** the date changes
- **THEN** within a minute "My day" shows the new day and overdue open tasks are postponed to it

### Requirement: Stable scroll and focus

When the view redraws after a change, it SHALL keep the scroll positions of the board, its columns,
the detail drawer (for the same task), the memo list and the sidebar, and SHALL return focus to the
same control of the detail drawer or sidebar search box, with the same text selection.

#### Scenario: Add a tag in the drawer
- **GIVEN** the detail drawer is scrolled to the tags
- **WHEN** the user adds a tag
- **THEN** the drawer stays at the same scroll position and the tag input keeps focus

### Requirement: Saving pending edits when leaving

Pending edits in the detail drawer and memo editor SHALL be saved before the view closes, before
the drawer closes and before switching sections, lists or memos.

#### Scenario: Close the tab while typing a note
- **WHEN** the user types in a task's note and immediately closes the Shixu tab
- **THEN** the note is saved to the list file
