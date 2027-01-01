# main-view Specification

## Purpose

Defines the Quiet Tasks view as a whole: how it is opened, its sections (boards), the header with its
per-section controls, search and tag filtering, view preferences, keyboard shortcuts, the day
rollover and how the view keeps scroll and focus when it updates.

## Requirements

### Requirement: Width of the boards

The boards with one column SHALL be centered and at most 820 pixels wide: "All" and the lists in list layout, "Schedule", "Unscheduled",
"Waiting for", "My day" and "My week" in list layout, "Goals", "Recently deleted" and "Activity". "Statistics" MAY be up
to 1040 pixels wide. Boards with columns side by side ("Matrix", "Recurring", "My month", the board layouts) and "Memos" SHALL use the
full width.

#### Scenario: Switching between boards in a wide view
- **GIVEN** the view is 1400 pixels wide
- **WHEN** the user switches from "All" to "Schedule", "My day", "Goals" and "Activity"
- **THEN** each board is 820 pixels wide with its left edge at the same place

### Requirement: Opening the view

The plugin SHALL add a ribbon icon and the command "Open task panel" that open the Quiet Tasks view, and
commands that open it on a given section: "Open My day", "Open All tasks", "Open Eisenhower
matrix", "Open My week", "Open My month", "Open schedule timeline", "Open statistics & review",
"Open Unscheduled", "Open Recurring", "Open Memos", "Open Waiting for", "Open Goals", "Open recently
deleted" and "Open activity".
Only one Quiet Tasks view SHALL exist: if one is open it SHALL be revealed, otherwise a new tab SHALL be opened. The view SHALL become the
active, focused tab, so that keys such as Escape act on it.

The Today panel (see today-panel) is not a Quiet Tasks view: it MAY be open at the same time, and opening
the Quiet Tasks view SHALL leave it as it is. A right-click on the ribbon icon SHALL open a menu with
"Open task panel" and "Open Today panel".

#### Scenario: Open a section by command
- **GIVEN** the Quiet Tasks view is open on "My day" in a background tab
- **WHEN** the user runs "Open Eisenhower matrix"
- **THEN** the same tab comes to the front, becomes active and shows the matrix

#### Scenario: Open from the ribbon
- **GIVEN** no Quiet Tasks view is open
- **WHEN** the user clicks the plugin's ribbon icon or runs "Open task panel"
- **THEN** the Quiet Tasks view opens in a new tab, which becomes the active, focused tab

#### Scenario: Section commands
- **WHEN** the user runs "Open My day", "Open All tasks", "Open Eisenhower matrix", "Open My week", "Open My month", "Open schedule timeline" or "Open statistics & review"
- **THEN** the Quiet Tasks view shows "My day", "All", "Matrix", "My week", "My month", "Schedule" or "Statistics", respectively

#### Scenario: Commands for Unscheduled, Recurring and Memos
- **WHEN** the user runs "Open Unscheduled", "Open Recurring" or "Open Memos"
- **THEN** the Quiet Tasks view shows "Unscheduled", "Recurring" or "Memos", respectively

#### Scenario: Commands for Waiting for, Goals and the history sections
- **WHEN** the user runs "Open Waiting for", "Open Goals", "Open recently deleted" or "Open activity"
- **THEN** the Quiet Tasks view shows "Waiting for", "Goals", "Recently deleted" or "Activity", respectively

#### Scenario: Only one view
- **GIVEN** the Quiet Tasks view is open in a tab
- **WHEN** the user clicks the ribbon icon
- **THEN** that tab is revealed and no second Quiet Tasks view is opened

#### Scenario: Escape acts on the opened view
- **GIVEN** the user opened the Quiet Tasks view by a command and the search box holds `invoice`
- **WHEN** the user presses Escape
- **THEN** the search is cleared and Obsidian does not switch to another tab

#### Scenario: Ribbon menu
- **WHEN** the user right-clicks the plugin's ribbon icon
- **THEN** a menu offers "Open task panel" and "Open Today panel"

#### Scenario: View and Today panel together
- **GIVEN** the Today panel is open in the right sidebar
- **WHEN** the user clicks the ribbon icon
- **THEN** the Quiet Tasks view opens in a tab and the Today panel stays open

### Requirement: Sections

The view SHALL offer these sections, grouped in the sidebar: Tasks — "All", "Matrix", "Schedule",
"Unscheduled", "Recurring", "Waiting for"; Notes — "Memos"; Planning — "My day", "My week", "My month";
Insights — "Statistics", "Goals"; plus one section per list (opened from the sidebar). On opening, the view
SHALL show the section chosen in Settings → "Default view" ("My day" by default) and load the lists.

#### Scenario: Default view
- **GIVEN** the default view is "Matrix"
- **WHEN** the user opens the view
- **THEN** the matrix is shown

#### Scenario: Sidebar groups
- **WHEN** the view is shown
- **THEN** the sidebar shows the group Tasks with "All", "Matrix", "Schedule", "Unscheduled", "Recurring" and "Waiting for", the group Notes with "Memos", the group Planning with "My day", "My week" and "My month", and the group Insights with "Statistics" and "Goals"

#### Scenario: Default view by default
- **GIVEN** the setting "Default view" was never changed
- **WHEN** the user opens the view
- **THEN** "My day" is shown

#### Scenario: Section per list
- **GIVEN** a list `Home`
- **WHEN** the user clicks `Home` in the sidebar
- **THEN** the view shows the section of the list `Home`

#### Scenario: Lists are loaded on opening
- **GIVEN** list files exist in the task folder
- **WHEN** the user opens the view
- **THEN** their lists and tasks are shown

#### Scenario: Goals as the default view
- **GIVEN** the default view is "Goals"
- **WHEN** the user opens the view
- **THEN** the goals are shown

### Requirement: Header

The header SHALL show the section's title (for a single list: its icon, which opens "List
details", and its name and a `⋯` button with the list's menu, see task-lists "List menu"; for "My month": the month and year) and, depending on the section:
date navigation (see the boards) whose ‹ and › buttons are named by the period they go to ("Previous
day", "Next week"), the list/board layout switch ("All", "My day" and "My week"), report buttons ("My day",
"My week", "My month"), the sort button (not in "Schedule"), the "Groups" button ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"; see list-boards "Groups button"), the "Undo" button (while undo is possible), with its icon
(`undo-2`) and label, and last the "Batch" button (in every section with task rows). In every section
the header SHALL also show the "What now?" button (see what-now "Opening What now"): right before `+`
in the sections with tasks, right before "New goal" in "Goals", and last in the other sections. In the board layout of
"My day" and "My week" (see planning-boards "Planning board layouts") the header SHALL show neither
"Batch" nor "Groups".

#### Scenario: Header of My day
- **WHEN** "My day" is shown
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch, "Report" (daily report), the sort button, "Groups", "Batch", the search box, the "Hide completed", tags, lists and dates buttons and `+`

#### Scenario: Names of the date buttons
- **WHEN** "My day", "My week", "My month" or "Schedule" is shown
- **THEN** the tooltips of ‹ and › are "Previous day" and "Next day", "Previous week" and "Next week", "Previous month" and "Next month", or "Previous day" and "Next day", respectively

#### Scenario: Undo button
- **WHEN** the user completes a task
- **THEN** the header shows the "Undo" button, with its icon and label, between "Groups" and "Batch", with the tooltip "Undo (Ctrl+Z)"

#### Scenario: Header of a single list
- **WHEN** the list `Home` is shown
- **THEN** the header title shows the icon and the name of `Home` and a `⋯` button
- **WHEN** the user clicks the icon
- **THEN** "Edit list" opens for `Home`

#### Scenario: Header of My month
- **GIVEN** the interface is English
- **WHEN** "My month" is shown for December 2026
- **THEN** the header title is "Dec 2026", followed by the date navigation, the report buttons, the sort button, "Groups", "Batch", the search box, "Completed only", the tags, lists and dates buttons and `+`

#### Scenario: Header of All
- **WHEN** "All" is shown
- **THEN** the header shows the layout switch, the sort button, "Groups" and "Batch", and no date navigation or report buttons

#### Scenario: Header of Schedule
- **WHEN** "Schedule" is shown
- **THEN** the header shows "Batch" but no sort button

#### Scenario: No Undo button without undo
- **GIVEN** nothing can be undone
- **THEN** the header shows no "Undo" button

#### Scenario: Header of My day in the board layout
- **WHEN** "My day" is shown in the board layout
- **THEN** the header has ‹, "Today", ›, the day span buttons, the layout switch reading "List", "Report", the sort button, the search box, the "Hide completed", tags, lists and dates buttons and `+`, but no "Batch" and no "Groups"

#### Scenario: Header of My week
- **WHEN** "My week" is shown in the list layout
- **THEN** the header has ‹, "This week", ›, the layout switch reading "Board", "Report", the sort button, "Groups" and "Batch"
- **WHEN** the user clicks "Board"
- **THEN** the layout switch reads "List" and "Batch" and "Groups" are no longer shown

#### Scenario: Groups choice is kept
- **GIVEN** a grouping is chosen with "Groups" in the list layout of "My week"
- **WHEN** the user switches to the board layout and back
- **THEN** the grouping is still chosen

#### Scenario: What now button
- **WHEN** "My day" or "Matrix" is shown
- **THEN** the header shows the "What now?" button right before `+`, and "Statistics" shows it as its last button

### Requirement: Header search and toggles

The right side of the header SHALL show the search box, the "Completed only" toggle in "My month",
up to six icon buttons and the `+` button that opens the "New task" dialog. The icon buttons are
"Hide completed" (not in "My month"), which shows a checked box (`square-check-big`) while
completed tasks are shown and an empty box (`square`) while they are hidden; the tags button (`tag`, crossed out as
`tag-off-alt` while tags are hidden);
"Show deadline-only tasks" (`calendar-clock`, only in "Unscheduled"; see unscheduled-board); and the
lists button (`folder`, like the icon before a row's list name, crossed out as `folder-open-off-alt` while list names are hidden; only in "My day", "My week", "My month", "Matrix", "Recurring" and
"Waiting for", whose rows name their list; see task-rows "Tag and list visibility"); the dates button (`calendar`, crossed out as
`calendar-off-alt` while dates are hidden; see task-rows "Date visibility"); and the events button (`calendar`, only in "My day",
"My week", "My month" and "Schedule" and only while a calendar feed exists; see calendar-events
"Events button"). The icons of the tags, lists and dates buttons are always gray. Each other button's icon is blue while what it controls is
shown (completed tasks, deadline-only tasks or calendar events) and gray otherwise; the border stays the same, and
hovering changes only the background, not the icon's color. Each button's tooltip names what a click does: "Hide completed" / "Show
completed", "Hide tags" / "Show tags", "Hide deadline-only tasks" / "Show deadline-only tasks", "Hide lists" /
"Show lists", "Hide dates" / "Show dates", "Hide events" / "Show events". "Memos" SHALL only show its own search box, "Goals" its search box, "Undo" while undo is
possible and "New goal" (see goals "Goals section"), and "Statistics" none of these controls. The "What now?" button
(see "Header") is shown in every section, also in "Memos", "Goals" and "Statistics". What opens below
the search box SHALL lie over the board.

