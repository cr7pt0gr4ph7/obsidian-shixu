# mobile Specification

## Purpose

Defines the layout and interactions on phones (viewport width up to 760 pixels) and touch devices.

## Requirements

### Requirement: Phone layout

In windows up to 760 pixels wide the view SHALL use a single-row header with a menu button, a search
button and a `⋯` button; the sidebar SHALL become a drawer opened by the menu button, with a backdrop
that closes it. Choosing a section, list or tag in the drawer SHALL close it.

In wider windows the header SHALL switch to this phone header on its own, as the last step of
main-view "Header stays on one line", judged at the width it has beside the sidebar. The sidebar
SHALL become the drawer only when, in addition, the view is at most 760 pixels wide; otherwise it
stays beside the board and the phone header shows no menu button. Both SHALL return to the desktop
layout together once the header fits beside the sidebar again. The rest of the view's phone
styles (boards, their filter bar, task groups and the detail drawer) SHALL apply whenever the view is
at most 760
pixels wide, in a window of any width, so a Shixu view placed in a sidebar or a narrow pane looks as
it does on a phone. Dialogs SHALL keep following the window width; task rows follow their own width
(see task-rows).

#### Scenario: Open a list on a phone
- **WHEN** the user taps the menu button and then a list
- **THEN** the drawer closes and the list is shown

#### Scenario: Phone header
- **GIVEN** the view is 400 pixels wide
- **THEN** the header is a single row with a menu button, the section title, a search button and a `⋯` button, and the sidebar is hidden

#### Scenario: Search button
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps the search button
- **THEN** the search box is shown over the board

#### Scenario: Search button in Memos
- **GIVEN** "Memos" is shown and the view is 400 pixels wide
- **WHEN** the user taps the search button
- **THEN** the search box is shown and typing in it filters the memos

#### Scenario: Backdrop closes the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps the backdrop
- **THEN** the drawer closes and the section is unchanged

#### Scenario: Choose a section or tag in the drawer
- **GIVEN** the sidebar drawer is open on a phone
- **WHEN** the user taps "Matrix" or the tag `#work`
- **THEN** the drawer closes and the matrix or the tag filter is shown

#### Scenario: Desktop layout above 760 pixels
- **GIVEN** the view is 1000 pixels wide
- **THEN** the sidebar is shown beside the board and the header shows its desktop controls

#### Scenario: Narrow view in a wide window
- **GIVEN** the window is 1400 pixels wide and the view 700 pixels wide, too narrow for the header of "My day" beside the sidebar
- **THEN** the header is the phone header with the menu button, and the sidebar is a drawer

#### Scenario: Phone header beside the sidebar
- **GIVEN** the window is 1400 pixels wide and the view 900 pixels wide, too narrow for the fully collapsed header of "My day" beside the sidebar
- **THEN** the header is the phone header without the menu button, and the sidebar stays beside the board

#### Scenario: Sidebar beside a header that fits
- **GIVEN** the window is 1400 pixels wide and the view 700 pixels wide
- **WHEN** "Statistics", whose header fits beside the sidebar, is shown
- **THEN** the header keeps its desktop layout and the sidebar stays beside the board

#### Scenario: No switching back and forth
- **GIVEN** the sidebar is a drawer in a view 700 pixels wide
- **WHEN** the header would fit in the full width of the view, but not beside the sidebar
- **THEN** the header stays the phone header and the sidebar stays a drawer

#### Scenario: Boards in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Shixu view was dragged into the right sidebar, 320 pixels wide
- **WHEN** "My day" is shown
- **THEN** the header is the phone header, the sidebar is a drawer and the day cards are laid out as on a phone 320 pixels wide

#### Scenario: Filter bar in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Shixu view is 400 pixels wide
- **WHEN** "All" is shown
- **THEN** its filter bar is a single line that scrolls sideways, as on a phone

#### Scenario: Detail drawer in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Shixu view is 320 pixels wide
- **WHEN** the user clicks a task
- **THEN** the detail drawer covers the whole view, with a "‹ Back" button at the top, and nothing outside the view

