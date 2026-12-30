# mobile Specification

## Purpose

Defines the layout and interactions on phones (viewport width up to 760 pixels) and touch devices.

## Requirements

### Requirement: Phone layout

In windows up to 760 pixels wide the view SHALL use a single-row header with a menu button, a search
button and a `⋯` button; the sidebar SHALL become a drawer opened by the menu button, with a backdrop
that closes it. Choosing a section, list or tag in the drawer SHALL close it.

In wider windows the header SHALL switch to this phone header on its own, as the last step of
main-view "Header stays on one line", judged at the width it has beside the sidebar. In a view at most 760 pixels wide it
SHALL also switch when the board would get less than 360 pixels beside the sidebar, however short the header is
(as in "Statistics"). The sidebar
SHALL become the drawer only when, in addition, the view is at most 760 pixels wide; otherwise it
stays beside the board and the phone header shows no menu button. Both SHALL return to the desktop
layout together once the header and the board fit beside the sidebar again. The rest of the view's phone
styles (boards, their filter bar, task groups and the detail drawer) SHALL apply whenever the view is
at most 760
pixels wide, in a window of any width, so a Quiet Tasks view placed in a sidebar or a narrow pane looks as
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

#### Scenario: Board too narrow beside the sidebar
- **GIVEN** the window is 1400 pixels wide, the view 520 pixels wide and the sidebar 196 pixels wide
- **WHEN** "Statistics", whose header fits beside the sidebar, is shown
- **THEN** the header is the phone header with the menu button, the sidebar is a drawer and the board has the full width of the view

#### Scenario: No switching back and forth
- **GIVEN** the sidebar is a drawer in a view 700 pixels wide
- **WHEN** the header would fit in the full width of the view, but not beside the sidebar
- **THEN** the header stays the phone header and the sidebar stays a drawer

#### Scenario: Boards in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view was dragged into the right sidebar, 320 pixels wide
- **WHEN** "My day" is shown
- **THEN** the header is the phone header, the sidebar is a drawer and the day cards are laid out as on a phone 320 pixels wide

#### Scenario: Filter bar in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view is 400 pixels wide
- **WHEN** "All" is shown
- **THEN** its filter bar is a single line that scrolls sideways, as on a phone

#### Scenario: Detail drawer in a narrow view
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view is 320 pixels wide
- **WHEN** the user clicks a task
- **THEN** the detail drawer covers the whole board below the header, with a "‹ Back" button at the top, and nothing outside the view

#### Scenario: Dialogs follow the window
- **GIVEN** the window is 1400 pixels wide and the Quiet Tasks view is 320 pixels wide
- **WHEN** the user opens "New task"
- **THEN** the dialog has its desktop layout

### Requirement: Mobile overflow menu