#### Scenario: Statistics header
- **WHEN** "Statistics" is shown
- **THEN** the header shows only its title and the "What now?" button

#### Scenario: Plus opens New task
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** the "New task" dialog opens

#### Scenario: Completed only in My month
- **WHEN** "My month" is shown
- **THEN** the header shows "Completed only" instead of "Hide completed"

#### Scenario: Hide completed button
- **GIVEN** completed tasks are shown
- **THEN** the "Hide completed" button shows a blue checked box with the tooltip "Hide completed"
- **WHEN** the user clicks it
- **THEN** completed tasks are hidden and it shows a gray empty box with the tooltip "Show completed"

#### Scenario: No lists button where rows name no list
- **WHEN** "All" is shown
- **THEN** the header shows the "Hide completed", tags and dates buttons, but no lists button

#### Scenario: Memos header
- **WHEN** "Memos" is shown
- **THEN** the header shows the memos' own search box, but no "Hide completed", tags, lists or dates button and no `+` button for tasks

#### Scenario: Events button with a feed
- **GIVEN** one calendar feed exists
- **WHEN** "My week" is shown
- **THEN** the header shows the events button after the dates button, blue with the tooltip "Hide events"

### Requirement: Header stays on one line

Outside the phone layout the header SHALL stay on one line by collapsing controls, in this order,
as far as needed: first the "Report", sort, "Groups", "Undo", "Batch" and "What now?" buttons show only their icon, then
the day span buttons read "1", "3" and "7", then in batch mode the "Exit batch" button, which keeps its label
through the steps before, shows only its icon, then the `⋯` button appears with the full menu of
mobile "Mobile overflow menu" while "Report", sort, "Batch", "Groups", the "Hide completed", tags,
lists, dates and events buttons, "Completed only" and "Undo" leave the header and only the
search box, the date navigation, the day span buttons, the layout switch, the icon-only "What now?"
button and `+` stay, and last the
header becomes the phone header (see mobile "Phone layout"). Each step keeps the earlier ones, and
the steps are undone as soon as the header fits without them. Collapsed buttons keep their label as
their tooltip.

#### Scenario: Narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header's full labels
- **THEN** "Report", the sort button, "Groups", "Undo", "Batch" and "What now?" show only their icons, before the day span buttons change

#### Scenario: Very narrow pane
- **GIVEN** "My day" is shown in a pane too narrow for the header even with icon-only "Report", sort, "Groups", "Undo" and "Batch" buttons
- **THEN** the day span buttons read "1", "3" and "7"

#### Scenario: Exit batch keeps its label
- **GIVEN** "My day" is shown in batch mode, in a pane too narrow for the header's full labels
- **THEN** "Exit batch" shows its icon and label, while "Report", the sort button, "Groups", "Undo" and "What now?" show only their icons
- **WHEN** the pane becomes too narrow for that label even with the day span buttons reading "1", "3" and "7"
- **THEN** "Exit batch" shows only its icon, with the tooltip "Exit batch (Esc)"

#### Scenario: Menu button before the phone header
- **GIVEN** "My day" is shown in a pane too narrow for the header even with icon-only buttons and short day spans, but wide enough for its search box, date navigation and day spans
- **THEN** the header shows ‹, "Today", ›, the day span buttons, the search box, `⋯`, the "What now?" icon and `+`, and no "Report", sort, "Batch", "Groups", "Hide completed", tags, lists, dates, events or "Undo"
- **WHEN** the user opens `⋯`
- **THEN** it offers the same entries as on a phone, including the date navigation and the day spans

#### Scenario: Phone header when nothing else helps
- **GIVEN** "My day" is shown in a pane too narrow for the header even with all other steps
- **THEN** the header becomes the single-row phone header with search and `⋯` buttons

#### Scenario: Wider pane
- **GIVEN** the header is collapsed
- **WHEN** the pane becomes wide enough for the full labels
- **THEN** the header shows them again

#### Scenario: Sidebar resized
- **GIVEN** "My day" is shown with the sidebar beside the header
- **WHEN** the user drags the sidebar's border, narrowing or widening the header
- **THEN** the header takes or drops collapse steps for the width it has with the sidebar's new width while the border is dragged and after it is released, never wrapping onto a second line

### Requirement: Focused search box

Outside the phone header the search box SHALL be wider while it is focused. Where the header has no
room for the wider box on its line, the "Hide completed", tags, lists, dates and events buttons
SHALL be hidden while the box is focused and the box SHALL take their place, up to all the room left on
the line. They SHALL come back when it loses the focus. Focusing the box SHALL NOT move a control to a
second line or change the header's collapse step (see "Header stays on one line").

#### Scenario: Room for the wider box
- **GIVEN** the header of "My day" has room for the wider search box
- **WHEN** the user focuses the search box
- **THEN** it gets wider and all buttons of the header stay

#### Scenario: No room for the wider box
- **GIVEN** the header of "My day" fits on its line, but not with the wider search box
- **WHEN** the user focuses the search box
- **THEN** the "Hide completed", tags, lists, dates and events buttons are hidden, the search box takes their place, and the header stays on one line
- **WHEN** the search box loses the focus
- **THEN** the buttons are shown again and the box is as wide as before

### Requirement: Sort mode

The sort button SHALL cycle through "Priority first" (open tasks first, then important+urgent,
important, urgent, normal, then by date, earliest first with undated last, then by time, earliest
first with untimed last), "Date first" (open first, then by date, earliest first with undated last,
then by priority, highest first, then by time, earliest first with untimed last) and "Manual" (open first, otherwise file order; in "My day",
"My week", the all-day area of "Schedule" and the Today panel by `[order::n]`). The mode SHALL be shared by all boards and saved
with the settings, so it is kept after a restart. The settings tab SHALL NOT offer it.

#### Scenario: Cycle the sort mode
- **GIVEN** the sort mode is "Priority first"
- **WHEN** the user clicks the sort button twice
- **THEN** the mode is "Manual" and stays so after a restart

#### Scenario: Priority first order
- **GIVEN** the sort mode is "Priority first" and the open tasks `A` (normal, 2026-12-10), `B` (urgent, 2026-12-12), `C` (important, no date), `D` (important and urgent, 2026-12-15), `E` (normal, 2026-12-09) and a completed task `F`
- **THEN** they are listed as `D`, `C`, `B`, `E`, `A`, `F`

#### Scenario: Priority first breaks ties by date and time
- **GIVEN** the sort mode is "Priority first" and three normal open tasks: `A` on 2026-12-10 at 15:00, `B` on 2026-12-10 at 09:00 and `C` without a date
- **THEN** they are listed as `B`, `A`, `C`

#### Scenario: Date first order
- **GIVEN** the sort mode is "Date first" and the open tasks `A` (important, 2026-12-12), `B` (normal, 2026-12-10) and `C` (normal, 2026-12-12) and a completed task `D` dated 2026-12-01
- **THEN** they are listed as `B`, `A`, `C`, `D`

#### Scenario: Manual order
- **GIVEN** the sort mode is "Manual" and a list file with the tasks `A`, `B` (completed) and `C`, in this order
- **THEN** the list board shows `A`, `C`, `B`

#### Scenario: Manual order in My day
- **GIVEN** the sort mode is "Manual" and two tasks on today, `A` with `[order::2]` and `B` with `[order::1]`
- **THEN** "My day" lists `B` before `A`

#### Scenario: Shared by all boards
- **GIVEN** the user switched the sort mode to "Date first" in "All"
- **WHEN** the user opens "Matrix"
- **THEN** the matrix is sorted "Date first" and stays so after a restart

### Requirement: Hide completed tasks