#### Scenario: Dialogs follow the window
- **GIVEN** the window is 1400 pixels wide and the Shixu view is 320 pixels wide
- **WHEN** the user opens "New task"
- **THEN** the dialog has its desktop layout

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu that starts with "What now?" (see what-now "Opening What now"),
followed by the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), "Board
layout" or "List layout" ("All", see list-boards "Layout switch", "My day" and "My week"; see planning-boards "Planning board layouts"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode, "Hide
tags" / "Show tags", "Hide lists" / "Show lists" ("My day", "My week" and "My month"), "Hide events" / "Show events"
("My day", "My week", "My month" and "Schedule", while a calendar feed exists), "Show
deadline-only tasks" / "Hide deadline-only tasks" ("Unscheduled"), "Show
groups" / "Hide groups" ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"), "Fit my day", "Re-fit" or "Re-fit from now" as on the board's button ("Schedule", see
planning-boards "Fit my day button"), "Paste" where tasks can be pasted (see task-clipboard "Clipboard
controls") and undo; right after "What now?", while a focus session exists, its entries (see "Focus timer on
phones"). The chosen day span and an active "Completed only" SHALL have the menu's check mark. In the board layout of "My day" and "My week" the menu SHALL offer neither
batch mode nor the groups entry.

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

#### Scenario: Menu in My day
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers "Previous day", "Back to today", "Next day", the day spans, "Board layout", "Copy daily report", "Hide completed" or "Show completed", "Change sort (current: …)", "Batch edit", "Hide tags" or "Show tags", "Hide lists" or "Show lists", "Show groups" or "Hide groups" and, while undo is possible, "Undo: …"

#### Scenario: Menu in My week
- **WHEN** the user opens `⋯` in "My week" on a phone
- **THEN** the menu offers "Previous week", "Back to this week", "Next week" and "Board layout"

#### Scenario: Menu in My month
- **WHEN** the user opens `⋯` in "My month" on a phone
- **THEN** the menu offers "Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report" and "Change sort (current: …)"

#### Scenario: Chosen entry in the menu
- **GIVEN** "My day" shows 3 days on a phone
- **WHEN** the user opens `⋯`
- **THEN** "3 days" has the check mark, and "Today only" and "7 days" have none

#### Scenario: Nothing in the menu
- **GIVEN** "Recently deleted" is empty on a phone and there is nothing to undo
- **THEN** the `⋯` menu holds only "What now?"

#### Scenario: Batch mode from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Deadline-only tasks from the menu
- **GIVEN** "Unscheduled" is shown on a phone and the list `Home` holds `- [ ] a 🗓️ 2026-12-31`
- **WHEN** the user chooses "Show deadline-only tasks" in `⋯`
- **THEN** `a` is shown, and the menu then offers "Hide deadline-only tasks"

#### Scenario: Board layout of All from the menu
- **GIVEN** "All" is shown in the list layout on a phone
- **WHEN** the user chooses "Board layout" in `⋯`
- **THEN** the kanban layout is shown, and the menu then offers "List layout"

#### Scenario: Groups from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Show groups" in `⋯`
- **THEN** group headers are shown, and the menu then offers "Hide groups"

#### Scenario: Fit my day from the menu
- **GIVEN** "Schedule" shows today on a phone, with an open task without a time
- **WHEN** the user chooses "Fit my day" in `⋯`
- **THEN** the timetable preview opens

#### Scenario: Fit my day unavailable
- **GIVEN** "Schedule" shows a day before today on a phone
- **WHEN** the user opens `⋯`
- **THEN** "Fit my day" is disabled

#### Scenario: Board layout from the menu
- **GIVEN** "My week" is shown in the list layout on a phone
- **WHEN** the user chooses "Board layout" in `⋯`
- **THEN** the timeline is shown, and the menu then offers "List layout" and neither "Batch edit" nor "Show groups" or "Hide groups"

#### Scenario: Deadline-only tasks from the menu
- **GIVEN** "Unscheduled" is shown on a phone and the list `Home` holds `- [ ] a 🗓️ 2026-12-31`
- **WHEN** the user chooses "Show deadline-only tasks" in `⋯`
- **THEN** `a` is shown, and the menu then offers "Hide deadline-only tasks"

#### Scenario: What now from the menu
- **GIVEN** "Matrix" is shown on a phone
- **WHEN** the user opens `⋯`
- **THEN** the first entry is "What now?", and choosing it shows the "What now?" screen

#### Scenario: Events from the menu
- **GIVEN** a calendar feed exists and "Schedule" is shown on a phone with events visible
- **WHEN** the user chooses "Hide events" in `⋯`
- **THEN** the events are hidden, and the menu then offers "Show events"

#### Scenario: No feed
- **GIVEN** no calendar feed exists
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers neither "Hide events" nor "Show events"

### Requirement: Touch gestures

On touch devices, swiping the sidebar drawer to the left SHALL close it and swiping the detail drawer
to the right SHALL close it (horizontal movement over 65 pixels and clearly larger than vertical);
long-pressing a task SHALL open its menu; dragging tasks, lists, kanban columns, contexts and memos
SHALL be disabled (their menus, and a memo's "Move to category" selector, move them instead).

#### Scenario: Vertical scroll is not a swipe
- **WHEN** the user scrolls the detail drawer vertically
- **THEN** the drawer stays open

#### Scenario: Swipe the sidebar drawer left
- **GIVEN** the sidebar drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the left with little vertical movement
- **THEN** the drawer closes

#### Scenario: Swipe the detail drawer right
- **GIVEN** the detail drawer is open on a touch device
- **WHEN** the user swipes 100 pixels to the right with little vertical movement
- **THEN** the drawer closes

#### Scenario: Short swipe
- **WHEN** the user swipes the detail drawer 40 pixels to the right
- **THEN** the drawer stays open

#### Scenario: Long-press a task
- **WHEN** the user long-presses a task on a touch device
- **THEN** the task's menu opens

#### Scenario: No dragging on touch
- **GIVEN** a touch device
- **WHEN** the user presses and moves a task row
- **THEN** the task is not dragged to another list, day or quadrant

#### Scenario: No dragging of sidebar entries on touch
- **GIVEN** a touch device, the lists and contexts in their manual order
- **THEN** the lists and contexts of the sidebar, the kanban column headers and the memos cannot be dragged

### Requirement: Detail drawer on phones

On phones the detail drawer SHALL be shown full screen with a "Back" button and its footer buttons
kept visible above the mobile toolbar.

#### Scenario: Back button
- **WHEN** the user taps "‹ Back" in the drawer
- **THEN** pending edits are saved and the drawer closes

#### Scenario: Long subtask in a narrow drawer
- **GIVEN** the view is 390 pixels wide and a task has a subtask whose title is longer than the drawer
- **WHEN** the task is open in the drawer
- **THEN** the title is cut off, the subtask's `×` is in view and the drawer does not scroll sideways

#### Scenario: Full screen drawer
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps a task
- **THEN** the detail drawer covers the whole view, with a "‹ Back" button at the top and its footer buttons visible above the mobile toolbar

### Requirement: Focus timer on phones

On phones the focus chip SHALL be a bar of its own below the header, with the time, the title and the
"Pause" or "Resume" and "Stop" buttons. The `⋯` menu of the task boards SHALL offer "Pause focus" or
"Resume focus" and "Stop focus" while a session exists. "Start focus" SHALL be reached through the long-press menu of a
task and the detail drawer. No status bar item and no system notification SHALL be shown.

#### Scenario: Bar below the header
- **GIVEN** the view is 400 pixels wide and a focus session runs for `Write report`
- **THEN** a bar below the header shows the remaining time, `Write report`, "Pause" and "Stop", and the header itself is unchanged

#### Scenario: Stop from the menu
- **GIVEN** a focus session runs on a phone
- **WHEN** the user opens `⋯` and chooses "Stop focus"
- **THEN** the session stops and its time is recorded

#### Scenario: Start by long-press
- **WHEN** the user long-presses an open task on a phone and chooses "Start focus"
- **THEN** a focus session runs for that task

#### Scenario: Menu while idle
- **GIVEN** no focus session exists
- **WHEN** the user opens `⋯`
- **THEN** the menu has no focus entries