The `⋯` button SHALL open a menu that starts with "What now?" (see what-now "Opening What now"),
followed by the section's secondary actions: date navigation (previous /
back to today, this week or this month / next), the day span and daily report ("My day"), the weekly report ("My week"), "Board
layout" or "List layout" ("All", see list-boards "Layout switch", "My day" and "My week"; see planning-boards "Planning board layouts"), "Completed
only" and the monthly report ("My month"), "Hide/Show completed", the sort mode, batch mode, "Hide
tags" / "Show tags", "Hide lists" / "Show lists" ("My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for"), "Hide dates" / "Show dates", "Hide events" / "Show events"
("My day", "My week", "My month" and "Schedule", while a calendar feed exists), "Show
deadline-only tasks" / "Hide deadline-only tasks" ("Unscheduled"), "No grouping", "Group by context", "Group by list" and
"Group by grouping rules" ("All", single lists, "Unscheduled", "Recurring", "My day", "My week" and
"My month"), "Fit my day", "Re-fit" or "Re-fit from now" as on the board's button ("Schedule", see
planning-boards "Fit my day button"), "Paste tasks from clipboard" where tasks can be pasted (see task-clipboard "Clipboard
controls"), on a list's page "Select all" (see task-rows "Select all from a card's menu") and the entries of the list's menu from "Edit list" to "Delete list" (see
task-lists "List menu") and undo; right after "What now?", while a focus session exists, its entries (see "Focus timer on
phones"). In "Activity" the views "Changes" and "Recently deleted" SHALL follow "What now?" under the heading "View mode", which can't be chosen. The chosen day span, the chosen grouping, the shown view of "Activity" and an active "Completed only" SHALL have the menu's check mark. In the board layout of "My day" and "My week" the menu SHALL offer neither
batch mode nor the groupings of "Groups".

#### Scenario: Daily report on a phone
- **WHEN** the user opens `⋯` in "My day" and chooses "Copy daily report"
- **THEN** the report is copied

#### Scenario: Menu in My day
- **WHEN** the user opens `⋯` in "My day" on a phone
- **THEN** the menu offers "Previous day", "Back to today", "Next day", the day spans, "Board layout", "Copy daily report", "Hide completed" or "Show completed", "Change sort (current: …)", "Batch edit", "Hide tags" or "Show tags", "Hide lists" or "Show lists", "Hide dates" or "Show dates", "No grouping", "Group by context", "Group by list", "Group by grouping rules" and, while undo is possible, "Undo: …"

#### Scenario: Menu in My week
- **WHEN** the user opens `⋯` in "My week" on a phone
- **THEN** the menu offers "Previous week", "Back to this week", "Next week", "Board layout" and "Copy weekly report"

#### Scenario: Menu in My month
- **WHEN** the user opens `⋯` in "My month" on a phone
- **THEN** the menu offers "Previous month", "Back to this month", "Next month", "Completed only", "Copy monthly report", "Change sort (current: …)" and "Batch edit"

#### Scenario: Chosen entry in the menu
- **GIVEN** "My day" shows 3 days on a phone
- **WHEN** the user opens `⋯`
- **THEN** "3 days" has the check mark, and "Today only" and "7 days" have none

#### Scenario: Nothing in the menu
- **GIVEN** "Recently deleted" is empty on a phone and there is nothing to undo
- **THEN** the `⋯` menu holds only "What now?" and the views of "Activity", "Changes" and "Recently deleted", under the heading "View mode"

#### Scenario: Menu on a list's page
- **GIVEN** the list `Work` is shown on a phone
- **WHEN** the user opens `⋯`
- **THEN** the menu also offers "Select all", "Edit list", "Move up / left", "Move down / right", "Pin to favorites", "Open file" and "Delete list", and there is no second `⋯` beside the title

#### Scenario: Batch mode from the menu
- **GIVEN** "All" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Batch mode in My month and Schedule
- **GIVEN** "My month" or "Schedule" is shown on a phone
- **WHEN** the user chooses "Batch edit" in `⋯`
- **THEN** batch mode starts, and the menu then offers "Exit batch mode"

#### Scenario: Deadline-only tasks from the menu
- **GIVEN** "Unscheduled" is shown on a phone and the list `Home` holds `- [ ] a 🗓️ 2026-12-31`
- **WHEN** the user chooses "Show deadline-only tasks" in `⋯`
- **THEN** `a` is shown, and the menu then offers "Hide deadline-only tasks"

#### Scenario: Board layout of All from the menu
- **GIVEN** "All" is shown in the list layout on a phone
- **THEN** `⋯` offers "List", "Board" and "Matrix", and "By status" and "By list"
- **WHEN** the user chooses "Board" in `⋯`
- **THEN** the kanban layout is shown, and the menu then ticks "Board" and "By list"

#### Scenario: Groups from the menu
- **GIVEN** "All" is shown on a phone
- **THEN** `⋯` offers "No grouping", "Group by context", "Group by list" and "Group by grouping rules"
- **WHEN** the user chooses "Group by grouping rules"
- **THEN** the headers of the grouping rules are shown, and the menu then ticks "Group by grouping rules"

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
- **THEN** the timeline is shown, and the menu then offers "List layout" and neither "Batch edit" nor "No grouping" or another entry of "Groups"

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
long-pressing a task or a memo SHALL open its menu; dragging tasks, lists, kanban columns, contexts and memos
SHALL be disabled (their menus, and the "Move to category" selector of the open memo, move them instead).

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

On phones the detail drawer SHALL cover everything below the header, which SHALL stay visible, with a
"Back" button at its top and its footer buttons kept visible above the mobile toolbar.

#### Scenario: Back button
- **WHEN** the user taps "‹ Back" in the drawer
- **THEN** pending edits are saved and the drawer closes

#### Scenario: Long subtask in a narrow drawer
- **GIVEN** the view is 390 pixels wide and a task has a subtask whose title is longer than the drawer
- **WHEN** the task is open in the drawer
- **THEN** the title is cut off, the subtask's `×` is in view and the drawer does not scroll sideways

#### Scenario: Drawer below the header
- **GIVEN** the view is 400 pixels wide
- **WHEN** the user taps a task
- **THEN** the detail drawer covers the whole board below the header, which stays visible, with a "‹ Back" button at the top and its footer buttons visible above the mobile toolbar

### Requirement: "New task" dialog on phones

In windows up to 760 pixels wide the buttons of the "New task" dialog ("Keep open", "Cancel", "Create as
done", "Create task") SHALL stay visible at the bottom of the dialog while its fields scroll behind them.
While the on-screen keyboard is shown, the dialog SHALL end above it, and a field that gets the focus
SHALL be scrolled to above the buttons.

#### Scenario: Buttons stay while the fields scroll
- **GIVEN** the "New task" dialog is open in a window of 390 × 700 pixels
- **WHEN** the user scrolls its fields from the top to the end
- **THEN** all four buttons are visible the whole time, and at the end the last field stands above them

#### Scenario: Buttons above the keyboard
- **GIVEN** the "New task" dialog is open on a phone
- **WHEN** the user taps the title and the on-screen keyboard appears
- **THEN** the dialog ends above the keyboard with its buttons visible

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

### Requirement: Swipe to complete

On touch devices, swiping a task row to the right SHALL move the row with the finger and uncover a
strip with a check mark and "Complete", or "Reopen" for a completed or failed task. Past 72 pixels
the strip SHALL turn solid green and the device SHALL vibrate briefly. Releasing past 72 pixels
SHALL act like tapping the row's circle (see task-rows "Row actions"); releasing earlier SHALL
move the row back and change nothing. A swipe SHALL NOT open the detail drawer.

#### Scenario: Complete by swiping
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user swipes the row of `a` 100 pixels to the right and lifts the finger
- **THEN** `a` is completed and the detail drawer stays closed

#### Scenario: Strip while swiping
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user has moved the row of `a` 40 pixels to the right
- **THEN** a strip with "Complete" shows left of the row
- **WHEN** the user moves on to 80 pixels
- **THEN** the strip is solid green

#### Scenario: Short swipe to the right
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user swipes the row of `a` 50 pixels to the right and lifts the finger
- **THEN** the row moves back and `a` stays open

#### Scenario: Swiping back before lifting
- **GIVEN** a touch device and the open task `a`
- **WHEN** the user moves the row of `a` 100 pixels to the right, back to 30 pixels and lifts the finger
- **THEN** `a` stays open

#### Scenario: Reopen by swiping
- **GIVEN** a touch device and the completed task `a`
- **WHEN** the user swipes the row of `a` 100 pixels to the right
- **THEN** the strip reads "Reopen" and `a` is open again

#### Scenario: Swipe a subtask
- **GIVEN** a touch device and the expanded task `a` with the open subtask `b`
- **WHEN** the user swipes the row of `b` 100 pixels to the right
- **THEN** `b` is completed and `a` stays open

### Requirement: Swipe tray

On touch devices, swiping a task row to the left SHALL move the row with the finger and reveal a
tray at the row's right end with a `⋯` button. Releasing after more than 40 pixels SHALL leave the
tray open; releasing earlier SHALL move the row back. Tapping `⋯` SHALL close the tray and open
the task menu (see task-rows "Task menu"). The tray SHALL close without any change when the user
taps anywhere else, including the row itself, when the board scrolls, when a swipe starts on
another row, or when the row is swiped back to the right. At most one tray SHALL be open.

#### Scenario: Reveal the tray
- **GIVEN** a touch device and the task `a`
- **WHEN** the user swipes the row of `a` 80 pixels to the left and lifts the finger
- **THEN** the row stays moved to the left with a `⋯` button at its right end, and `a` is unchanged

#### Scenario: Open the menu from the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user taps `⋯`
- **THEN** the task menu of `a` opens and the tray closes

#### Scenario: Short swipe to the left
- **GIVEN** a touch device and the task `a`
- **WHEN** the user swipes the row of `a` 30 pixels to the left and lifts the finger
- **THEN** the row moves back and no tray is shown

#### Scenario: Tap the row to close the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user taps the row of `a`
- **THEN** the tray closes and the detail drawer does not open

#### Scenario: Scrolling closes the tray
- **GIVEN** the tray of `a` is open
- **WHEN** the user scrolls the board
- **THEN** the tray closes

#### Scenario: One tray at a time
- **GIVEN** the tray of `a` is open
- **WHEN** the user swipes the row of `b` to the left
- **THEN** the tray of `a` closes and the tray of `b` opens

#### Scenario: Tray of a subtask
- **GIVEN** a touch device and the expanded task `a` with the subtask `b`
- **WHEN** the user swipes the row of `b` to the left and taps `⋯`
- **THEN** the task menu of `b` opens

### Requirement: Swipe recognition

A touch on a task row SHALL become a swipe when one finger has moved 10 pixels and its horizontal
distance is more than 1.5 times its vertical distance; otherwise the touch SHALL be left to
scrolling and SHALL NOT become a swipe later. A touch that starts within 24 pixels of the left or
right edge of the screen SHALL NOT become a swipe. A recognized swipe SHALL cancel the long press,
SHALL NOT scroll the board, and the tap that ends it SHALL NOT act on the row, its circle, chips
or links. While the system asks for reduced motion, the row SHALL follow the finger but SHALL move
back or away without animation.

#### Scenario: Vertical scroll over rows
- **GIVEN** a touch device
- **WHEN** the user moves a finger 100 pixels down and 20 pixels to the right over a task row
- **THEN** the board scrolls, the row does not move sideways and the task is unchanged

#### Scenario: Diagonal movement
- **GIVEN** a touch device
- **WHEN** the user moves a finger 100 pixels to the right and 80 pixels down over a task row
- **THEN** the task is not completed

#### Scenario: Scroll that turns sideways
- **GIVEN** a touch device
- **WHEN** the user moves a finger 60 pixels down over a task row and then 120 pixels to the right without lifting it
- **THEN** the task is not completed and no tray opens

#### Scenario: Touch at the screen edge
- **GIVEN** a touch device and a task row that reaches the left edge of the screen
- **WHEN** the user starts a swipe to the right 10 pixels from the left edge of the screen
- **THEN** the row does not move and the task is not completed

#### Scenario: No long press during a swipe
- **GIVEN** a touch device
- **WHEN** the user moves a row 30 pixels to the right and holds it there for a second
- **THEN** no task menu opens

#### Scenario: Swipe starting on a tag chip
- **GIVEN** a touch device and the task `a #work`
- **WHEN** the user swipes the row 100 pixels to the right starting on the chip `#work`
- **THEN** `a` is completed and no tag filter is set

#### Scenario: Reduced motion
- **GIVEN** a touch device that asks for reduced motion
- **WHEN** the user swipes a row 50 pixels to the right and lifts the finger
- **THEN** the row is back in place at once, without sliding

### Requirement: Where swipes apply

Swipes on task rows SHALL apply only while the primary pointer is coarse,
"Swipe actions" is on (see settings "Working with tasks") and the row is a task row or subtask row in the
Quiet Tasks view. They SHALL NOT apply in batch mode, while a title is edited in place, to rows inside a
board that scrolls sideways, to calendar entries of "My month", to tasks placed on a timeline, or
in the today panel. Where swipes do not apply, a horizontal movement SHALL do what it did before.
The long press SHALL keep opening the task menu everywhere.

#### Scenario: Mouse on a narrow window
- **GIVEN** a desktop window 400 pixels wide with a mouse
- **WHEN** the user presses on a row and moves the mouse to the right
- **THEN** the row is dragged as before and the task is not completed

#### Scenario: Tablet in the wide layout
- **GIVEN** a tablet 1000 pixels wide showing "My day"
- **WHEN** the user swipes a row 100 pixels to the right
- **THEN** the task is completed

#### Scenario: Board that scrolls sideways
- **GIVEN** a tablet showing "All" in the board layout with more columns than fit
- **WHEN** the user moves a finger 100 pixels to the left over a task row
- **THEN** the board scrolls sideways and no tray opens

#### Scenario: Batch mode
- **GIVEN** a touch device and batch mode is on
- **WHEN** the user swipes a row 100 pixels to the right
- **THEN** the task is not completed and no strip is shown

#### Scenario: Setting turned off
- **GIVEN** a touch device and "Swipe actions" is off
- **WHEN** the user swipes a row 100 pixels to the right or to the left
- **THEN** the task is not completed and no tray opens

#### Scenario: Month calendar
- **GIVEN** a touch device showing "My month"
- **WHEN** the user moves a finger sideways over a task in a day cell
- **THEN** the task is not completed and no tray opens

#### Scenario: Long press still opens the menu
- **GIVEN** a touch device and "Swipe actions" is on
- **WHEN** the user holds a task row for 500 ms without moving
- **THEN** the task menu opens