"Hide completed" SHALL hide completed and failed tasks. It SHALL be remembered separately for two
groups of sections: task boards ("All", lists, "Matrix", "Schedule", "Unscheduled", "Recurring",
"Waiting for"; on by default) and planning boards ("My day", "My week"; on by default). While a search query is
entered, the list boards, "Unscheduled" and "Matrix" SHALL show completed and failed tasks
regardless, in the "Completed (n)" group where the board has one (see list-boards "Expanding the completed
group"); a tag filter or quick filter SHALL NOT have this effect. On a board grouped by
status the control SHALL NOT be shown and SHALL have no effect (see list-boards "Status groups").

#### Scenario: Separate per group
- **WHEN** the user turns "Hide completed" off in "All"
- **THEN** "My day" still hides completed tasks

#### Scenario: Search shows completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user searches for `invoice`
- **THEN** completed and failed tasks mentioning "invoice" are shown
- **WHEN** the user clears the search and picks the tag `#billing` instead
- **THEN** only open tasks with that tag are shown

#### Scenario: Failed tasks are hidden too
- **GIVEN** "Hide completed" is on in "All"
- **THEN** neither completed tasks nor failed tasks such as `- [-] Call back` are shown

#### Scenario: On by default
- **GIVEN** a new installation
- **THEN** "Hide completed" is on in the task boards and in "My day" and "My week"

#### Scenario: Shared within a group
- **WHEN** the user turns "Hide completed" off in "My day"
- **THEN** "My week" shows completed tasks too, and "All" still hides them

#### Scenario: Search in Matrix and Unscheduled
- **GIVEN** "Hide completed" is on
- **WHEN** the user searches for `invoice` in "Matrix" or "Unscheduled"
- **THEN** completed and failed tasks mentioning "invoice" are shown

#### Scenario: Quick filter does not show completed tasks
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the user picks the quick filter "Important"
- **THEN** only open important tasks are shown

#### Scenario: Not when grouped by status
- **GIVEN** "Hide completed" is on in "All"
- **WHEN** the list `Home` is shown as a board grouped by status
- **THEN** the header has no "Hide completed" control
- **WHEN** the user switches `Home` to "By list"
- **THEN** the control is shown again and is on

### Requirement: Completed only in My month

"My month" SHALL show a "Completed only" toggle instead of "Hide completed". It SHALL be off each time
the view opens and SHALL NOT be saved in the settings. While it is on, the day stream SHALL show only
completed tasks; failed tasks SHALL be left out.

#### Scenario: Not remembered
- **GIVEN** the user turned "Completed only" on in "My month"
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** "Completed only" is off

#### Scenario: Only completed tasks
- **GIVEN** in December 2026 an open task, a completed task and a failed task
- **WHEN** the user turns "Completed only" on in "My month"
- **THEN** the day stream shows only the completed task

### Requirement: Search

Typing in the header's search box SHALL filter the tasks of the current board to those whose title,
note, `#tags` or list name contains the text (case-insensitive), or that have such a subtask. All task
boards SHALL look at the same places. The search SHALL cover the full history, including completed tasks. The `×` button SHALL clear it, and `/`
or Ctrl/Cmd+F SHALL focus the search box. On boards without their own filter bar a removable pill SHALL show the
active query.

#### Scenario: Search finds a completed task
- **WHEN** the user types `invoice` in "All"
- **THEN** open and completed tasks mentioning "invoice" are listed, the completed ones in the completed group (see list-boards
  "Expanding the completed group")

#### Scenario: Search fields
- **GIVEN** a task `Call bank` with the note `ask about invoice`, a task `Pay` tagged `#invoices`, a task `Review` in the list `Invoices` and a task `Taxes` with the subtask `Send invoice`
- **WHEN** the user types `INVOICE` in "All"
- **THEN** all four tasks are shown

#### Scenario: List name on every board
- **GIVEN** today is 2026-12-05 and the list `Work` holds the open task `Report 📅 2026-12-05`
- **WHEN** the user types `work` in "All", "My day", "My week", "My month", "Matrix" or "Schedule"
- **THEN** `Report` is shown

#### Scenario: Clear the search
- **GIVEN** the search box holds `invoice`
- **WHEN** the user clicks `×`
- **THEN** the search is cleared and all tasks are shown again

#### Scenario: Focus with slash
- **GIVEN** the view has focus and no text field is focused
- **WHEN** the user presses `/`
- **THEN** the search box gets focus
- **AND** in the phone header, where the box is hidden until it is used, it is shown

#### Scenario: Query pill
- **GIVEN** "My day" is shown
- **WHEN** the user searches for `invoice`
- **THEN** a pill with the query is shown, and clicking it clears the search

### Requirement: Matches in other views

During a search, the view SHALL list the top-level tasks of all lists that match the search text but
that the current task board doesn't show, after the board's cards (at the end of the stream of cards
on boards that have one, otherwise below the board), in a compact, grayed out style under the header
"Matches in other views" with their count. The list SHALL ignore the board, the tag filter, the quick
filters and "Hide completed", show open tasks first, show each task's list and date, and list all of
up to 10 matches, otherwise the first 5 followed by the number of further matches. Clicking a task
SHALL open it in the detail drawer. Right-clicking a task, or long-pressing it on a touch device, SHALL open
its task menu (see "Task menu"), without "Move to shelf" and "Move out of shelf". Clicking the number of further matches SHALL
list 5 more of them while at least 10 are left, otherwise all of them; switching the board or changing the search SHALL list the
first matches again. Clicking the header "Matches in other views" SHALL switch to "All" with the search kept and the tag filter
and quick filters cleared. The list SHALL NOT be shown when the board shows every match, or on the notes and statistics boards.
The list SHALL be a region named "Matches in other views" for screen readers, without a tooltip that repeats that name.

#### Scenario: Board without matches
- **GIVEN** the list `Work` holds the undated open task `Send invoice` and the completed task `Pay invoice`
- **WHEN** the user types `invoice` in "My day"
- **THEN** "Matches in other views (2)" lists `Send invoice`, then `Pay invoice` struck through, after the day cards

#### Scenario: Completed match hidden on the board
- **GIVEN** "Hide completed" is on and the task `Pay invoice` was completed today
- **WHEN** the user types `invoice` in "My day" while the list below the progress bar is closed
- **THEN** "Matches in other views (1)" lists `Pay invoice`

#### Scenario: Board with some matches
- **GIVEN** the task `Send invoice` is planned for today and the task `Check invoice` has no date
- **WHEN** the user types `invoice` in "My day"
- **THEN** today's card shows `Send invoice`, and "Matches in other views (1)" lists only `Check invoice`

#### Scenario: Board with every match
- **GIVEN** "All" is shown and the task `Send invoice` exists
- **WHEN** the user types `invoice`
- **THEN** no other matches are listed

#### Scenario: Many other matches
- **GIVEN** 12 tasks mention `invoice` and "My day" shows none of them
- **WHEN** the user types `invoice`
- **THEN** "Matches in other views (12)" lists the first 5 of them, followed by "and 7 more"

#### Scenario: Show more matches
- **GIVEN** 25 tasks mention `invoice`, "My day" shows none of them and the search `invoice` lists the first 5 followed by "and 20 more"
- **WHEN** the user clicks "and 20 more"
- **THEN** the first 10 matches are listed, followed by "and 15 more"
- **WHEN** the user clicks "and 15 more", then "and 10 more"
- **THEN** the first 20 matches are listed, followed by "and 5 more"
- **WHEN** the user clicks "and 5 more"
- **THEN** all 25 matches are listed, without a number of further matches

#### Scenario: Show all matches
- **GIVEN** "My day" is shown with the search `invoice`, the tag filter `#billing` and "Matches in other views" below the board
- **WHEN** the user clicks the header "Matches in other views"
- **THEN** "All" is shown with the search `invoice`, without the tag filter, and lists every match

#### Scenario: No tooltip over the other matches
- **GIVEN** `Send invoice` is listed under "Matches in other views"
- **WHEN** the pointer rests on the list
- **THEN** no tooltip is shown

#### Scenario: Open a match
- **GIVEN** `Send invoice` is listed under "Matches in other views"
- **WHEN** the user clicks it
- **THEN** the task opens in the detail drawer

#### Scenario: Menu of a match
- **GIVEN** `Send invoice` is listed under "Matches in other views" in "My day"
- **WHEN** the user right-clicks it
- **THEN** the task menu opens, without "Move to shelf"

### Requirement: Matching lists

During a search on a task board, the view SHALL show the lists the search finds below "Matches in other views", or in its
place if there are none, in the same compact, grayed out style under the header "Matching lists" with their count.
Words, phrases and regular expressions SHALL be looked for in the list's name, folder included; `list:`, `file:` and
`path:` SHALL find the lists whose tasks they match, and `OR`, `-` and parentheses SHALL combine them. Every other
operator SHALL be ignored. A search without a term that asks for a list, such as `status:open` or `-work`, SHALL list
no lists.

Every matching list SHALL be shown, whatever the board, the chosen context, the filters and "Hide completed", in the
order of "My lists", with the list's icon and the number of its open tasks if there are any. All of up to 10 lists SHALL
be shown, otherwise the first 5 followed by the number of further lists, which works as in "Matches in other views".

Clicking a list SHALL open it and remove the search and the tag, list, goal and quick filters. Right-clicking a list, or
long-pressing it on a touch device, SHALL open the menu it has in the sidebar. Clicking the header "Matching lists" SHALL
open the search box of "My lists" in the sidebar with the text of the search and the focus in it, expanding a collapsed
"My lists" and showing a hidden sidebar (on phones, its drawer). The section SHALL be a region named "Matching lists"
for screen readers, without a tooltip that repeats that name.

#### Scenario: Lists by name
- **GIVEN** the lists `Work`, `Work/Projects` and `Home`, and the task `Fix network` in `Home`
- **WHEN** the user types `work` in "My day"
- **THEN** "Matching lists (2)" shows `Work` and `Work/Projects`, below "Matches in other views"

#### Scenario: No matching list
- **GIVEN** the list `Home` holds the task `Send invoice`
- **WHEN** the user types `invoice`
- **THEN** "Matching lists" is not shown

#### Scenario: Other operators are ignored
- **GIVEN** the lists `Work` and `Home`
- **WHEN** the user searches for `work status:open`
- **THEN** "Matching lists" shows `Work`
- **WHEN** the user searches for `status:open`, then for `-work`
- **THEN** "Matching lists" is not shown

#### Scenario: List operators
- **GIVEN** the lists `Work` and `Work/Projects`
- **WHEN** the user searches for `list:Work`
- **THEN** "Matching lists" shows only `Work`

#### Scenario: List on the board
- **GIVEN** the list `Work` is open
- **WHEN** the user types `work`
- **THEN** "Matching lists" shows `Work`

#### Scenario: Many matching lists
- **GIVEN** 12 lists have `Project` in their names
- **WHEN** the user types `project`
- **THEN** "Matching lists (12)" shows the first 5 of them, followed by "and 7 more"

#### Scenario: Open a matching list
- **GIVEN** the search `work` and the tag filter `#billing` in "My day"
- **WHEN** the user clicks `Work` under "Matching lists"
- **THEN** the list `Work` is open with all of its open tasks, without the search and the tag filter

#### Scenario: Menu of a matching list
- **GIVEN** `Work` is shown under "Matching lists"
- **WHEN** the user right-clicks it
- **THEN** the menu of the list opens, with "Edit list"

#### Scenario: Search the sidebar for lists
- **GIVEN** the search `work status:open`, and "My lists" is collapsed in the hidden sidebar
- **WHEN** the user clicks the header "Matching lists"
- **THEN** the sidebar is shown with "My lists" expanded, its search box holds `work status:open` and has the focus, and only the matching lists are shown below it

### Requirement: Tag filter

Clicking a tag in the sidebar (see sidebar "Filtering from the sidebar"), a tag chip on a task or a tag pill SHALL filter the task boards to
tasks that have that tag (case ignored) or have a subtask with it; clicking the same tag again SHALL clear the
filter. Selecting a tag while "Memos" is shown SHALL switch to "All". Selecting a tag while
"Statistics" is shown SHALL keep "Statistics" shown and filter its figures (see
statistics-and-reports "Statistics filters"). On boards without their own filter bar a removable
`#tag ×` pill SHALL show the active tag, and the "Tags" group in the sidebar SHALL show a clear
button.

#### Scenario: Filter by tag across lists
- **WHEN** the user clicks `#project` in the sidebar
- **THEN** all boards show only tasks tagged `#project` (directly or through a subtask)

#### Scenario: Tag chip on a task
- **WHEN** the user clicks the chip `#project` on a task
- **THEN** the boards show only tasks tagged `#project`

#### Scenario: Click the same tag again
- **GIVEN** the tag filter `#project` is active
- **WHEN** the user clicks `#project` in the sidebar again
- **THEN** the tag filter is cleared

#### Scenario: Tag from Memos switches to All
- **GIVEN** "Memos" is shown
- **WHEN** the user clicks the tag `#project` in the sidebar
- **THEN** "All" is shown, filtered to `#project`

#### Scenario: Tag from Statistics stays in Statistics
- **GIVEN** "Statistics" is shown
- **WHEN** the user clicks the tag `#project` in the sidebar
- **THEN** "Statistics" is still shown, with the pill `#project ×`

#### Scenario: Tag pill and clear button
- **GIVEN** "My day" is shown
- **WHEN** the user picks the tag `#project`
- **THEN** a pill `#project ×` is shown and the "Tags" group in the sidebar shows a clear button
- **WHEN** the user clicks the pill or the clear button
- **THEN** the tag filter is cleared

### Requirement: List filter

On "My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for" the row of an open
top-level task, and in "Waiting for" also that of an open subtask with a row of its own, SHALL show the name of its
list after its tags. Clicking the list name SHALL filter all task boards to the tasks of that list,
like clicking a tag chip filters them by the tag; clicking it again while it is the only filter SHALL
clear the filter. A new task SHALL get the filtered list as its list where no other list applies.
Renaming a list in the view SHALL rename the filter with it, deleting the list SHALL remove the
filter, and a filter on a list that no longer exists SHALL NOT hide any task. The matrix's list
selector SHALL behave the same.

#### Scenario: List name after the tags
- **GIVEN** "My day" is shown and the task `- [ ] a #x 📅 2026-12-05` is in the list `Home`
- **THEN** its row shows `#x` followed by `Home`
- **WHEN** "All" is shown
- **THEN** its row shows `#x` but not the list name

#### Scenario: List name in Matrix, Recurring and Waiting for
- **GIVEN** the list `Home` with the task `- [ ] a #x 🔁 every day [waiting::Bob]` and the task `p` with the subtask `- [ ] s [waiting::Bob]`, and the list `Work` with `- [ ] b 🔁 every day [waiting::Bob]`
- **WHEN** "Matrix", "Recurring" or "Waiting for" is shown
- **THEN** the row of `a` shows `#x` followed by `Home`, and in "Waiting for" the row of `s` shows `Home` too
- **WHEN** the user clicks `Home` on the row of `a`
- **THEN** `b` is no longer shown

#### Scenario: Filter by list
- **GIVEN** "My day" shows tasks of the lists `Home` and `Work`
- **WHEN** the user clicks `Work` on a task row
- **THEN** all boards show only tasks of `Work`

#### Scenario: Click the list again
- **GIVEN** the list filter `Work` is the only filter
- **WHEN** the user clicks `Work` on a task row again
- **THEN** the list filter is cleared

#### Scenario: Filtered list renamed
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the user renames `Work` to `Job`
- **THEN** the pill reads `Job ×` and the tasks of `Job` are shown

#### Scenario: Filtered list deleted
- **GIVEN** the matrix's list selector is on `Work` and the list filter `Work` is active
- **WHEN** the user deletes the list `Work`
- **THEN** no filter is active and the matrix shows the tasks of the other lists

#### Scenario: Filtered list gone from the vault
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the file of `Work` is renamed outside the view
- **THEN** "My day" shows the tasks of all lists

#### Scenario: New task in the filtered list
- **GIVEN** "My week" is shown, filtered to the list `Work`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the list `Work`

### Requirement: Filtering from a task row

A click on a tag chip or list name in a task row SHALL replace the active tag and list filters with
that tag or list, showing only the tasks with that tag or in that list; while it is the only filter,
the click SHALL clear it. A Shift+click SHALL instead add the filter to the active ones, replacing its
opposite (`-#tag` for `#tag` and the other way round), or remove it if it is active already. A task
SHALL be shown if it has all of the tags filtered for and is in one of the lists filtered for. With Ctrl (Cmd on macOS) held, a click and a Shift+click SHALL do the same
with a negative filter, shown as `-#tag` or `-List`, which hides the tasks tagged with the tag (not those with only a subtask tagged with it) or
in the list. While Ctrl or Cmd is held, a tag or list name under the pointer SHALL be highlighted in
red instead of the theme color. On hover a tag chip SHALL show the tooltip "Show only tasks tagged
with #tag" and a list name "Show only tasks from List"; while Ctrl or Cmd is held the tooltips SHALL
read "Show only tasks not tagged with #tag" and "Show only tasks not from List".

#### Scenario: Add a filter with Shift
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user Shift+clicks the list `Work` on a task row
- **THEN** both filters `#x` and `Work` are active, and only tasks tagged `#x` in `Work` are shown

#### Scenario: Remove a filter with Shift
- **GIVEN** "My day" is filtered to `#x` and `Work`
- **WHEN** the user Shift+clicks `#x` on a task row
- **THEN** only the filter `Work` stays active

#### Scenario: A click replaces the filters
- **GIVEN** "My day" is filtered to `#x` and `Work`
- **WHEN** the user clicks `#y` on a task row
- **THEN** only the filter `#y` is active

#### Scenario: Ctrl+Shift+click adds a negative filter
- **GIVEN** "My day" is filtered to `Work`
- **WHEN** the user Ctrl+Shift+clicks `#x` on a task row
- **THEN** the filters `Work` and `-#x` are active

#### Scenario: Ctrl+Shift+click replaces the positive filter
- **GIVEN** "My day" is filtered to `Work` and `#x`
- **WHEN** the user Ctrl+Shift+clicks `#x` on a task row
- **THEN** the filters `Work` and `-#x` are active

#### Scenario: Several lists
- **GIVEN** the list filters `Home` and `Work` are active
- **THEN** the tasks of `Home` and of `Work` are shown
- **WHEN** the user Shift+clicks `#x` on a task row
- **THEN** only the tasks tagged `#x` in `Home` or `Work` are shown

#### Scenario: Exclude a tag
- **GIVEN** "My day" shows `a #x` and `b`
- **WHEN** the user Ctrl+clicks `#x` on the row of `a`
- **THEN** only `b` is shown and the filter bar shows `-#x ×`

#### Scenario: Exclude a list
- **GIVEN** "My day" shows tasks of the lists `Home` and `Work`
- **WHEN** the user Ctrl+clicks `Work` on a task row
- **THEN** only the tasks of `Home` are shown and the filter bar shows `-Work ×`

#### Scenario: Red while Ctrl is held
- **GIVEN** the pointer is over the chip `#x`
- **WHEN** the user holds Ctrl
- **THEN** the chip is red instead of the theme color, and returns to the theme color when Ctrl is released

#### Scenario: Tooltips
- **GIVEN** the interface is English and "My day" shows `a #x` in the list `Home`
- **THEN** the chip `#x` has the tooltip "Show only tasks tagged with #x" and `Home` the tooltip "Show only tasks from Home"
- **WHEN** the user holds Ctrl
- **THEN** the tooltips are "Show only tasks not tagged with #x" and "Show only tasks not from Home"

#### Scenario: Cmd on macOS
- **WHEN** the user Cmd+clicks `#x` on a task row
- **THEN** the filter `-#x` is set, as with Ctrl

### Requirement: Filter pills

Every active tag and list filter SHALL be shown as a removable pill in the filter bar, with an icon for
what it filters by: `hash` in place of the `#` of a tag, and `folder-open` before the name of a list. A
negated filter SHALL have a `-` before the icon. These specs write the pills as `#tag ×`, `List ×`,
`-#tag ×` and `-List ×`. The pill of the search SHALL have the icon `search`. Clicking a pill SHALL
remove only that filter. An active pill SHALL be colored by what it filters by: blue for a tag, amber for
a list, purple for a context and teal for the search; a negated filter SHALL be red whatever it filters by. In the list boards the tag pills of the most used tags show their filters; pills for the
other active filters SHALL follow them. In the matrix the tag selector shows the first tag filter; pills
for the other active filters SHALL follow the matrix filters. On hover, a pill that removes a filter SHALL show the tooltip
"Remove 'filter' filter", with the filter as text (`#tag`, `-List`) or the search text.

#### Scenario: Pill per filter
- **GIVEN** "My day" is shown and filtered to `#x` and the list `Work`
- **THEN** the filter bar shows the pills `#x ×` and `Work ×`
- **WHEN** the user clicks `Work ×`
- **THEN** only the filter `#x` stays active

#### Scenario: Icons of the pills
- **GIVEN** "My day" is filtered to `-#x` and `Work`
- **THEN** the first pill shows `-`, the icon `hash` and `x`, without a `#`, and the second the icon `folder-open` and `Work`

#### Scenario: Colors of the pills
- **GIVEN** the context `Office` is chosen, "My day" is filtered to `#x`, `Work` and `-Home`, and the search holds `report`
- **THEN** the pill of `Office` is purple, `#x` blue, `Work` amber, `-Home` red and the search teal with the icon `search`

#### Scenario: Pill tooltips
- **GIVEN** the interface is English, "My day" is filtered to `-#x` and `Work`, and the search holds `report`
- **THEN** the pills have the tooltips "Remove '-#x' filter", "Remove 'Work' filter" and "Remove 'report' filter"

#### Scenario: Tooltip of an active tag pill
- **GIVEN** "All" is shown, filtered by the tag pill `#x`
- **THEN** the pill `#x` has the tooltip "Remove '#x' filter", and the other tag pills have none

#### Scenario: Pills in the matrix
- **GIVEN** the filters `#x` and `Work` are active
- **WHEN** "Matrix" is shown
- **THEN** its tag selector shows `#x`, and the pill `Work ×` follows the matrix filters
- **WHEN** the user clicks `Work ×`
- **THEN** only the filter `#x` stays active

#### Scenario: List pill in the list boards
- **GIVEN** the list filter `Work` is active
- **WHEN** "All" is shown
- **THEN** a pill `Work ×` follows the tag pills

### Requirement: List pill menu

A right-click on the pill of a list filter in the filter bar, or a long-press on a touch device, SHALL open the menu of
that list with the same entries as on a list name in a task row (see task-rows "List name menu"), also when the filter is
negated, and SHALL keep the filter. Its "Add task" SHALL open the "New task" dialog with the list of the pill and otherwise what
"New task" presets on the board (see "Context defaults for new tasks"). A pill whose list no longer exists SHALL open no menu.

#### Scenario: Entries of the list pill menu
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the user right-clicks the pill `Work ×`
- **THEN** the menu of the list name `Work` opens, with "Show tasks from this list" checked, and the filter stays active

#### Scenario: Turn a list filter around
- **GIVEN** "My day" is filtered to `#x` and `-Work`
- **WHEN** the user chooses "Show tasks from this list" in the menu of the pill `-Work ×`
- **THEN** the filters `#x` and `Work` are active

#### Scenario: Add task from a list pill
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the user chooses "Add task" in the menu of the pill `Work ×`
- **THEN** the "New task" dialog opens with the list `Work` and today's date

#### Scenario: Long-press on a list pill
- **WHEN** the user holds a finger on the pill `Work ×` for 500 ms on a touch device
- **THEN** the menu of the list opens, and the filter stays active

#### Scenario: Pill of a missing list
- **GIVEN** "My day" is filtered to the list `Work`, whose file was removed outside the view
- **WHEN** the user right-clicks the pill `Work ×`
- **THEN** no menu opens

### Requirement: Tag pill menu

A right-click on a tag pill in the filter bar, or a long-press on a touch device, SHALL open a menu about that tag and SHALL
keep the filters as they are. This covers the pills of active tag filters, negated ones included, and the pills of the most
used tags in the list boards, active or not. The menu SHALL hold, in this order: the full name of the tag with its `#`, as a
label; a separator; the label "Modify filter" with "Show tasks with this tag" and "Hide tasks with this tag", which work as in
the menu of a tag in a task row (see task-rows "Tag menu").

#### Scenario: Entries of the tag pill menu
- **GIVEN** "My day" is filtered to `-#x`
- **WHEN** the user right-clicks the pill `-#x ×`
- **THEN** a menu opens with the label `#x`, the label "Modify filter", "Show tasks with this tag" and "Hide tasks with this tag", the last one checked, and the filter stays active

#### Scenario: Hide a most used tag
- **GIVEN** "All" is shown, filtered to the list `Work`
- **WHEN** the user chooses "Hide tasks with this tag" in the menu of the tag pill `#x`
- **THEN** the filters `Work` and `-#x` are active

#### Scenario: Long-press on a tag pill
- **WHEN** the user holds a finger on the pill `#x ×` for 500 ms on a touch device
- **THEN** the menu of the tag opens, and the filter stays active

### Requirement: Nothing matches the search or filters

While a search, a tag, list, goal or quick filter, a filter of the matrix or a chosen context narrows
a board, a board, column, quadrant or card that would otherwise say that it has no tasks SHALL show
"No matches" instead. A day of "My month" SHALL show "No matches" in place of "Free" and "No tasks on
this day" only when it has tasks that are filtered out. "Goals" and "Memos" SHALL show "No matches"
while their search matches nothing. A card that shows the line "Add task" SHALL show no text.

#### Scenario: Search without a match in All
- **GIVEN** "All" is shown in the list layout
- **WHEN** the user searches for `zzz`, which no task mentions
- **THEN** "No matches" is shown

#### Scenario: Boards with an empty text
- **GIVEN** an undated task and a task that waits for `Bob`
- **WHEN** the user searches for `zzz` in "Unscheduled", "Waiting for", "Matrix" and "Recurring"
- **THEN** each of them shows "No matches" and none says that there are no tasks

#### Scenario: Filtered day of My month
- **GIVEN** December 5 has one open task and December 6 has none
- **WHEN** the user searches for `zzz` in "My month" with December 5 selected
- **THEN** the card of December 5 shows "No matches" and that of December 6 "Free"

#### Scenario: Goals and memos
- **GIVEN** the goal `Ship v2` and the memo `Meeting`
- **WHEN** the user searches for `zzz` in "Goals", then in "Memos"
- **THEN** both show "No matches"

### Requirement: Notice when a change hides a task

When a change made through the plugin makes a task that the board showed disappear because of what narrows the board,
a notice SHALL name the task and what hides it: ""Call Bob" is hidden now: filter "#home"". The rule SHALL be the same
for every change (a drop, a move, an edit in the drawer or a dialog, a batch action), checked once after the change.
A notice SHALL be shown when all of this is true:

- the board showed the task (also as a subtask, or as a completed task of a collapsed "Completed" group) before the change and does not show it after it;
- the task still exists and its status (open, completed, failed) is the same;
- one of these hides it: the search ("no match for the search"), a tag, list or goal filter or a quick filter (its
  name), the matrix's "Actionable", the chosen context or "Unassigned", or, for a completed subtask that became a top-level
  task, "Hide completed";
- that filter would hide the task with its former dates and its former list too. So a task that a filter hides only
  because of its new day or list gives no notice: moving it there was the point of the change.

Several tasks hidden by one change SHALL give one notice with their number ("2 tasks are hidden now: …"); subtasks
hidden with their task are not counted. No notice SHALL be shown for a deleted, completed, failed or reopened task, for
a task that leaves the board without one of these reasons (moved to another list, day or card), for an undo, for a list
file changed outside the plugin, or when the user changes the search, a filter, the context or the board. Two views of
the same tasks SHALL NOT repeat the notice, and a view that is not visible SHALL NOT show one.

#### Scenario: Tag filter
- **GIVEN** the filter `#home` shows the task `p #home` with the subtask `s`, and `q #home`
- **WHEN** the user drops `s` on the left half of the line of `q`, which makes it a top-level task
- **THEN** `s` is no longer shown, and the notice reads ""s" is hidden now: filter "#home""

#### Scenario: Edited task
- **GIVEN** the search `buy` shows `Buy milk`
- **WHEN** the user renames the task to `Get milk`
- **THEN** the notice reads ""Get milk" is hidden now: no match for the search"

#### Scenario: Quick filter
- **GIVEN** the quick filter "Important" shows three tasks
- **WHEN** a change makes two of them unimportant
- **THEN** one notice reads "2 tasks are hidden now: filter "Important""

#### Scenario: Chosen context
- **GIVEN** the context "Work" with the tag `work` is chosen and shows `a #work`
- **WHEN** the user removes the tag from `a`
- **THEN** the notice reads ""a" is hidden now: context "Work""

#### Scenario: Completed subtask
- **GIVEN** "Hide completed" is on in "My day" and today's task shows the completed subtask `s`
- **WHEN** a change makes `s` a top-level task
- **THEN** the notice reads ""s" is hidden now: "Hide completed" is on"

#### Scenario: Moved on purpose
- **GIVEN** a list filter for `Home` and the quick filter "Today" show today's tasks of `Home`
- **WHEN** the user moves one to the list `Work`, one to another day, completes one and deletes one
- **THEN** none of them is shown any more, and no such notice is shown

#### Scenario: Undo and filters
- **GIVEN** a task was given the tag `x` and the filter `#x` is chosen afterwards
- **WHEN** the user undoes the tag, or the list file changes outside the plugin
- **THEN** the task is hidden without a notice

### Requirement: Removing all filters

Every filter bar SHALL start with a faint filter icon. While any filter of the shown board is active
(the search, tag and list filters, the quick filter of the list boards, the list and date filters of
the matrix), hovering it SHALL turn it into a "remove filters" icon with the tooltip "Remove all
filters", and clicking it SHALL remove all of them. With no active filter it SHALL do nothing.

#### Scenario: Remove all filters
- **GIVEN** "My day" is filtered to `#x` and `-Work`, and the search holds `report`
- **WHEN** the user clicks the filter icon at the start of the filter bar
- **THEN** no filter is active, the search is empty and the filter bar is hidden

#### Scenario: List boards
- **GIVEN** "All" shows the quick filter "Urgent" and the tag filter `#x`
- **WHEN** the user clicks the filter icon
- **THEN** the quick filter "All" is selected and the tag filter is cleared

#### Scenario: Matrix
- **GIVEN** the matrix is filtered to the list `Work` and "Today"
- **WHEN** the user clicks the filter icon
- **THEN** the matrix shows all lists and dates

#### Scenario: Nothing to remove
- **GIVEN** "All" with the quick filter "All" and no other filter
- **THEN** the filter icon is grayed out and disabled

### Requirement: Filter bar overlay

The filter bar SHALL lie over the top of the board rather than above it, and the board SHALL pad its
content by the bar's height: scrolled to the top, the board SHALL look as if the bar were above it,
and when the bar appears, disappears or changes height while the board is scrolled down, the tasks on
screen SHALL stay where they are. Scrolled content SHALL pass under the translucent bar.

#### Scenario: At the top
- **GIVEN** "My day" is scrolled to the top
- **WHEN** the user clicks a tag chip and the filter bar appears
- **THEN** the first task is shown below the filter bar

#### Scenario: Scrolled down
- **GIVEN** "My day" is scrolled down by 300 pixels
- **WHEN** the filter bar appears, 32 pixels high
- **THEN** the board is scrolled by 332 pixels, so the tasks on screen do not move
- **WHEN** the filter bar disappears again
- **THEN** the board is scrolled back by 300 pixels

#### Scenario: Usable with the drawer open
- **GIVEN** a task is open in the drawer
- **THEN** the filter bar is shown above the drawer's backdrop, and below the drawer

### Requirement: Keyboard shortcuts

While the view has focus and no text field is focused, the plugin SHALL handle: `N` opens "New task"
with defaults from the current section; Shift+`N` opens the "Add task" field of a card (see
inline-add-row "Opening the field"); `/` focuses the search (so does Ctrl/Cmd+F, see "Focusing the search with Ctrl+F"); `↑`/`↓`, pressed without Alt, select the
previous/next visible task (wrapping around; in the sidebar they move the focus, see sidebar "Sidebar by keyboard") and open it in the detail drawer, except in batch mode and where a click only selects (see task-rows "Opening details by double-click"), and
stop once at a task that is shown in several places, at the first of them; Alt+`↑`/`↓` move the
selected task (see task-operations "Moving tasks with the keyboard"); Alt+`→`/`←` make it a subtask of
the task above and a top-level task again (see task-operations "Indenting tasks with the keyboard"); Space completes or reopens the
selected task, except on a focused button or another control that uses the key itself; `F` starts focus on the selected open task, or pauses and resumes the session if that
task is the focused one (see focus-timer "Starting focus"); `W` opens "What now?" (see what-now "Opening What now"); Ctrl/Cmd+X, C and V cut, copy and paste tasks (see task-clipboard); Ctrl/Cmd+Z undoes. While the view is the active tab and no element has the focus (after
opening it by a command, or when the focused element went away, e.g. the checkbox of a task that
completing it hid), the plugin SHALL handle these keys as well. Keys typed with an input method editor
SHALL be ignored.

#### Scenario: Select the next task
- **WHEN** the user presses `↓` with no task selected
- **THEN** the first visible task is opened in the detail drawer

#### Scenario: New task with N
- **GIVEN** the view has focus and "My day" is shown
- **WHEN** the user presses `N`
- **THEN** "New task" opens with today's date

#### Scenario: Wrap around
- **GIVEN** the last visible task is selected
- **WHEN** the user presses `↓`
- **THEN** the first visible task is selected and opened in the detail drawer
- **WHEN** the user presses `↑`
- **THEN** the last visible task is selected again

#### Scenario: Task shown on several days
- **GIVEN** "My day" shows a task on today's and on tomorrow's card, followed by other tasks of tomorrow
- **WHEN** the user presses `↓` repeatedly
- **THEN** each task is selected once, down to the last one, before the first is selected again

#### Scenario: Space on the day progress bar
- **GIVEN** an open task is selected and today's progress bar in "My day" has the focus
- **WHEN** the user presses Space
- **THEN** the list of completed tasks is shown and the selected task stays open

#### Scenario: Complete with Space
- **GIVEN** an open task is selected
- **WHEN** the user presses Space
- **THEN** the task is completed
- **WHEN** the user presses Space again
- **THEN** the task is open again

#### Scenario: Undo with Ctrl+Z
- **GIVEN** the user just deleted a task
- **WHEN** the user presses Ctrl+Z (Cmd+Z on macOS)
- **THEN** the task is restored

#### Scenario: Undo right after completing from the checkbox
- **GIVEN** the user opened "My day" with the "Open my day" command and completed a task by clicking its
  checkbox, which hides the task
- **WHEN** the user presses Ctrl+Z (Cmd+Z on macOS) without clicking anywhere first
- **THEN** the task is open again

#### Scenario: Keys in a text field
- **GIVEN** the search box has focus
- **WHEN** the user types `n`
- **THEN** the letter is entered in the search box and "New task" does not open

#### Scenario: Input method editor
- **GIVEN** the user is composing text with an input method editor
- **WHEN** a key such as Space or `N` is used to compose
- **THEN** the plugin does not handle it as a shortcut

#### Scenario: Add task field with Shift+N
- **GIVEN** the view has focus and "My day" is shown
- **WHEN** the user presses Shift+`N`
- **THEN** the "Add task" field of today's card opens and "New task" does not open

#### Scenario: Shift+N without an Add task line
- **GIVEN** "Matrix" is shown
- **WHEN** the user presses Shift+`N`
- **THEN** nothing happens

#### Scenario: Alt with an arrow key does not select
- **GIVEN** the sort mode is "Manual", the list `Home` shows a, b, c and a is selected
- **WHEN** the user presses Alt+`↓`
- **THEN** a is still the selected task and is shown below b

#### Scenario: Start focus with F
- **GIVEN** the open task `Write report` is selected and no focus session is running
- **WHEN** the user presses `F`
- **THEN** a focus session runs for `Write report`

#### Scenario: Pause with F
- **GIVEN** a focus session runs for the selected task
- **WHEN** the user presses `F`
- **THEN** the session is paused
- **WHEN** the user presses `F` again
- **THEN** the session runs again

#### Scenario: F on a completed task
- **GIVEN** a completed task is selected
- **WHEN** the user presses `F`
- **THEN** nothing happens

#### Scenario: What now with W
- **GIVEN** the view has focus and "Matrix" is shown
- **WHEN** the user presses `W`
- **THEN** the "What now?" screen is shown

### Requirement: Visible keyboard focus

Every button, link, select, checkbox and other control of the plugin's views and dialogs that has the
keyboard focus SHALL be marked with an outline or a glow in the accent color, in the light and the dark
theme. A control focused by a click SHALL NOT be marked.

#### Scenario: Focused controls
- **GIVEN** "All" shows a list with a task
- **WHEN** the user moves the focus with Tab to a header button, the `+` of the list or the task's completion circle
- **THEN** that control has an outline in the accent color

### Requirement: Escape key

Escape SHALL, in this order of precedence: leave a focused text
field, close the detail drawer opened from the "What now?" screen, close the "What now?" screen (see
what-now "Leaving the screen"), leave the zoomed matrix quadrant, cancel a pending cut (see task-clipboard "Cutting tasks"),
close the detail drawer (saving pending edits) or the batch details (without a change), clear the selection of a task whose details are closed, leave batch mode, or clear the search and tag filter.
In "Goals", "Memos", "Recently deleted" and "Activity" the search it clears SHALL be the section's own. While a
menu is open, Escape SHALL close the menu and do nothing else. While a dialog is open, keys SHALL act only in the
dialog, also when nothing in it has the focus. While the view is the active tab,
Escape SHALL NOT make Obsidian switch to another tab.

#### Scenario: Escape closes the drawer
- **GIVEN** a task is open in the detail drawer and no field has focus
- **WHEN** the user presses Escape
- **THEN** pending edits are saved, the drawer closes and the Quiet Tasks tab stays active

#### Scenario: Escape in a field
- **GIVEN** the search box has focus
- **WHEN** the user presses Escape
- **THEN** the search box loses focus and nothing else changes

#### Scenario: Escape leaves the zoomed quadrant first
- **GIVEN** quadrant Ⅱ is zoomed, batch mode is on and a search is entered
- **WHEN** the user presses Escape
- **THEN** all four quadrants are shown, and batch mode and the search are unchanged

#### Scenario: Escape leaves batch mode
- **GIVEN** no field has focus, batch mode is on with two tasks selected and a search is entered
- **WHEN** the user presses Escape
- **THEN** batch mode ends, the selection is cleared and the search is unchanged

#### Scenario: Escape closes the drawer before leaving batch mode
- **GIVEN** batch mode is on with two tasks selected and "Edit details" opened one of them in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the drawer closes and batch mode and the selection stay; a second Escape leaves batch mode

#### Scenario: Escape closes the batch details before leaving batch mode
- **GIVEN** batch mode is on with two tasks selected and their batch details are open
- **WHEN** the user presses Escape
- **THEN** the batch details close and batch mode and the selection stay; a second Escape leaves batch mode

#### Scenario: Escape clears the filters
- **GIVEN** no field has focus, the drawer is closed, the search holds `invoice` and the tag `#billing` is active
- **WHEN** the user presses Escape
- **THEN** the search and the tag filter are cleared

#### Scenario: Escape cancels a cut first
- **GIVEN** no field has focus, the user cut the task a, and another task is open in the detail drawer
- **WHEN** the user presses Escape
- **THEN** the row of a is no longer dimmed, a stays in its list and the drawer stays open
- **WHEN** the user presses Escape again
- **THEN** the drawer closes

#### Scenario: Escape closes What now before anything on the board
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the "What now?" screen is shown
- **WHEN** the user presses Escape
- **THEN** the screen closes, and batch mode, the selection and the search are unchanged

#### Scenario: Escape closes a menu only
- **GIVEN** batch mode is on with two tasks selected, a search is entered and the menu of a task is open
- **WHEN** the user presses Escape
- **THEN** the menu closes, and batch mode, the selection and the search are unchanged
- **WHEN** the user presses Escape again
- **THEN** batch mode ends

#### Scenario: Keys in a dialog don't reach the board
- **GIVEN** batch mode is on with two tasks selected, and the user opened the "New task" dialog and clicked an empty place in it
- **WHEN** the user presses Ctrl+X or W
- **THEN** no task is cut, "What now?" does not open and batch mode stays on

#### Scenario: Escape closes a dialog only
- **GIVEN** batch mode is on with two tasks selected, and the user opened the "New task" dialog and clicked an empty place in it
- **WHEN** the user presses Escape
- **THEN** the dialog closes, and batch mode and the selection are unchanged

#### Scenario: Escape clears the search of a section
- **GIVEN** no field has focus and "Goals", "Memos", "Recently deleted" or "Activity" is shown with a search entered
- **WHEN** the user presses Escape
- **THEN** that search is cleared

### Requirement: Context defaults for new tasks

The `+` button of the header and `N` SHALL open "New task" with: today's date in "My day" and
"Schedule", also while they show another day, the selected day in "My month", today or the chosen day in "Matrix" when that date filter
is active, the shown list in a list section, the matrix's list filter, the list of an active list
filter, otherwise the list used for the previous new task; and the active tag filled in.

#### Scenario: New task in a list
- **GIVEN** the list `Home` is shown and `#errand` is the active tag
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the list `Home` and the tag `#errand` preset

#### Scenario: My day and Schedule
- **GIVEN** today is 2026-12-18
- **WHEN** the user clicks `+` in the header of "My day" or "Schedule"
- **THEN** "New task" opens with the date 2026-12-18

#### Scenario: Another day shown
- **GIVEN** today is 2026-12-18 and "My day" or "Schedule" shows 2026-12-21
- **WHEN** the user clicks `+` in the header or presses `N`
- **THEN** "New task" opens with the date 2026-12-18

#### Scenario: Selected day in My month
- **GIVEN** 2026-12-22 is selected in "My month"
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the date 2026-12-22

#### Scenario: Matrix date and list filters
- **GIVEN** the matrix is filtered to the list `Work` and the day 2026-12-20
- **WHEN** the user clicks `+` in the header
- **THEN** "New task" opens with the list `Work` and the date 2026-12-20

#### Scenario: Previous list otherwise
- **GIVEN** the user's previous new task went to the list `Errands`
- **WHEN** the user clicks `+` in the header of "All"
- **THEN** "New task" opens with the list `Errands` and no date

### Requirement: Day rollover

While Obsidian runs, the plugin SHALL check every minute whether the date changed, whether or not the
view is open. On a new day it SHALL run the automatic postponing (if enabled), and an open view SHALL
redraw and "My month"'s selected day SHALL follow if it was the previous day. Every minute the view
SHALL move the schedule's current-time line.

#### Scenario: Open overnight
- **GIVEN** the view is open on "My day" before midnight
- **WHEN** the date changes
- **THEN** within a minute "My day" shows the new day and overdue open tasks are postponed to it

#### Scenario: My month follows the new day
- **GIVEN** "My month" is open with 2026-12-18, today, selected
- **WHEN** the date changes to 2026-12-19
- **THEN** within a minute 2026-12-19 is selected

#### Scenario: Other selected day stays
- **GIVEN** "My month" is open with 2026-12-25 selected on 2026-12-18
- **WHEN** the date changes to 2026-12-19
- **THEN** 2026-12-25 stays selected

#### Scenario: Current-time line
- **GIVEN** "Schedule" is open
- **WHEN** a minute passes
- **THEN** the current-time line moves to the new time

#### Scenario: No postponing when disabled
- **GIVEN** automatic postponing is off and the view is open overnight
- **WHEN** the date changes
- **THEN** the view shows the new day and overdue tasks keep their dates

### Requirement: Stable scroll and focus

When the view redraws after a change, it SHALL keep the scroll positions of the board, its columns,
the detail drawer (for the same task), the memo list and the sidebar, and SHALL return focus to the
same control of the detail drawer or sidebar search box, with the same text selection. When another
section or list is shown, the board SHALL start at its top, except where a board scrolls to today or
the current time by itself.

#### Scenario: Add a tag in the drawer
- **GIVEN** the detail drawer is scrolled to the tags
- **WHEN** the user adds a tag
- **THEN** the drawer stays at the same scroll position and the tag input keeps focus

#### Scenario: Board and columns keep their scroll
- **GIVEN** "All" is shown in the kanban layout with the board and the `Work` column scrolled
- **WHEN** the user completes a task
- **THEN** the board and the `Work` column keep their scroll positions

#### Scenario: Another section starts at the top
- **GIVEN** "All" is scrolled down
- **WHEN** the user opens "Unscheduled"
- **THEN** its board is shown from the top

#### Scenario: Memo list and sidebar keep their scroll
- **GIVEN** the memo list and the sidebar are scrolled down
- **WHEN** the view redraws after a change
- **THEN** both keep their scroll positions

#### Scenario: Sidebar search keeps focus and selection
- **GIVEN** the sidebar's list search box has focus with `wor` typed and the cursor at the end
- **WHEN** the view redraws
- **THEN** the search box still has focus with the cursor at the same position

### Requirement: Stable suggestion popups

A suggestion popup of an input (lists, tags, folders) SHALL open below the input if it fits there,
else above it if it fits there, else on the side with more room, scrolling. While it stays open and
its suggestions change, it SHALL keep its side and its horizontal position as long as it fits there,
and SHALL only move when it has grown too large for its place. On devices where "Keep suggestion
popups in place" is off in the settings, Obsidian's own placement SHALL be used instead (see settings "Quirks and
workarounds").

#### Scenario: List suggestions stay above while typing
- **GIVEN** the list selector of the detail drawer sits low in the window, so the suggestions of all lists open above it
- **WHEN** the user types part of a list name, leaving few suggestions that would fit below the input
- **THEN** the popup stays above the input, its bottom edge where it was

#### Scenario: Popup moves when it no longer fits
- **GIVEN** a suggestion popup opened below its input with few suggestions
- **WHEN** the suggestions grow until they no longer fit below the input but fit above it
- **THEN** the popup moves above the input

#### Scenario: Popup keeps its horizontal position
- **GIVEN** a suggestion popup was pushed left to stay inside the window, because it is wider than the room right of its input
- **WHEN** the suggestions get narrower
- **THEN** the popup keeps its left edge

### Requirement: Saving pending edits when leaving

Pending edits in the detail drawer and memo editor SHALL be saved before the view closes, before
the drawer closes and before switching sections, lists or memos.

#### Scenario: Close the tab while typing a note
- **WHEN** the user types in a task's note and immediately closes the Quiet Tasks tab
- **THEN** the note is saved to the list file

#### Scenario: Close the drawer while typing
- **WHEN** the user types in a task's title in the detail drawer and immediately closes the drawer
- **THEN** the new title is saved

#### Scenario: Switch sections while typing
- **WHEN** the user types in a task's note and immediately clicks "Matrix" or another list in the sidebar
- **THEN** the note is saved before the other section is shown

#### Scenario: Switch memos while typing
- **WHEN** the user types in a memo and immediately opens another memo
- **THEN** the first memo is saved

### Requirement: Progress indicator for slow saves

When saving changes to the list or memo files takes longer than one second, e.g. "Move to shelf" in
a large vault or on a slow sync folder, the plugin SHALL show an Obsidian notice "Saving changes to tasks…"
with a spinner until the files are written, also when the Quiet Tasks view is not open. The notice SHALL
not close by itself while writes are running, and SHALL close as soon as they are done. Writes of one
action to several files SHALL count as one save and show one notice. Once shown, the indicator SHALL stay at least half a second. Saves that finish within
one second SHALL show nothing. The text SHALL be announced to screen readers.

#### Scenario: Slow save
- **GIVEN** writing the list file takes three seconds
- **WHEN** the user completes a task
- **THEN** "Saving changes to tasks…" appears after one second and disappears once the file is written

#### Scenario: Quick save
- **WHEN** the user completes a task and the list file is written within one second
- **THEN** no saving indicator appears

#### Scenario: Move to shelf on a slow vault
- **GIVEN** writing the list file takes three seconds
- **WHEN** the user chooses "Move to shelf" on a task
- **THEN** "Saving changes to tasks…" appears after one second and disappears once the task is shelved

#### Scenario: Several files at once
- **GIVEN** five selected tasks from three lists, each list file taking half a second to write
- **WHEN** the user moves them to the shelf in batch mode
- **THEN** one "Saving changes to tasks…" notice appears after one second and stays until all three files are written, without flickering in between

#### Scenario: Announced to screen readers
- **WHEN** "Saving changes to tasks…" appears
- **THEN** the notice is a status region, and the spinner is hidden from screen readers

### Requirement: Header mode menus

The header buttons that cycle through modes (the layout button, the grouping button, the sort
button and "Groups") SHALL go to the next mode on a click and SHALL offer all their modes in a menu, with the
current one ticked, when the mouse button is held on them for half a second, on a long press on a
touch device and on a right-click. Choosing a mode in the menu SHALL switch to it directly; the
click that ends a long press SHALL NOT cycle. The tooltip of the layout button, the grouping button and
"Groups" SHALL name the current mode and say so. The menu of "Groups" SHALL have a
separator after "No grouping" and SHALL end with a separator and "Edit rules", which
opens the page "Task groups" of the plugin's settings (see settings "Grouping rule settings"); an Obsidian that can't open
a settings page directly SHALL show the plugin's settings tab.

#### Scenario: Hold the layout button
- **GIVEN** "All" is shown in the List layout
- **WHEN** the user holds the mouse button on the layout button
- **THEN** a menu offers "List", "Board" and "Matrix" with "List" ticked, and the layout is still List
- **WHEN** the user chooses "Matrix"
- **THEN** the Matrix layout is shown

#### Scenario: Hold the other mode buttons
- **WHEN** the user holds the grouping button of "All", the sort button and the layout button of "My week"
- **THEN** they offer "By status" and "By list", "Priority first", "Date first" and "Manual", and "List" and "Board"

#### Scenario: Hold the Groups button
- **GIVEN** "All" is shown with "No grouping"
- **WHEN** the user holds the mouse button on "Groups"
- **THEN** a menu offers "No grouping", "Group by context", "Group by list" and "Group by grouping rules", each with its own icon, with "No grouping" ticked and followed by a separator, then a separator and "Edit rules"
- **WHEN** the user chooses "Group by list"
- **THEN** "Group by list" is chosen

#### Scenario: Edit the grouping rules
- **WHEN** the user opens the menu of "Groups" and chooses "Edit rules"
- **THEN** Obsidian's settings open on the page "Task groups" of the plugin, and the grouping stays as it was

### Requirement: Header button menus

The header's other icon buttons SHALL keep their click and SHALL open a menu below them on the same gestures as the mode
buttons (see "Header mode menus"): holding the mouse button for half a second, a long press on a touch device and a
right-click. The click that ends a hold or long press SHALL do nothing else.

- "Hide completed", tags, lists, dates, "Show deadline-only tasks" and events: the button's two states ("Show …"
  and "Hide …"), with the current one ticked. Choosing the ticked one SHALL change nothing.
- "Report": "Copy daily report", "Copy weekly report" and "Copy monthly report". The report of the shown board SHALL cover
  the period the board shows, the others today, the current week or the current month.
- "Batch": "Batch edit" or "Exit batch mode", and "Select all" (or "Deselect all") for all tasks the board shows.
- "What now?": "What now?", which opens the screen as a click does, and the time hints of the screen, which open it with
  that hint chosen (see what-now "Time hint").
- "Undo": the list of recent actions (see task-operations "List of recent actions at the Undo button").

The buttons that move through dates, `+`, "New goal", the buttons that open a menu, a drawer or the search box on a click,
and "Empty" and "Clear log", which have only one action, SHALL have no such menu.

#### Scenario: Menu of a show/hide button
- **GIVEN** tags are shown in the rows
- **WHEN** the user right-clicks the tags button
- **THEN** a menu offers "Show tags" and "Hide tags" with "Show tags" ticked, and tags are still shown
- **WHEN** the user chooses "Hide tags"
- **THEN** tags are hidden

#### Scenario: Choosing the current state
- **GIVEN** tags are shown in the rows
- **WHEN** the user chooses "Show tags" in the menu of the tags button
- **THEN** tags are still shown

#### Scenario: Another report
- **GIVEN** "My week" shows next week
- **WHEN** the user right-clicks "Report" and chooses "Copy weekly report"
- **THEN** the report of next week is copied
- **WHEN** the user chooses "Copy monthly report" there
- **THEN** the report of the current month is copied

#### Scenario: Select all from the Batch button
- **GIVEN** "All" shows three tasks and batch mode is off
- **WHEN** the user right-clicks "Batch" and chooses "Select all"
- **THEN** batch mode is on and the three tasks are selected

#### Scenario: What now with a time hint
- **WHEN** the user right-clicks "What now?" and chooses "15 min"
- **THEN** the "What now?" screen is shown with "15 min" chosen

#### Scenario: Right-click on Undo
- **GIVEN** the user completed a task
- **WHEN** the user right-clicks "Undo"
- **THEN** the list of recent actions opens at once, and nothing is undone

### Requirement: Menu buttons for context menus

Everything in the view that opens a menu on right-click (or long-press) SHALL also show a `⋯` button
that opens the same menu, so the menu can be found without guessing and reached without a right
mouse button. The button MAY be shown only on hover or focus where the item is one of many (sidebar
entries, task rows, timed tasks, memos). A header MAY go without one when every entry of its menu is also a visible
button next to it, as on the headings of the sidebar groups (see sidebar "Group heading menus"). The list name and the tags in a task
row MAY go without one too (see task-rows "List name menu" and "Tag menu"): the row's `⋯` opens the task menu. So MAY the pills of
lists and tags in the filter bar (see "List pill menu" and "Tag pill menu").
The buttons of the header SHALL go without one (see "Header mode menus" and "Header button menus").
The headers of all cards with a menu (see "Card menus") SHALL show a `⋯` button; the narrow day headings of the
timeline show theirs on hover or focus. On phones, where long-press is the gesture, row buttons MAY be hidden.

#### Scenario: Items with a menu button
- **THEN** the title of a list's page, sidebar lists, folders and tags, task rows (those of goal cards included), the rows of subtasks and links in the drawer, the rows of "Recently deleted", memos, the chips, bars and events of the timeline and of "Schedule", list sections of "All" and "Unscheduled", Kanban column headers, the columns of "Recurring", day cards, "Shelved tasks", the cards of "Waiting for", "All day / no time" in "Schedule", the days of "My month" and matrix quadrants each have a `⋯` button that opens their menu

#### Scenario: Menu button of a day card
- **GIVEN** a day card in "My week" with manually ordered tasks
- **THEN** its header shows the `+`, "Reset manual order" and `⋯` buttons
- **WHEN** the user clicks `⋯`, or right-clicks the header
- **THEN** the menu offers "New task", "Paste tasks from clipboard", "Reset manual order" and "Select all"

#### Scenario: Menu button of a quadrant
- **WHEN** the user clicks the `⋯` button of quadrant Ⅱ
- **THEN** the menu offers "New task", "Paste tasks from clipboard" and "Select all"

### Requirement: Card menus

The menu of a card's header SHALL hold its entries in groups with a separator between them, in this order: "New task";
"Paste tasks from clipboard" (see task-clipboard "Clipboard controls"); "Reset manual order" and "Select all" (see
task-rows "Select all from a card's menu"). A group without entries SHALL leave no separator behind. An entry SHALL be there
only where it applies: "New task" where the card has a `+`, "Paste tasks from clipboard" in the cards that take a paste,
"Reset manual order" in the day cards of "My day" and "My week", "Select all" in every card with batch
checkboxes. The timeline has no batch mode, so its day headings offer no "Select all" and "Shelved tasks" shows no `⋯` there.
The cards of lists have the list menu instead (see task-lists "List menu").

#### Scenario: Columns of Recurring
- **WHEN** the user clicks `⋯` in the header of the "Daily" column of "Recurring", or right-clicks the header
- **THEN** the menu offers "New task", a separator and "Select all"

#### Scenario: Days of My month
- **WHEN** the user clicks `⋯` in the heading of a day of "My month"
- **THEN** the menu offers "New task", "Paste tasks from clipboard" and "Select all", with a separator between each

#### Scenario: Card without other entries
- **WHEN** the user clicks `⋯` in the header of "Shelved tasks", of a card of "Waiting for" or of "All day / no time" in "Schedule"
- **THEN** the menu offers only "Select all"

#### Scenario: Timeline without Select all
- **GIVEN** "My day" is shown in the board layout with a shelved task
- **WHEN** the user opens the menu of a day heading
- **THEN** it offers "New task", a separator and "Paste tasks from clipboard", and "Shelved tasks" has no `⋯` button

### Requirement: Focusing the search with Ctrl+F

While the view is the active tab, Ctrl+F (Cmd+F on macOS) SHALL focus the header's search box and
select its text, in every section that has one, "Memos", "Goals", "Recently deleted" and "Activity"
included. Unlike `/` it SHALL also work while a text field of the view has the focus. In the phone
header, where the box is hidden until it is used, it SHALL be shown. In sections without a search box,
while "What now?" is shown, while a dialog is open and while an input method editor is composing
text, the plugin SHALL leave the key alone.

#### Scenario: Focus with Ctrl+F
- **GIVEN** the search box of "All" holds `abc` and does not have the focus
- **WHEN** the user presses Ctrl+F (Cmd+F on macOS)
- **THEN** the search box gets focus with `abc` selected
- **AND** the same happens in the other sections with a search box

#### Scenario: From a text field
- **GIVEN** a text field of the detail drawer has the focus
- **WHEN** the user presses Ctrl+F
- **THEN** the search box gets focus

#### Scenario: From a field with open suggestions
- **GIVEN** the list field of the detail drawer has the focus and its suggestions are open
- **WHEN** the user presses Ctrl+F
- **THEN** the search box gets focus and the suggestions are closed

#### Scenario: No search box
- **GIVEN** "Statistics" or the "What now?" screen is shown
- **WHEN** the user presses Ctrl+F
- **THEN** the plugin does not handle the key

### Requirement: Shortcuts in tooltips

Every button or other control in the plugin's interface that has a keyboard shortcut SHALL name the
shortcut in its tooltip, in parentheses after the tooltip's text, e.g. "Create task (Ctrl+Enter)".
Ctrl SHALL read Cmd on macOS. A control whose shortcut only works while focus is in its group (such
as the number keys of pill groups) SHALL name it too. Menu items, which have no tooltips, are exempt.

A header control whose action is also a command SHALL in addition name the first hotkey the user
bound to that command in Obsidian's Hotkeys settings, after the fixed key and separated by a comma,
or alone if the control has no fixed key: the `+` button ("New task in current section"), the search
box and the phone layout's search button ("Search tasks"), the "Undo" button ("Undo last change"),
the "Batch" button ("Toggle batch mode"), the "Hide completed" toggle ("Toggle hide completed"), the
layout switch of "All", lists, "My day" and "My week" ("Switch to the next layout"), the "Report" button of "My day" ("Copy
daily report") and the "What now?" button ("What now?"). The "Undo" button of the sections without tasks SHALL name its hotkey as well. In
"Memos", "Goals", "Recently deleted" and "Activity" the search box SHALL name only its fixed keys, `/` and Ctrl+F, since "Search
tasks" leaves these sections for "All". The hotkey SHALL be written with the modifiers Ctrl, Alt and Shift in this order
before the key, joined by "+". A hotkey changed in the settings SHALL be named the next time the
user returns to the view, or moves the pointer or the focus into the header. If Obsidian does not
make the user's hotkeys available, only the fixed keys SHALL be named. A hotkey that is also a fixed
key of the control SHALL be named once.

#### Scenario: Header plus names N
- **THEN** the tooltip of the header's `+` button is "New task (N)"

#### Scenario: Header and board controls
- **GIVEN** the user just completed the task `a`
- **THEN** the "Undo" button's tooltip is "Undo (Ctrl+Z)" and the search box and the phone layout's search button have the tooltip "Search (/, Ctrl+F)"
- **AND** in batch mode the "Exit batch" button has the tooltip "Exit batch (Esc)"
- **AND** in a zoomed matrix quadrant the zoom button has the tooltip "Back to 2×2 (Esc)"
- **AND** in "Memos" the "Preview" button has the tooltip "Preview (Ctrl+E)", and "Edit (Ctrl+E)" while the preview is shown

#### Scenario: Dialog buttons
- **THEN** "Cancel" in the confirmation, text prompt and "Edit list" dialogs has the tooltip "Cancel (Esc)"
- **AND** the confirming button of these dialogs names Enter, e.g. "OK (Enter)", "Delete (Enter)" or "Apply (Enter)"

#### Scenario: Cmd on macOS
- **GIVEN** Obsidian runs on macOS
- **THEN** the "Create task" button of "New task" has the tooltip "Create task (Cmd+Enter)"

#### Scenario: User hotkey after the fixed key
- **GIVEN** the user bound Alt+N to "Quiet Tasks: New task in current section" and Ctrl+Shift+F to "Quiet Tasks: Search tasks"
- **THEN** the tooltip of the header's `+` button is "New task (N, Alt+N)" and the search box has the tooltip "Search (/, Ctrl+F, Ctrl+Shift+F)"

#### Scenario: Hotkey equal to a fixed key
- **GIVEN** the user bound Ctrl+F to "Quiet Tasks: Search tasks"
- **THEN** the search box has the tooltip "Search (/, Ctrl+F)"

#### Scenario: Search box in the other sections
- **GIVEN** the user bound Ctrl+Shift+F to "Quiet Tasks: Search tasks"
- **THEN** the search box has the tooltip "Search (/, Ctrl+F)" in "Memos", "Goals", "Recently deleted" and "Activity"

#### Scenario: User hotkey on a control without a fixed key
- **GIVEN** the user bound Alt+B to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Alt+B)"
- **AND** the "Hide completed" toggle, whose command has no hotkey, names no hotkey

#### Scenario: Layout switch, Hide completed and the daily report
- **GIVEN** the user bound Alt+L to "Quiet Tasks: Switch to the next layout", Alt+H to "Quiet Tasks: Toggle hide completed" and Alt+R to "Quiet Tasks: Copy daily report"
- **THEN** in "All" the layout switch has the tooltip "Layout: List. Click for the next layout, hold to choose one (Alt+L)" and the "Hide completed" toggle "Show completed (Alt+H)" or "Hide completed (Alt+H)"
- **AND** in "My day" the "Report" button has the tooltip "Copy daily report (Alt+R)"

#### Scenario: Exit batch names both
- **GIVEN** the user bound Alt+B to "Quiet Tasks: Toggle batch mode" and batch mode is on
- **THEN** the "Exit batch" button has the tooltip "Exit batch (Esc, Alt+B)"

#### Scenario: Undo with a user hotkey
- **GIVEN** the user bound Alt+U to "Quiet Tasks: Undo last change" and just completed the task `a`
- **THEN** the "Undo" button's tooltip is "Undo (Ctrl+Z, Alt+U)"

#### Scenario: Several hotkeys
- **GIVEN** the user bound Alt+B and then F6 to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Alt+B)"

#### Scenario: User hotkey on macOS
- **GIVEN** Obsidian runs on macOS and the user bound Cmd+Shift+B to "Quiet Tasks: Toggle batch mode"
- **THEN** the "Batch" button's tooltip is "Batch (Cmd+Shift+B)"

#### Scenario: Changed hotkey
- **GIVEN** the "Batch" button's tooltip is "Batch (Alt+B)"
- **WHEN** the user removes the hotkey in Obsidian's Hotkeys settings, closes the settings and moves the pointer over the header
- **THEN** the "Batch" button names no hotkey
- **AND** a hotkey changed while another tab was active is named once the view is the active tab again

#### Scenario: Month report names no hotkey
- **GIVEN** the user bound Alt+M to "Quiet Tasks: Copy monthly report"
- **THEN** the "Report" button of "My month" names no hotkey

#### Scenario: Hotkeys not available
- **GIVEN** Obsidian does not make the user's hotkeys available to the plugin
- **THEN** the tooltip of the header's `+` button is "New task (N)", the "Batch" button names no hotkey and "Exit batch" has the tooltip "Exit batch (Esc)"

#### Scenario: What now button names its key and hotkey
- **GIVEN** the user bound Alt+W to "Quiet Tasks: What now?"
- **WHEN** the user hovers the "What now?" button
- **THEN** its tooltip reads "What now? (W, Alt+W)"

### Requirement: Goal filter

Clicking a goal chip on a task or subtask row SHALL filter the task boards to the tasks that name
that goal or have a subtask naming it, with the same clicks as tag chips (see "Filtering from a task
row"): a click replaces the active tag, list and goal filters or clears the filter if it is the only
one, Shift adds or removes it, and Ctrl (Cmd on macOS) sets a negative filter, which hides the tasks
that name the goal themselves. With several goal filters a task SHALL be shown if it matches all of
them. Active goal filters SHALL be shown as removable pills, `◎ Goal ×` and `-◎ Goal ×`, after the tag
and list pills, and "Remove all filters" SHALL remove them. A goal chip SHALL have the tooltip "Show
only tasks for Goal", or "Show only tasks not for Goal" while Ctrl or Cmd is held. Chips of unknown
goals SHALL NOT filter.

#### Scenario: Filter by goal across lists
- **GIVEN** "My week" shows `a [goal::[[Ship v2]]]` of the list `Work`, `b [goal::[[Ship v2]]]` of the list `Plugin` and `c` without a goal
- **WHEN** the user clicks the chip `◎ Ship v2` on the row of `a`
- **THEN** all boards show `a` and `b` but not `c`, and the filter bar shows `◎ Ship v2 ×`

#### Scenario: Task shown through a subtask
- **GIVEN** the task `Release` without a goal has the subtask `Write changelog [goal::[[Ship v2]]]`
- **WHEN** the goal filter `Ship v2` is active
- **THEN** `Release` is shown

#### Scenario: Click again clears
- **GIVEN** the goal filter `Ship v2` is the only filter
- **WHEN** the user clicks the chip `◎ Ship v2` on a row
- **THEN** the filter is cleared

#### Scenario: Add with Shift
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user Shift+clicks the chip `◎ Ship v2`
- **THEN** the filters `#x` and `◎ Ship v2` are active, and only tasks tagged `#x` that name `Ship v2` are shown

#### Scenario: Two goals
- **GIVEN** the tasks `a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]` and `b [goal::[[Ship v2]]]`
- **WHEN** the goal filters `Ship v2` and `Learn Rust` are active
- **THEN** only `a` is shown

#### Scenario: Exclude a goal
- **GIVEN** "My day" shows `a [goal::[[Ship v2]]]` and `b`
- **WHEN** the user Ctrl+clicks the chip `◎ Ship v2`
- **THEN** only `b` is shown and the filter bar shows `-◎ Ship v2 ×`

#### Scenario: Remove with the pill
- **GIVEN** "My day" is filtered to `◎ Ship v2` and `Work`
- **WHEN** the user clicks the pill `◎ Ship v2 ×`
- **THEN** only the filter `Work` stays active

#### Scenario: Tooltips
- **GIVEN** the interface is English
- **THEN** the chip `◎ Ship v2` has the tooltip "Show only tasks for Ship v2", and "Show only tasks not for Ship v2" while Ctrl is held

#### Scenario: Remove all filters
- **GIVEN** "My day" is filtered to `◎ Ship v2` and `#x`
- **WHEN** the user clicks the filter icon at the start of the filter bar
- **THEN** no filter is active

#### Scenario: Unknown goal
- **GIVEN** the task `a [goal::[[Old goal]]]` with no such note
- **WHEN** the user clicks its dimmed chip
- **THEN** no filter is set

### Requirement: Goal filter presets new tasks

While goal filters are active, "New task" opened with the `+` button of the header or `N` SHALL have
the goals of the positive goal filters chosen, in addition to the other context defaults.

#### Scenario: New task for the filtered goal
- **GIVEN** "My week" is filtered to `◎ Ship v2`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with the goal `Ship v2` chosen

#### Scenario: Negative filter presets nothing
- **GIVEN** "My week" is filtered to `-◎ Ship v2`
- **WHEN** the user presses `N`
- **THEN** "New task" opens with no goal chosen

### Requirement: Focus chip in the header

While a focus session or break exists, the view SHALL show a chip right below the header in every
section, outside the header row so that the header's collapse steps (see "Header stays on one line")
do not change, with the same time and title as the status bar item (see focus-timer "Status bar
item") and buttons for "Pause" or "Resume" and "Stop" ("Skip break" during a break, "Start break"
while a break waits to be started, "While you were away…" while a session waits for that dialog).
Clicking the title SHALL open the focused task in the detail drawer. Only the chip SHALL change every
second. The buttons SHALL name their shortcut in the tooltip where one exists.

#### Scenario: Chip of a running session
- **GIVEN** a countdown for `Write report` has 18 minutes and 42 seconds left
- **WHEN** the user switches from "My day" to "Matrix"
- **THEN** the header of both shows `18:42 · Write report` with "Pause" and "Stop"

#### Scenario: Open the focused task
- **WHEN** the user clicks the title in the chip
- **THEN** the focused task is shown in the detail drawer

#### Scenario: Pause from the chip
- **WHEN** the user clicks "Pause" in the chip
- **THEN** the session is paused and the button reads "Resume"

#### Scenario: No chip while idle
- **GIVEN** no session or break exists
- **THEN** the header shows no chip
