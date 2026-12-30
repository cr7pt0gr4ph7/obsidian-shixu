# task-rows Specification

## Purpose

Defines how a task is shown as a row on every board and what the user can do with it there:
complete it, open it, rename it, expand its subtasks, use its menu, drag it, and select it in
batch mode.

## Requirements

### Requirement: Row content

A task row SHALL show a completion circle in its list's color (`✓` for completed, `✕` for failed),
the title with `[[wikilinks]]` rendered as clickable links (`[[target|alias]]` shows the alias), the
number of completed subtasks (`1/3`) if it has subtasks, and right-aligned meta information. Where the
row is at most 480 pixels wide, or on phones, the meta information SHALL be shown on a second line below
the title instead, so the title keeps the row's full width. In a wider row the title SHALL keep the
width it needs, up to 40% of the row; meta information that doesn't fit beside that SHALL go below the
title. The completion circle SHALL be named after what it does, "Complete" or "Reopen"; that of a completed or
failed task shown for a day has the tooltip of planning-boards "Completed tasks of a day" as its name and what it does
as its description.

#### Scenario: Wikilink with alias
- **WHEN** a task is titled `Read [[Book notes|notes]]`
- **THEN** the row shows "Read notes" with "notes" as a link

#### Scenario: Circle states
- **GIVEN** the red list `Work` with an open, a completed and a failed task
- **THEN** their circles are red, the completed one shows `✓` and the failed one `✕`

#### Scenario: Name of the circle
- **GIVEN** an open and a completed task
- **THEN** the circle of the open one is named "Complete" and that of the completed one "Reopen"

#### Scenario: Much meta information in a wide row
- **GIVEN** a row wider than 480 pixels whose tags, list and date take up most of its width
- **THEN** the title stays readable and the meta information is shown below it

#### Scenario: Plain wikilink
- **WHEN** a task is titled `Read [[Book notes]]`
- **THEN** the row shows "Read Book notes" with "Book notes" as a link

#### Scenario: Subtask count
- **GIVEN** a task with three subtasks, one of them completed
- **THEN** its row shows `1/3`

#### Scenario: No count without subtasks
- **GIVEN** a task without subtasks
- **THEN** its row shows no subtask count

### Requirement: Row meta information

For an
open task the meta SHALL be: a note icon (tooltip: the note), a link icon (see `task-links`), its tags as chips, on the boards
that mix lists (see main-view "List filter") the name of its list after a small folder icon, the repeat rule
(`↻ Weekly`), its date (relative, e.g. "Today", "Tomorrow", a weekday, `12/9 Wed`) with its time,
a multi-day range, or "From <date>" for a start date only, and "Postponed N days" if it was postponed
or is overdue. Overdue dates SHALL be highlighted.

#### Scenario: Overdue task
- **GIVEN** today is 2026-12-05 and auto-postpone is off
- **WHEN** the row of `- [ ] a 📅 2026-12-03` is shown
- **THEN** its date is highlighted as overdue and it shows "Postponed 2 days"

#### Scenario: Note icon
- **GIVEN** a task with the note lines `first` and `second`
- **THEN** its row shows a note icon with the tooltip `first` / `second`

#### Scenario: Tags and repeat rule
- **GIVEN** the interface is English and the task `- [ ] a #work 🔁 every week`
- **THEN** its row shows the chip `#work` and `↻ Weekly`

#### Scenario: Relative dates
- **GIVEN** the interface is English and today is Saturday 2026-12-05
- **THEN** a task dated 2026-12-05 shows "Today", one dated 2026-12-06 "Tomorrow", one dated 2026-12-09 "Wed" and one dated 2026-12-16 "12/16 Wed"

#### Scenario: Date with time
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-06 ⏰ 09:30` is shown
- **THEN** its meta shows "Tomorrow 09:30"

#### Scenario: Multi-day range
- **GIVEN** the task `🛫 2026-12-08 📅 2026-12-10` is shown in "All"
- **THEN** its meta shows `12/8~12/10 · 3 days`

#### Scenario: Start date only
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 🛫 2026-12-06` is shown
- **THEN** its meta shows "From Tomorrow"

#### Scenario: Postponed task not overdue
- **GIVEN** today is 2026-12-05
- **WHEN** the row of `- [ ] a 📅 2026-12-05 [postponed::3]` is shown
- **THEN** it shows "Postponed 3 days" and its date is not highlighted

### Requirement: Tag and list visibility

The header's tags button SHALL hide or show the tag chips of all task rows, and its lists button
the list names in the rows of "My day", "My week", "My month", "Matrix", "Recurring" and "Waiting for". Both are shown by default, apply
to every board and are remembered as settings. Hiding them changes only the rows, not filtering
or search.

#### Scenario: Hide tags
- **GIVEN** the task `- [ ] a #work 📅 2026-12-05` is shown in "My day"
- **WHEN** the user clicks the tags button ("Hide tags")
- **THEN** its row shows no `#work` chip, the button's icon is the crossed-out `tag-off-alt` and gray as before, its tooltip is "Show tags", and every other board shows no tag chips either

#### Scenario: Hide lists
- **GIVEN** the task `a` of the list `Home` is shown in "My day"
- **WHEN** the user clicks the lists button ("Hide lists")
- **THEN** its row no longer names `Home`, the button's icon is the crossed-out `folder-open-off-alt` and gray as before, and its tooltip is "Show lists"

#### Scenario: Hide lists in Matrix, Recurring and Waiting for
- **GIVEN** "Matrix", "Recurring" or "Waiting for" shows the task `a` of the list `Home`
- **WHEN** the user clicks the lists button ("Hide lists")
- **THEN** its row no longer names `Home`

#### Scenario: Remembered after a restart
- **GIVEN** the user hid tags and lists
- **WHEN** Obsidian restarts
- **THEN** task rows still show no tags and no list names

### Requirement: Hidden tags on rows

Task rows SHALL show no chip for the tags hidden in the settings (see settings "Hidden tag settings"), in every board and in
the Today panel, whatever the header's tags button says. The task details and the task's line keep showing all tags.

#### Scenario: Hidden tag on a row
- **GIVEN** `#work` is hidden with its sub-tags, and the task `- [ ] a #work/calls #home` exists
- **THEN** its row shows only the chip `#home`, and its details list `#work/calls` too

### Requirement: Date visibility

The header's dates button SHALL hide or show what the rows of open tasks say about when a task is planned or due: its
date with its time, range or start date, its deadline and "Postponed N days". Dates are shown by default. The choice
applies to every board and is remembered as a setting. Hiding dates changes only the rows, not sorting, grouping,
filtering or search. The repeat rule and the meta of completed and failed tasks SHALL stay.

#### Scenario: Hide dates
- **GIVEN** the task `- [ ] a 📅 2026-12-05 [postponed::3]` is shown in "My day" on 2026-12-05
- **WHEN** the user clicks the dates button ("Hide dates")
- **THEN** its row shows neither "Today" nor "Postponed 3 days", the button's icon is the crossed-out `calendar-off-alt` and gray as before, its tooltip is "Show dates", and every other board shows no dates either

#### Scenario: Place of the dates button
- **WHEN** "My day" is shown
- **THEN** the dates button is right after the lists button

#### Scenario: Completed tasks keep their date
- **GIVEN** dates are hidden
- **WHEN** a task completed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Completed 2026-12-05 Sat"

#### Scenario: Dates stay hidden after a restart
- **GIVEN** the user hid dates
- **WHEN** Obsidian restarts
- **THEN** task rows still show no dates

### Requirement: Meta of completed tasks

For a completed or failed task the meta SHALL be
"Completed <date> <weekday>" or "Failed <date> <weekday>". Open important and urgent tasks SHALL be
marked by priority color.

#### Scenario: Completed task
- **WHEN** a task completed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Completed 2026-12-05 Sat"

#### Scenario: Failed task
- **WHEN** a task failed on Saturday 2026-12-05 is shown
- **THEN** its meta reads "Failed 2026-12-05 Sat"

#### Scenario: No tags or dates for completed tasks
- **WHEN** the row of `- [x] a #work 📅 2026-12-03 ✅ 2026-12-05` is shown
- **THEN** its meta shows only "Completed 2026-12-05 Sat"

#### Scenario: Priority color
- **GIVEN** an open important and urgent task and an open normal task
- **THEN** the first row is marked with the color of quadrant Ⅰ and the second has no priority color

### Requirement: Row actions

Clicking the circle SHALL complete or reopen the task. Clicking the row SHALL open it in the detail
drawer, except on the subtask count and chevron, which toggle the subtasks instead (see
"Subtasks in rows"). Clicking a wikilink SHALL open the linked note. Clicking a tag chip or list name SHALL filter
by it, as in "Filtering from a task row" of the main view. Double-clicking the title SHALL edit it in place (see "Editing a title by
double-click"): Enter or leaving the field saves a changed, non-empty title (read with quick add, see "Quick add in a row's
title field"), Escape cancels.

#### Scenario: Rename in place
- **WHEN** the user double-clicks a title, types `New title` and presses Enter
- **THEN** the task is saved with the title `New title`

#### Scenario: Complete with the circle
- **WHEN** the user clicks the circle of an open task
- **THEN** the task is completed, and clicking the circle again reopens it

#### Scenario: Open the drawer
- **WHEN** the user clicks the row outside the circle, links and chips
- **THEN** the task opens in the detail drawer

#### Scenario: Open a wikilink
- **WHEN** the user clicks the link "notes" in `Read [[Book notes|notes]]`
- **THEN** the note `Book notes` opens and the drawer does not open

#### Scenario: Tag chip toggles the filter
- **WHEN** the user clicks the chip `#work` twice
- **THEN** the tag filter `#work` is set and cleared again

#### Scenario: Leave the field to save
- **WHEN** the user double-clicks a title, types `New title` and clicks elsewhere
- **THEN** the task is saved with the title `New title`

#### Scenario: Escape cancels renaming
- **WHEN** the user double-clicks the title `Old`, types `New` and presses Escape
- **THEN** the task keeps the title `Old`

#### Scenario: Empty title not saved
- **WHEN** the user double-clicks the title `Old`, clears it and presses Enter
- **THEN** the task keeps the title `Old`

### Requirement: List name menu

A right-click on the list name of a task row, or a long-press on a touch device, SHALL open a menu about that list in
place of the task menu. It SHALL hold, in this order: the name of the list, as a label; "Add task"; a
separator; the label "Modify filter" with "Show tasks from this list" and "Hide tasks from this list"; a separator; "Edit
list", "Open list" and "Open file". The rest of the row SHALL keep opening the task menu.

"Add task" SHALL open the "New task" dialog with what is known from the row: its list, the day of the card it is in, and
what the board's `+` presets there: importance and urgency in "Matrix", today and the repeat rule in "Recurring", the status in
"All" grouped by status. "Show tasks from this list" SHALL add the list to the active filters, and "Hide tasks from this
list" the negative filter, each replacing its opposite and leaving the other filters active, like a Shift+click on the
name (see main-view "Filtering from a task row"). The entry of an active filter SHALL be checked, and choosing it SHALL
remove the filter. "Edit list" SHALL open the "Edit list" dialog (see task-lists "List appearance dialog"), "Open list" its page
(see also sidebar "Opened list in sight"), and "Open file" its file.

#### Scenario: Entries of the list name menu
- **WHEN** the user right-clicks the list name `Work` in a row of "My day"
- **THEN** a menu opens with the label `Work`, "Add task", the label "Modify filter", "Show tasks from this list", "Hide tasks from this list", "Edit list", "Open list" and "Open file", and the task menu does not open

#### Scenario: Add task beside the row's
- **GIVEN** the card of tomorrow in "My week" shows a task of the list `Work`
- **WHEN** the user chooses "Add task" in the menu of its list name
- **THEN** the "New task" dialog opens with the list `Work` and tomorrow's date

#### Scenario: Add task in a quadrant
- **GIVEN** "Matrix" shows an important task that is not urgent, of the list `Work`
- **WHEN** the user chooses "Add task" in the menu of its list name
- **THEN** the "New task" dialog opens with the list `Work`, important and not urgent

#### Scenario: Add task in Recurring
- **GIVEN** "Recurring" shows a task that repeats every week, of the list `Work`
- **WHEN** the user chooses "Add task" in the menu of its list name
- **THEN** the "New task" dialog opens with the list `Work`, today's date and the repeat rule "every week"

#### Scenario: Show and hide a list
- **GIVEN** "My day" is filtered to `#x`
- **WHEN** the user chooses "Hide tasks from this list" in the menu of the list name `Work`
- **THEN** the filters `#x` and `-Work` are active

#### Scenario: Remove the filter again
- **GIVEN** "My day" is filtered to `Work`
- **WHEN** the user opens the menu of the list name `Work`
- **THEN** "Show tasks from this list" is checked, and choosing it removes the filter

#### Scenario: Edit and open the list
- **WHEN** the user chooses "Edit list", "Open list" or "Open file" in the menu of the list name `Work`
- **THEN** the "Edit list" dialog of `Work`, the page of `Work`, or the file of `Work` opens

#### Scenario: Long-press on the list name
- **WHEN** the user holds a finger on the list name `Work` for 500 ms on a touch device
- **THEN** the menu of the list name opens, and the task menu does not

### Requirement: Tag menu

A right-click on a tag of a task row, or a long-press on a touch device, SHALL open a menu about that tag in place of the
task menu. It SHALL hold, in this order: the full name of the tag with its `#`, as a label; a separator; the label "Modify
filter" with "Show tasks with this tag" and "Hide tasks with this tag", which work on the tag filter as the entries of the
list name do on the list filter (see "List name menu"); a separator; and "Remove tag", which SHALL remove the tag from
this task only. In batch mode "Remove tag" SHALL NOT be offered.

#### Scenario: Entries of the tag menu
- **WHEN** the user right-clicks the tag `#work/office` in a row
- **THEN** a menu opens with the label `#work/office`, the label "Modify filter", "Show tasks with this tag", "Hide tasks with this tag" and "Remove tag", and the task menu does not open

#### Scenario: Show and hide a tag
- **GIVEN** "My day" is filtered to the list `Work`
- **WHEN** the user chooses "Hide tasks with this tag" in the menu of `#x`
- **THEN** the filters `Work` and `-#x` are active

#### Scenario: Remove a tag from the task
- **GIVEN** the tasks `a` and `b` both have the tags `#x` and `#y`
- **WHEN** the user chooses "Remove tag" in the menu of `#x` in the row of `a`
- **THEN** `a` keeps only `#y`, and `b` keeps both tags

#### Scenario: Tag menu in batch mode
- **GIVEN** batch mode is on
- **WHEN** the user right-clicks a tag in a row
- **THEN** the menu has no entry "Remove tag"

#### Scenario: Long-press on a tag
- **WHEN** the user holds a finger on a tag for 500 ms on a touch device
- **THEN** the menu of the tag opens, and the task menu does not

### Requirement: Editing a title by double-click

A double-click with a mouse or pen on a task row's title SHALL edit the title in place (see "Row actions") without
opening the task's details, in the detail drawer of the Quiet Tasks view and in the dialog of the Today panel alike. A
single click on the title SHALL therefore open the details only after a short wait (300 ms) without a second click, or
as soon as the pointer is pressed elsewhere. Clicks on the rest of the row SHALL open them at once, and so SHALL a tap
on a touchscreen, also on the title: touch never edits a title in place, while a mouse connected to a phone does.
Shift+click, Ctrl+click and clicks in batch mode SHALL act at once and never edit. On devices where the setting
"Edit task titles by double-click" is off (see settings, "Working with tasks"), a click on the title SHALL open the details at once
and a double-click SHALL NOT edit the title.

#### Scenario: Double-click edits without opening the details
- **WHEN** the user double-clicks the title of `a` in the Quiet Tasks view or in the Today panel
- **THEN** the title of `a` is edited in its row, and neither the detail drawer nor the details dialog opens

#### Scenario: Single click on the title
- **WHEN** the user clicks the title of `a` once
- **THEN** the details of `a` open after 300 ms

#### Scenario: Click elsewhere during the wait
- **WHEN** the user clicks the title of `a` and right after it the row of `b`, both in the Quiet Tasks view
- **THEN** the detail drawer shows `b` and stays with `b`

#### Scenario: Tap on a touchscreen
- **WHEN** the user taps the title of `a` with a finger
- **THEN** the details of `a` open at once, and a second tap does not edit the title

#### Scenario: Double-click editing off
- **GIVEN** "Edit task titles by double-click" is off on this device
- **WHEN** the user double-clicks the title of `a`
- **THEN** the details of `a` open at the first click and the title is not edited

### Requirement: Opening details by double-click

On devices where the setting "Open task details by double-click" is on (off by default, see settings "Working with tasks"), a
click or tap on a task row of the Quiet Tasks view SHALL only select the task, at once, and a double-click or double tap
SHALL open its details. A double-click on the title SHALL edit the title where "Edit task titles by double-click" does so, and
otherwise open the details like one on the rest of the row. `↑`, `↓` and pasting SHALL also only select a
task, unless details are open: then those of the newly selected task are shown. Enter SHALL open the details of the selected
task, except on a focused button or link. The task SHALL stay selected when its details close; Escape then clears the selection.

The keys and commands for the selected task SHALL act on a task that is only selected as long as the board shows it, and
otherwise do nothing. Batch mode, "What now?", the Today panel, the entries of "Schedule" and of the timeline, and lists of completed
tasks and other matches SHALL keep their clicks. "Edit details" SHALL always open the details.

#### Scenario: Click and double-click
- **GIVEN** the setting is on
- **WHEN** the user clicks the row of a, then the row of b
- **THEN** b is selected and the detail drawer stays closed
- **WHEN** the user double-clicks the row of c
- **THEN** the details of c open

#### Scenario: Double-click on the title
- **GIVEN** the setting is on
- **WHEN** the user double-clicks the title of b
- **THEN** the title is edited in its row and the details stay closed
- **WHEN** "Edit task titles by double-click" is off and the user double-clicks the title of b
- **THEN** the details of b open

#### Scenario: Double tap
- **GIVEN** the setting is on
- **WHEN** the user taps the title of b twice with a finger
- **THEN** the first tap selects b and the second opens its details

#### Scenario: With the keyboard
- **GIVEN** the setting is on and no task is selected
- **WHEN** the user presses `↓` twice
- **THEN** the second task is selected and the details are closed
- **WHEN** the user presses Enter, then `↓`
- **THEN** the details show the third task
- **WHEN** the user presses Escape twice
- **THEN** first the details close and the task stays selected, then no task is selected

#### Scenario: Selected task out of sight
- **GIVEN** the setting is on and a task of `Home` is selected
- **WHEN** the user shows the list `Work` and presses Space
- **THEN** no task is completed

#### Scenario: Off by default
- **GIVEN** a new installation
- **WHEN** the user clicks a row once
- **THEN** its details open

### Requirement: Quick add in a row's title field

The field that edits a task row's title and the field of "Move to new task" SHALL understand the quick-add syntax. In
an edited title, tags SHALL be read anywhere and everything else only in the text added at the end (see quick-add-parsing
"Editing a title"); the text typed for a new task SHALL be read as a whole. What was read SHALL be given to the task when
the field is saved (see task-operations "Quick add in an edited title"). While the user types, chips below the field
SHALL show what will be read, as in the "New task" dialog (see quick-add-parsing "Live preview"); they SHALL be hidden
while nothing is recognized or the title is unchanged. Escape SHALL change nothing.

#### Scenario: Tag typed in a title
- **GIVEN** the task `- [ ] Call Anna #work`
- **WHEN** the user double-clicks the title, changes it to `Call #phone Anna` and presses Enter
- **THEN** the task is titled `Call Anna` and tagged `work` and `phone`

#### Scenario: Date and time added at the end
- **GIVEN** today is 2026-12-05
- **WHEN** the user double-clicks the title `Call Anna`, changes it to `Call Anna tomorrow 3pm` and presses Enter
- **THEN** the task is titled `Call Anna`, dated 2026-12-06 and timed 15:00

#### Scenario: Preview below the field
- **WHEN** the user types `Call Anna tomorrow #phone` in the title field of `Call Anna`
- **THEN** chips for tomorrow's date and `#phone` are shown below the field, and Escape leaves the task as it was

#### Scenario: Title of a new task
- **GIVEN** the task `Plan trip` with the subtask `Book hotel`
- **WHEN** the user chooses "Move to new task" on `Book hotel`, types `Hotel tomorrow #travel` and presses Enter
- **THEN** the new task is titled `Hotel`, dated tomorrow and tagged `travel`

### Requirement: Checking animation

Checking an open task with its circle, on a task row or a Schedule board event, SHALL first fill the
circle in its color with a ✓ and play a short pop (about 280 ms). A task row SHALL start to slide out
to the right while the circle still pops, just before its peak (about 70 ms after the click), until it is
past the right edge of the list section, column or card it is in (about 240 ms), and the rows below
it SHALL then move up into the space it leaves (about 200 ms). The task SHALL be completed and saved
at the click, but the view SHALL show it as open until these steps are done, so rows that leave the
open tasks when completed stay in place until the animation has played. Clicks on the circle while it
plays SHALL be ignored, and completing the task in another way while it plays SHALL leave it completed.
Reopening a task SHALL happen at once, and so SHALL checking when the system asks for reduced motion or
the setting "Animate completing a task" is off on this device (see settings, "Working with tasks"). If the
completion can't be saved, the task SHALL show as open again (see "Failed saves" in task-lists).

#### Scenario: Pop before completing
- **WHEN** the user clicks the circle of an open task on the Tasks board, which hides completed tasks
- **THEN** the file has the task completed right away, the circle shows ✓ while the row stays, and after the animation its row hides

#### Scenario: Slide out and close the gap
- **WHEN** the user clicks the circle of an open task in a list section
- **THEN** the row starts to slide right while the circle still pops, slides until it has left the section, then shrinks to nothing so the rows below move up, and the view shows the task completed after that

#### Scenario: Double click while popping
- **WHEN** the user clicks the circle of an open task twice in quick succession
- **THEN** the task is completed once and not reopened

#### Scenario: Reopen at once
- **WHEN** the user clicks the circle of a completed task
- **THEN** the task is reopened at once, without the pop

#### Scenario: Reduced motion
- **WHEN** the system asks for reduced motion and the user clicks the circle of an open task
- **THEN** the task is completed at once

### Requirement: Row frame

The frame of a row SHALL belong to the row: clicking the border drawn around a row, the glow around a
selected row, or the space inside the frame around an expanded task's subtasks SHALL act like clicking
the row itself. It SHALL open the task in the detail drawer, and in batch mode toggle the row's selection
(with Shift, select a range; see "Batch range selection"). Clicking a subtask inside the frame SHALL act
on the subtask, not on its parent.

#### Scenario: Open the drawer from the frame
- **WHEN** the user clicks the border of a row
- **THEN** the task opens in the detail drawer

#### Scenario: Select in batch mode from the frame
- **GIVEN** batch mode is on with rows a to e and a selected
- **WHEN** the user clicks the selection border of a, then the border of b, then Shift+clicks the border of d
- **THEN** a is unchecked again, b is checked, and then b, c and d are checked

#### Scenario: Space around subtasks
- **GIVEN** an expanded task with a subtask
- **WHEN** the user clicks inside the task's frame beside the subtask
- **THEN** the task opens in the detail drawer, not the subtask

#### Scenario: Glow is clickable
- **GIVEN** a selected row
- **WHEN** the user clicks the glow drawn just outside its border
- **THEN** the click reaches the row, not the board behind it

### Requirement: Subtasks in rows

A task with subtasks SHALL show its `done/total` subtask count and a chevron right after its title, as
one button (`0/2 ›`) that is highlighted as a whole on hover and expands or collapses its subtasks for
the session.
Expanded subtasks SHALL be indented with open subtasks first and the completed ones behind a
"Completed subtasks (n)" toggle, with an "Add subtask" line between them (see inline-add-row "Add
subtask line"). Entering or changing a search SHALL open the toggle; the user can close
and reopen it during the search, which SHALL NOT change whether it is open without a search.

#### Scenario: Expand subtasks
- **WHEN** the user clicks the chevron of a task with two open and one completed subtask
- **THEN** the two open subtasks and a "Completed subtasks (1)" toggle are shown

#### Scenario: Count and chevron after the title
- **GIVEN** a task with one open subtask
- **THEN** its row shows one button `0/1 ›` right after the title, with the count before the chevron

#### Scenario: Click the subtask count
- **WHEN** the user clicks the `done/total` count of a task whose subtasks are collapsed
- **THEN** its subtasks are expanded and the drawer does not open
- **WHEN** the user clicks the count again
- **THEN** the subtasks are hidden

#### Scenario: Collapse subtasks
- **GIVEN** the subtasks of a task are expanded
- **WHEN** the user clicks the chevron
- **THEN** the subtasks are hidden

#### Scenario: Show completed subtasks
- **GIVEN** a task's subtasks are expanded with "Completed subtasks (1)"
- **WHEN** the user clicks the toggle
- **THEN** the completed subtask is shown below the open ones

#### Scenario: Search opens the completed subtasks
- **GIVEN** a task with the completed subtask `Send invoice` and its subtasks expanded
- **WHEN** the user searches for `invoice`
- **THEN** the "Completed subtasks (1)" toggle is open and `Send invoice` is shown

#### Scenario: Close the completed subtasks during a search
- **GIVEN** a search has opened the "Completed subtasks (1)" toggle of a task, which was closed before
- **WHEN** the user clicks the toggle
- **THEN** the completed subtask is hidden
- **WHEN** the user clicks the toggle again
- **THEN** the completed subtask is shown
- **WHEN** the user closes the toggle and changes the search, and the task is still found
- **THEN** the toggle is open again
- **WHEN** the user clears the search
- **THEN** the toggle is closed, as before the search

#### Scenario: Expanded state is not saved
- **GIVEN** the user expanded the subtasks of a task
- **WHEN** the user closes and reopens the Quiet Tasks view
- **THEN** the subtasks are collapsed

#### Scenario: No chevron without subtasks
- **GIVEN** a task without subtasks
- **THEN** its row shows no chevron

### Requirement: Task menu

Right-clicking a row (the circle opens the status menu instead, see task-statuses "Status menu"), clicking the row's `⋯` button, or long-pressing it for 500 ms on a
touch device (cancelled if the finger moves more than 10 pixels; the device vibrates briefly), SHALL
open a menu with: "Mark
complete" or "Reopen"; "Mark failed" (open tasks); "Status" with a submenu of the statuses (see task-statuses "Status menu"); "Start focus" (open tasks; "Stop focus" for the task of the running focus
session, see focus-timer "Starting focus"); "Move to today", "Move to tomorrow" (completed and failed tasks: "Move to yesterday"; see "Completion date from the task menu"), in "My day" and "My week" for top-level
tasks "Move to shelf" or "Move out of shelf" (see "Shelving from My day and My week"), "Postpone one week", for subtasks "Move to new task" (see "Moving a subtask to a new task") and "Convert to link" (see `task-links`); "Modify tags…", which opens the task's tags in a dialog (see task-detail "Modify tags dialog"); "Move to list…", which opens the list picker (see commands "List picker") with the other lists and is left out when there is no other list, "Duplicate" (see task-operations "Duplicating tasks") and "Save as template…" (see templates "Saving a task as a template"); for open waiting tasks "Follow up" and "Answer received" (see `waiting-for`); "Edit details"; "Open file"; "Delete". In batch mode the menu
of a selected row acts on the whole selection instead when other tasks are selected too (see "Task menu of a batch
selection").

#### Scenario: Postpone a week
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Postpone one week"
- **THEN** the task's date becomes 2026-12-12

#### Scenario: Menu items of an open task
- **GIVEN** the desktop app on Windows and the list `Home` with open tasks
- **WHEN** the user right-clicks an open task's row
- **THEN** the menu offers "Mark complete", "Mark failed", "Status", "Start focus", "Move to today", "Move to tomorrow", "Postpone one week", "Modify tags…", "Move to list…", "Duplicate", "Save as template…", "Edit details", "Open file" and "Delete", and nothing else

#### Scenario: Menu of a completed task
- **WHEN** the user right-clicks a completed task's row
- **THEN** the menu offers "Reopen", "Move to today", "Move to yesterday" and a disabled "Postpone one week", and no "Mark failed" or "Move to tomorrow"

#### Scenario: Move to list with the list picker
- **GIVEN** the lists `Inbox`, `Work` and `Home`, and a task in `Inbox`
- **WHEN** the user chooses "Move to list…"
- **THEN** the list picker opens and offers `Work` and `Home`
- **WHEN** the user types `wo` and presses Enter
- **THEN** the picker closes and the task is the last task of `Work`

#### Scenario: Cancel the list picker
- **WHEN** the user chooses "Move to list…" and presses Escape in the list picker
- **THEN** the task stays in its list

#### Scenario: Move to today and tomorrow
- **GIVEN** today is 2026-12-05
- **WHEN** the user chooses "Move to today" or "Move to tomorrow"
- **THEN** the task's date becomes 2026-12-05 or 2026-12-06

#### Scenario: Right-click the circle
- **WHEN** the user right-clicks the circle of a task
- **THEN** the status menu opens and the task is not completed

#### Scenario: Menu button on hover
- **WHEN** the user hovers over a task row, or the focus is in it
- **THEN** a `⋯` button is shown over the right end of the row without moving the title or the meta information
- **WHEN** the user clicks it
- **THEN** the task menu opens and the drawer does not open

#### Scenario: No menu button on phones
- **GIVEN** a view narrower than 760 pixels
- **THEN** task rows show no `⋯` button, and long-press opens the menu

#### Scenario: Long-press on a touch device
- **GIVEN** a touch device
- **WHEN** the user holds a task row for 500 ms without moving
- **THEN** the device vibrates briefly and the task menu opens

#### Scenario: Long-press cancelled by moving
- **GIVEN** a touch device
- **WHEN** the user touches a task row and moves the finger 20 pixels within 500 ms
- **THEN** no menu opens

#### Scenario: Menu of a waiting task
- **WHEN** the user right-clicks the row of the open task `- [ ] a [waiting::[[Alice]]]`
- **THEN** the menu also offers "Follow up" and "Answer received"

#### Scenario: Menu of the focused task
- **GIVEN** a focus session runs for the task `Write report`
- **WHEN** the user opens the menu of `Write report`
- **THEN** the menu offers "Stop focus" in place of "Start focus"
- **WHEN** the user chooses it
- **THEN** the session stops and its time is recorded

#### Scenario: Duplicate from the menu
- **GIVEN** the list `a`, `b`
- **WHEN** the user right-clicks `a` and chooses "Duplicate"
- **THEN** the list reads `a`, `a`, `b`, a notice reads "Task duplicated" and the drawer does not open

#### Scenario: Duplicate in the menu of a completed task and of a subtask
- **WHEN** the user right-clicks a completed task's row, or a subtask's row
- **THEN** the menu offers "Duplicate"

#### Scenario: Duplicate when there is only one list
- **GIVEN** the only list is `Inbox`
- **WHEN** the user right-clicks a task
- **THEN** the menu offers "Modify tags…" and "Duplicate" and no "Move to list…"

#### Scenario: Save as template in the menu
- **WHEN** the user right-clicks a task's row, or a subtask's row
- **THEN** the menu offers "Save as template…"

#### Scenario: No Save as template for a batch selection
- **GIVEN** batch mode with two tasks selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers no "Save as template…"

### Requirement: Completion date from the task menu

A completed or failed task has no plan left to move, so its menu's date entries SHALL change the day it was
completed (or failed) on instead: "Move to today" and "Move to yesterday" SHALL set the completion date (`✅` or
`❌`) and nothing else, and show the notice "Completion date set to <date>" (on touch devices with "Undo", see
task-operations "Undo notice on touch devices"). "Move to yesterday" SHALL take the place of "Move to tomorrow", and
"Postpone one week" SHALL be disabled. Choosing the completion date the task has SHALL change nothing.

The same SHALL apply where several tasks or commands move the date: "Move to today" of a selection and "Today" of the
batch bar SHALL set the date of the open tasks and the completion date of the others; "Move to tomorrow", "Tomorrow"
and "Postpone one week" SHALL change only the open tasks and SHALL NOT be available while no open task is selected.
Each SHALL be one undo step.

#### Scenario: Move a completed task to yesterday
- **GIVEN** today is 2026-12-05 and the task `- [x] a 📅 2026-12-03 ✅ 2026-12-05`
- **WHEN** the user chooses "Move to yesterday" in its menu
- **THEN** the line reads `- [x] a 📅 2026-12-03 ✅ 2026-12-04` and the notice "Completion date set to 2026-12-04" is shown

#### Scenario: Move a completed task to today
- **GIVEN** today is 2026-12-05 and the failed task `- [-] a ❌ 2026-12-01`
- **WHEN** the user chooses "Move to today" in its menu
- **THEN** the line reads `- [-] a ❌ 2026-12-05` and the notice "Completion date set to 2026-12-05" is shown

#### Scenario: No postponing of a completed task
- **WHEN** the user opens the menu of a completed task
- **THEN** "Postpone one week" is disabled and "Move to tomorrow" is not offered

#### Scenario: Undo a changed completion date
- **GIVEN** the user changed the completion date of a task from its menu
- **WHEN** the user undoes once
- **THEN** the task has its former completion date

#### Scenario: Selection of open and completed tasks
- **GIVEN** today is 2026-12-05 and batch mode with `- [ ] a 📅 2026-12-03` and `- [x] b 📅 2026-12-03 ✅ 2026-12-03` selected
- **WHEN** the user clicks "Today" in the batch bar
- **THEN** `a` is dated 2026-12-05, `b` keeps its date and is completed on 2026-12-05, and one undo restores both

#### Scenario: Later days skip completed tasks
- **GIVEN** today is 2026-12-05 and batch mode with `- [ ] a` and `- [x] b ✅ 2026-12-03` selected
- **WHEN** the user chooses "Move to tomorrow" in the menu of `a`
- **THEN** `a` is dated 2026-12-06, `b` is unchanged and the notice reports 1 task

#### Scenario: Only completed tasks selected
- **GIVEN** batch mode with only completed tasks selected
- **THEN** "Tomorrow" in the batch bar is disabled, and the menu of a selected row offers "Move to today", "Move to yesterday" and a disabled "Postpone one week"

### Requirement: Moving a subtask to a new task

"Move to new task" in a subtask's menu SHALL move it to a new task right below its task (see
task-operations "Moving a subtask to a new task"), expand the new task's row and show its title as
an empty, focused field whose placeholder is the parent's title, like the "Add task" field. Enter or
moving the focus out of the field SHALL keep the new task, titled with the typed text (read with quick
add, see "Quick add in a row's title field"), or with the
parent's title if nothing was typed, and turn the field back into the title. Escape SHALL cancel the
operation and return to the state before "Move to new task". The menu of a top-level task SHALL NOT
offer it.

#### Scenario: Menu item only for subtasks
- **WHEN** the user opens the menu of a subtask
- **THEN** "Move to new task" follows "Postpone one week"; the menu of a top-level task has no such item

#### Scenario: Keep the parent's title
- **GIVEN** the task "Plan trip" with the subtask "Book hotel"
- **WHEN** the user chooses "Move to new task" on "Book hotel" and presses Enter without typing
- **THEN** a new task "Plan trip" with the subtask "Book hotel" follows the first one

#### Scenario: Type a title
- **WHEN** the user chooses "Move to new task", types "Hotel" and presses Enter or clicks elsewhere
- **THEN** the new task is titled "Hotel"

#### Scenario: Escape cancels
- **WHEN** the user chooses "Move to new task" and presses Escape in the field
- **THEN** the subtask is back under its parent at its old position and the new task is gone

### Requirement: Dragging tasks

On devices with a fine pointer, task rows SHALL be draggable; drop targets are lists in the sidebar,
tags, contexts and "My day" in the sidebar, list sections and columns, rows and end zones of list boards, day cards and
calendar days, the headings, hours and "All day" strips of the timeline, the hours and the "All day / no time" area of
"Schedule", matrix quadrants, the columns of "Recurring" (except "Custom"), the cards of "Waiting for", the
"Shelved tasks" card and the cards of goals that are not past, and for subtasks every task row. A subtask dropped on
a day, an hour, a quadrant, a column of "Recurring", a card of "Waiting for" or the shelf SHALL become a top-level
task (see task-operations "Drops that set what a card stands for"). A list (its sidebar entry, section or column)
SHALL refuse a subtask, except on the left half of a top-level task's line (see task-operations "Making a task a
subtask by drag and drop"). While a task is dragged over a
target, the target SHALL be highlighted (see "Drop indicators"). Dragging SHALL be disabled on touch devices.
In batch mode rows SHALL stay draggable; a selected row drags the whole selection (see "Dragging a batch
selection").

#### Scenario: Touch device
- **GIVEN** a device with a coarse pointer
- **THEN** task rows are not draggable and long-press opens the menu

#### Scenario: Drop target highlight
- **GIVEN** a device with a fine pointer
- **WHEN** the user drags a task over the list `Home` in the sidebar
- **THEN** the entry of `Home` is highlighted until the task leaves it or is dropped

#### Scenario: Dragging in batch mode
- **GIVEN** batch mode is on
- **THEN** task rows are draggable

#### Scenario: Drop targets
- **GIVEN** a device with a fine pointer
- **THEN** a dragged task can be dropped on a list, a tag, a context with tags or "My day" in the sidebar, a list section or column, a row or end zone of a list board, the right half of a top-level task's row, a day card, a calendar day, a heading, an hour or "All day" strip of the timeline, an hour or the "All day / no time" area of "Schedule", a matrix quadrant, a column of "Recurring", a card of "Waiting for", the "Shelved tasks" card or a goal card

### Requirement: Drop indicators

While a task, a list or a memo is dragged, the place where it would land if released SHALL be
marked, on every board and in the light and dark themes: a line where it would be inserted between
rows, sidebar lists, contexts, list sections or kanban columns, an outline around a task row that a dragged subtask would join as its last
subtask (or a dragged top-level task, on the right half of a top-level task's line, see task-operations
"Making a task a subtask by drag and drop"), and a highlight on a day card, calendar day, list section, kanban column, matrix quadrant,
hour slot, "All day / no time" area of "Schedule", heading, hour or "All day" strip of the timeline, column of "Recurring",
card of "Waiting for", shelf, goal card, sidebar list, tag, context or "My day", or memo category that takes the drop as a whole. Only the innermost place
under the pointer SHALL be marked, so at most one place is marked at a time. Places that refuse the
drop, and a dragged list's own sidebar entry or column, SHALL NOT be marked. Over its own row, a dragged
task SHALL show the line above that row, and dropping it there SHALL change nothing. The mark SHALL go
away when the pointer leaves the place, and when the item is dropped or the drag is cancelled.

The line of a dragged list SHALL be on the side of the list under the pointer where the dragged one lands:
before it (above a sidebar entry or section, left of a kanban column) when the list is moved up, after it when
it is moved down, also below the last one. As that side can be out of view, the heading of the section or
column SHALL be tinted as well. While it is dragged, a task, list, context or memo SHALL be dimmed where it is,
but not the line above it.

A task dropped where it already is (on its own list in the sidebar, its own date in "My month", its own quadrant,
or the date and time it has in "Schedule") SHALL stay unchanged, with no notice and no undo step.

In the body of a card whose open tasks have a manual order (the day cards of "My day" and "My week",
the list sections of "All", of a single list and of "Unscheduled", and kanban columns), a dragged task SHALL always land
between two of the card's open tasks, never on the card as a whole: outside a row it goes before the
first open task whose middle is below the pointer, after the last open task (the line below it, or on the list's end zone, which for a kanban column is the foot with its "Add task" line) when there is none, or at the top of a body without open tasks. The card's header
still takes a drop on the card as a whole. In the body of a day card a dragged subtask SHALL land in the same
way, as a top-level task of that day; in the body of a list section or kanban column it SHALL be refused outside
the rows.

In the same way, within a task row that shows its subtasks but outside the row's own line, a dragged
task (a subtask, or a top-level task, see task-operations "Dropping a task among subtasks") SHALL always
land between two of the shown subtasks, never on the task itself: before the first subtask whose middle
is below the pointer, or after the last one, at the end of the task's subtasks. On a subtask's own line,
the upper half SHALL place a dragged task before it and the lower half after it.

#### Scenario: Subtask over another day card
- **GIVEN** "My day" with today's task `A` with the subtask `a` and tomorrow's task `C` with the subtask `c`, both expanded
- **WHEN** the user drags `a` over the row of `c`, then over the row of `C`, then over the header of tomorrow's card
- **THEN** a line is shown above `c`, then `C` is outlined, then tomorrow's card is highlighted, each time with no other mark

#### Scenario: Today's card in the dark theme
- **GIVEN** the dark theme and a task of tomorrow
- **WHEN** the user drags it over the header of today's card in "My day"
- **THEN** today's card is outlined in the accent color

#### Scenario: Calendar day
- **WHEN** the user drags a task over December 21 in the calendar of "My month"
- **THEN** that day is outlined until the task leaves it

#### Scenario: One mark at a time
- **GIVEN** the list `Home` in "All" with the open tasks `a` and `b`
- **WHEN** the user drags `a` across the section of `Home` onto its end zone
- **THEN** only the end zone shows a line, and the section of `Home` is not highlighted

#### Scenario: Back from a row to a quadrant
- **GIVEN** a subtask dragged in the matrix
- **WHEN** the user drags it over a task row in quadrant Ⅳ and then over an empty part of quadrant Ⅳ
- **THEN** the row is outlined, then quadrant Ⅳ is highlighted

#### Scenario: Own row
- **WHEN** the user drags the task `a` over its own row
- **THEN** a line is shown above `a`, nothing else is marked, and dropping it there changes nothing

#### Scenario: Between rows in a card body
- **GIVEN** today's card in "My day" shows the open tasks `a` and `b`, and tomorrow's card the task `c`
- **WHEN** the user drags `c` into today's card body above `a`, then into the gap between `a` and `b`, then below `b` onto the "Add task" line
- **THEN** a line is shown above `a`, then above `b`, then below `b`, and today's card is never highlighted
- **WHEN** the user drops it there
- **THEN** `c` is planned for today as the last of today's tasks

#### Scenario: Between subtasks
- **GIVEN** the expanded task `p` with the subtasks `x` and `y`, and the subtask `s` of another task
- **WHEN** the user drags `s` into `p` between `x` and `y`, then over the lower half of `y`
- **THEN** a line is shown above `y`, then below `y`, and `p` is never marked
- **WHEN** the user drops it there
- **THEN** `s` is the last subtask of `p`

#### Scenario: Right half of a task's line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** a line is shown above `p`, then `p` is outlined, each time with no other mark

#### Scenario: Top-level task among subtasks
- **GIVEN** the expanded task `p` with the subtask `x`
- **WHEN** the user drags the top-level task `q` over the subtasks of `p`, below `x`
- **THEN** a line is shown below `x`
- **WHEN** the user drops it there
- **THEN** `q` is the last subtask of `p`

#### Scenario: Refused place
- **WHEN** the user drags a subtask over the list `Home` in the sidebar
- **THEN** `Home` is not highlighted

#### Scenario: List dragged down
- **GIVEN** the lists A, B, C in the manual order
- **WHEN** the user drags A over C in the sidebar
- **THEN** a line is shown below C, and dropping A there makes the order B, C, A
- **WHEN** the user drags A over B, which now comes before it
- **THEN** a line is shown above B

#### Scenario: Side of a column or section
- **GIVEN** the lists A, B, C in "All"
- **WHEN** the user drags the header of the column A over the column B, or the sidebar entry of A over the section B in the list layout
- **THEN** a line is shown to the right of the column B, or below the section B, and B is not outlined

#### Scenario: Dropped where it already is
- **GIVEN** the task `a 📅 2026-12-05` in the list `Home`, in quadrant Ⅳ
- **WHEN** the user drops it on `Home` in the sidebar, on December 5 in the calendar of "My month", or on quadrant Ⅳ
- **THEN** `Home.md` is not changed, no notice is shown and there is nothing to undo

#### Scenario: Memo category
- **WHEN** the user drags a memo over the category "Ideas"
- **THEN** "Ideas" is highlighted until the memo leaves it

#### Scenario: Subtask between the tasks of a day
- **GIVEN** "My day" with today's task `q` and tomorrow's task `p` with the subtask `s`
- **WHEN** the user drags `s` below `q` in today's card
- **THEN** a line is shown below `q`, and today's card is not highlighted

### Requirement: Drop area hints

While a task (or a batch selection) is dragged over the own line of a top-level task row that is split for
that drag (see task-operations "Making a task a subtask by drag and drop"), two hints SHALL be shown over
that line: over its left half what a drop there does, and "Insert as sub-task" over its right half, the
one under the pointer highlighted. Over the left half the hint SHALL be "Insert as top-level task" where the task
gets the place before that row (list boards, the kanban column "All" included, and day cards), else it SHALL name
the effect of the card around the row:

- a matrix quadrant: "Set priority: Important, not urgent", with the quadrant's name;
- a column of "Recurring": "Repeat: Weekly", with the column's name, followed by "(replaces Daily)" when the task has
  another repeat rule that is replaced, or "(replaces their rules)" when a selection has several of them; no hint in
  "Custom", which takes nothing;
- a card of "Waiting for": "Wait for Bob", or "Wait for Bob instead of Alice" when a person is replaced;
- the "Shelved tasks" card: "Move to shelf";
- a day of "My month": "Move to Fri", with the date; the "All day / no time" area of "Schedule": "Move to Today, no
  time", with the shown day;
- for a completed task on any day that is not after today: "Set completion date to Yesterday", with the date.

They SHALL be shown only while the pointer is on the line
(`.qx-task-line`), not over the rest of the row such as its shown subtasks, and not over a subtask's line,
the dragged task's own line, or a line where the setting does not apply. They SHALL NOT keep the row from
taking the drop, and SHALL go away when the pointer leaves the line, and when the task is dropped or the
drag is cancelled.

#### Scenario: Hints over the hovered line
- **GIVEN** the list `Home` shows the tasks `p` and `q`
- **WHEN** the user drags `q` over the left half of the line of `p`, then over its right half
- **THEN** "Insert as top-level task" and "Insert as sub-task" are shown over the line, first the former highlighted, then the latter
- **WHEN** the user drops `q` there
- **THEN** the hints go away and `q` is the last subtask of `p`

#### Scenario: Only over the line
- **GIVEN** the expanded task `p` with the subtask `x`, and the task `q`
- **WHEN** the user drags `q` over the subtasks of `p`, over the line of `x`, or over its own line
- **THEN** no hints are shown

#### Scenario: Dragged subtask
- **WHEN** the user drags the subtask `x` over the line of the task `q`
- **THEN** both hints are shown, "Insert as top-level task" highlighted on the left half in a list

#### Scenario: No hints where the setting is off
- **GIVEN** "Drop on the right half to make a subtask" is "Off"
- **WHEN** the user drags a task over another task's line
- **THEN** no hints are shown

#### Scenario: What the card does
- **WHEN** the user drags a task over the left half of a row in the quadrant "Important, not urgent", on December 11 of "My month", on the shelf, or in the "All day / no time" area of "Schedule"
- **THEN** the left hint reads "Set priority: Important, not urgent", "Move to Fri", "Move to shelf" or "Move to Today, no time"

#### Scenario: Existing rule replaced
- **GIVEN** the daily task `a` and the weekly tasks `b` and `c`
- **WHEN** the user drags `a` over the left half of `b` in "Recurring", then `c`
- **THEN** the left hint reads "Repeat: Weekly (replaces Daily)", then "Repeat: Weekly"

#### Scenario: Place in a day's order
- **GIVEN** today's task `b`, tomorrow's open task `a` and tomorrow's completed task `c` in "My day"
- **WHEN** the user drags `a` over the left half of `b`, then `c`
- **THEN** the left hint reads "Insert as top-level task", then "Set completion date to Today"

### Requirement: Batch mode

The header's "Batch" button (or the mobile menu) SHALL toggle batch mode. In batch mode rows
SHALL show checkboxes instead of circles, clicking a row SHALL toggle its selection or, where the setting
"Click selects a single task in batch mode" is on for the device, select only that row (see "Batch range selection"), the detail
drawer SHALL be closed (only "Edit details" opens it in batch mode, see "Edit details in batch mode"), and a bar SHALL show "n selected" with the batch actions (see
task-operations). Leaving batch mode SHALL clear the selection, in every view (see "Batch selection per view"). Shown subtasks SHALL get checkboxes too
(see "Batch selection of subtasks"). Views without rows to select ("Memos", "Goals", "Statistics", the
board layout of "My day" and "My week") SHALL NOT show the bar while batch mode is on; the selections of the
other views SHALL be kept. A checkbox SHALL take exactly the place of the circle, so turning batch mode on or off doesn't move the rest of the row. A row checkbox SHALL
have its task's list color (gray for a failed task), as the circle it replaces has: its border while it is unchecked, its
fill while it is checked. This SHALL NOT depend on a setting: a choice saved by an earlier version SHALL have no effect.

#### Scenario: Select by clicking rows
- **GIVEN** batch mode is on, and "Click selects a single task in batch mode" is off
- **WHEN** the user clicks two rows
- **THEN** both are checked and the bar shows "2 selected"

#### Scenario: Checkboxes and closed drawer
- **GIVEN** a task is open in the detail drawer
- **WHEN** the user clicks "Batch"
- **THEN** the drawer closes and the rows show checkboxes instead of circles

#### Scenario: Deselect a row
- **GIVEN** batch mode is on with two rows selected, and "Click selects a single task in batch mode" is off
- **WHEN** the user clicks one of them again
- **THEN** it is unchecked and the bar shows "1 selected"

#### Scenario: Leave batch mode
- **GIVEN** batch mode is on with two rows selected
- **WHEN** the user clicks "Batch" again and then turns batch mode on once more
- **THEN** no row is selected

#### Scenario: Views without rows to select
- **GIVEN** batch mode is on in "All" with one task selected, and "My week" uses the board layout
- **WHEN** the user opens "My week", then "Goals"
- **THEN** neither shows the bar with the batch actions
- **WHEN** the user returns to "All"
- **THEN** the bar shows "1 selected"

#### Scenario: Batch mode from the mobile menu
- **WHEN** the user chooses "Batch edit" in the `⋯` menu on a phone
- **THEN** batch mode is on

#### Scenario: Checkbox in the list color
- **GIVEN** a task in a list whose color is teal
- **WHEN** the user turns batch mode on
- **THEN** the task's row shows an unchecked checkbox with a teal border
- **WHEN** the user checks it
- **THEN** the checkbox is filled teal

#### Scenario: Rows keep their layout
- **WHEN** the user turns batch mode on, on a desktop or a phone
- **THEN** each row's checkbox has the size and position its circle had, and the title and meta information stay where they were

#### Scenario: Subtasks keep their layout
- **GIVEN** an expanded task with a subtask
- **WHEN** the user turns batch mode on, on a desktop or a phone
- **THEN** the subtask's checkbox has the size and position of the subtask's smaller circle

### Requirement: Leaving batch mode

Batch mode SHALL end when the user leaves it: with the "Batch" button or "Exit batch mode" in the `⋯` menu, the command
"Toggle batch mode", or Escape (see main-view "Escape key"). Nothing else SHALL end it: not a batch action, a drop of the selection on the board or the sidebar, applying or cancelling the batch details, cutting,
copying or pasting, switching the view or its layout, nor a task opened by a script or a link. Sections and layouts
without batch mode SHALL show no checkboxes and no batch bar until the user switches back.

#### Scenario: Batch mode outlasts the batch details
- **GIVEN** batch mode with `a` and `c` selected
- **WHEN** the user clicks "Edit details" in the batch bar and leaves the panel with "Apply", "Cancel" or Escape
- **THEN** batch mode is on with `a` and `c` selected

#### Scenario: Leave batch mode
- **GIVEN** batch mode with `a` selected, after a batch action
- **WHEN** the user clicks "Batch" again
- **THEN** batch mode is off and nothing is selected

#### Scenario: Task opened by a script
- **GIVEN** batch mode with `a` selected
- **WHEN** a script opens the task `b`
- **THEN** the detail drawer shows `b`, and batch mode stays on with `a` selected

### Requirement: Edit details in batch mode

In batch mode, "Edit details" in the usual task menu of a row (a row that is not selected, or the only selected row)
SHALL open that task in the detail drawer. Batch mode SHALL stay on and the selection SHALL stay as it is; closing
the drawer SHALL return to batch mode. While the drawer is open, rows SHALL be highlighted only by the batch
selection, not because their task is open in the drawer.

#### Scenario: Edit details of an unselected row
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `b` and chooses "Edit details"
- **THEN** the detail drawer shows `b`, batch mode is still on and `a` and `c` are still selected

#### Scenario: Edit details of the only selected row
- **GIVEN** batch mode with only the task `a` selected
- **WHEN** the user right-clicks `a` and chooses "Edit details"
- **THEN** the detail drawer shows `a` and `a` is still selected

#### Scenario: Close the drawer in batch mode
- **GIVEN** batch mode with `a` selected and the task `b` open in the detail drawer by "Edit details"
- **WHEN** the user closes the drawer
- **THEN** batch mode is still on with `a` selected

### Requirement: Batch selection of subtasks

In batch mode a subtask's row SHALL be selected like a top-level row: Ctrl+clicking it or
clicking its checkbox SHALL toggle it and make it the anchor, and a plain click SHALL toggle it or select only it, depending
on the setting "Click selects a single task in batch mode", all as described in "Batch range selection" and
without toggling its parent. Which rows a Shift+click or Ctrl+Shift+click range takes in SHALL depend on
its ends (the anchor and the clicked row): only the top-level rows between them when both are top-level
rows, only the shown subtasks between them when both are subtasks, and every shown row between them, top-level
rows and subtasks, when one is a top-level row and the other a subtask. Subtasks of a collapsed task are not shown and SHALL NOT be added to a range; a selected subtask
SHALL stay selected when its parent is collapsed. The card header's checkbox (see "Select all tasks of a
card") SHALL leave subtasks alone. Selected subtasks SHALL count in the bar's "n selected".

#### Scenario: Select a subtask
- **GIVEN** batch mode is on and an expanded task `p` has the subtasks `s1` and `s2`
- **WHEN** the user clicks `s1`
- **THEN** `s1` is checked, `p` and `s2` are not, and the bar shows "1 selected"

#### Scenario: Range between top-level rows skips subtasks
- **GIVEN** batch mode is on with the rows `a`, `p` and `b`, and `p` is expanded with the subtask `s`
- **WHEN** the user clicks `a`, then Shift+clicks `b`
- **THEN** `a`, `p` and `b` are checked and `s` is not

#### Scenario: Range from a top-level row to a subtask includes both
- **GIVEN** batch mode is on with the rows `a`, `p` and `b`, and `p` is expanded with the subtasks `s1` and `s2`
- **WHEN** the user clicks `a`, then Shift+clicks `s2`
- **THEN** `a`, `p`, `s1` and `s2` are checked and `b` is not

#### Scenario: Range between subtasks skips top-level rows
- **GIVEN** batch mode is on with the rows `p` and `b`, `p` expanded with the subtasks `s1` and `s2`, and `b` expanded with the subtask `t`
- **WHEN** the user clicks `s1`, then Shift+clicks `t`
- **THEN** `s1`, `s2` and `t` are checked, and `p` and `b` are not

#### Scenario: Range from a subtask to a top-level row includes both
- **GIVEN** batch mode is on with the rows `a`, `p` and `b`, and `p` is expanded with the subtasks `s1` and `s2`
- **WHEN** the user clicks `s2`, then Shift+clicks `a`
- **THEN** `a`, `p`, `s1` and `s2` are checked and `b` is not

#### Scenario: Select all leaves subtasks alone
- **GIVEN** batch mode is on and a list section shows an expanded task with a subtask
- **WHEN** the user clicks the section header's checkbox
- **THEN** the task is checked and its subtask is not

### Requirement: Batch selection per view

With the setting "Batch selection" on "Per view" (the default; see settings, "Working with tasks"), in batch mode each
view SHALL have a selection of its own: each section ("All", "My day", "My week", "My month",
"Schedule", "Matrix", "Unscheduled", "Recurring", "Waiting for") and each list opened on its own. Selecting a task in one view SHALL
NOT select it in another view that shows it too. Switching to another view and back while batch mode stays on SHALL
keep the view's selection, and its Shift+click anchor, as they were. Leaving batch mode SHALL clear the selection of
every view, so turning it on again starts with nothing selected anywhere.

The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row or by dragging the
selection (see "Dragging a batch selection"), SHALL cover
only the selected tasks that are rows of the current board's cards, collapsed cards and collapsed groups of completed
tasks included, and the selected subtasks of such rows at any depth, also under a collapsed task. A selected task
that the board no longer shows (because it was rescheduled with the usual task menu, or a filter or search hides it)
SHALL stay selected, but SHALL NOT be counted or changed until the board shows it again. A task deleted with the
usual task menu SHALL leave the selection of every view.

#### Scenario: Selection kept when switching views
- **GIVEN** batch mode is on in "All" with the tasks `a` and `b` selected
- **WHEN** the user switches to "My day" and back to "All"
- **THEN** `a` and `b` are still checked and the bar shows "2 selected"

#### Scenario: Each view selects on its own
- **GIVEN** batch mode is on, and the task `a`, planned for today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is not checked there and the bar shows "0 selected"

#### Scenario: Leaving batch mode clears every view
- **GIVEN** batch mode is on with a task selected in "All" and another in "My day"
- **WHEN** the user leaves batch mode, turns it on again and visits both views
- **THEN** no task is selected in either view

#### Scenario: Actions skip tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected
- **WHEN** the user searches for "apple"
- **THEN** the bar shows "1 selected", and "Complete" completes only `apple`

#### Scenario: Dragging skips tasks the board no longer shows
- **GIVEN** batch mode is on in "All" with the tasks `apple pie`, `apple tart` and `bread` of `Home` selected, and a search for "apple"
- **WHEN** the user drags `apple pie` onto the list `Work` in the sidebar
- **THEN** `apple pie` and `apple tart` move to `Work` and `bread` stays in `Home`

#### Scenario: Hidden tasks count again once shown
- **GIVEN** batch mode is on in "All" with the tasks `apple` and `bread` selected, and a search for "apple"
- **WHEN** the user clears the search
- **THEN** `bread` is checked again and the bar shows "2 selected"

#### Scenario: Collapsed cards and tasks still count
- **GIVEN** batch mode is on in "All" with a task `p` and its subtask `s` selected
- **WHEN** the user collapses `p` and then the section of its list
- **THEN** the bar still shows "2 selected" and a batch action changes both

### Requirement: Global batch selection

With the setting "Batch selection" on "All views", batch mode SHALL keep one selection for all views: a task checked
in one view SHALL be checked in every other view that shows it, and switching views SHALL keep the selection and the
Shift+click anchor. The bar's "n selected" and the batch actions, from the bar, from the task menu of a selected row
or by dragging the selection, SHALL cover every selected task, also those the current board doesn't show. While
batch mode is on and a task is selected, the header SHALL show a chip "N tasks selected" ("1 task selected" for
one) next to the batch button, also where the button is folded into the menu. Leaving batch mode SHALL clear the
selection. Changing the setting SHALL clear the selection in both scopes; batch mode stays as it is.

#### Scenario: One selection for all views
- **GIVEN** the setting "Batch selection" is "All views", batch mode is on, and the task `a`, planned for today, is selected in "All"
- **WHEN** the user switches to "My day"
- **THEN** `a` is checked there and the bar shows "1 selected"

#### Scenario: Actions change tasks of other views
- **GIVEN** the setting "Batch selection" is "All views", and batch mode is on with the task `a`, planned for today, selected in "My day" and the undated task `b` selected in "All"
- **WHEN** the user clicks "Complete" in "My day"
- **THEN** both `a` and `b` are completed and the notice reads "Completed 2 tasks"

#### Scenario: Count in the header
- **GIVEN** the setting "Batch selection" is "All views" and batch mode is on
- **WHEN** the user selects two tasks
- **THEN** the header shows "2 tasks selected" next to the batch button, and no chip while nothing is selected

#### Scenario: No header count per view
- **GIVEN** the setting "Batch selection" is "Per view" and batch mode is on with two tasks selected
- **THEN** the header shows no "tasks selected" chip

#### Scenario: Changing the setting clears the selection
- **GIVEN** batch mode is on with a task selected
- **WHEN** the user changes "Batch selection" from "Per view" to "All views", or back
- **THEN** batch mode stays on and no task is selected

### Requirement: Selection count chips

In batch mode the header of a card whose rows, or their subtasks at any depth, include selected tasks SHALL show a
chip "N tasks selected" ("1 task selected" for one) counting them, selected subtasks included. A task row with
selected subtasks, at any depth, SHALL show the same chip after its subtask progress, counting those subtasks; its
own selection does not count. Outside batch mode, and while nothing is counted, no chip SHALL be shown.

#### Scenario: Chip in a card header
- **GIVEN** batch mode is on in "All" with the task `p` and its subtask `s` of the list `Home` selected
- **THEN** the header of the `Home` section shows "2 tasks selected"

#### Scenario: Chip in a task row
- **GIVEN** batch mode is on in "All" and the task `p` has the subtasks `s1` and `s2`
- **WHEN** the user selects `s1` and `s2`, but not `p`
- **THEN** the row of `p` shows "2 tasks selected", even while `p` is collapsed

#### Scenario: No chip without a selection
- **GIVEN** batch mode is on in "All" and nothing is selected
- **THEN** no card header and no task row shows a chip

### Requirement: Task menu of a batch selection

In batch mode, when more than one of the tasks the batch actions apply to (see "Batch selection per view") is selected, the task menu (see "Task menu") of a selected row SHALL apply
its actions to every selected task, not just to that row: "Mark complete" and "Mark failed" (when an open task is selected; both change only the open
tasks), "Reopen" (when a completed or failed task is selected; it changes only those), "Status" with a submenu of the statuses (every selected task gets the chosen status, see task-statuses "Status menu"), "Move to today", "Move to
tomorrow", in "My day" and "My week" "Move to shelf" or, when every selected task is shelved, "Move out of shelf",
"Postpone one week", "Modify tags…", which opens the tags of all selected tasks in one dialog (see task-detail "Modify tags dialog"), "Move to list…", which opens the list picker with the lists that do not already hold every selected task, "Duplicate"
(every selected task gets a copy, see task-operations "Duplicating tasks"), "Edit details"
(see task-operations "Editing several tasks at once"), "Cut" and "Copy" (see task-clipboard "Clipboard controls"), and "Delete". With no open task selected, "Move to
yesterday" SHALL take the place of "Move to tomorrow" and "Postpone one week" SHALL be disabled (see "Completion date
from the task menu"). "Open file" SHALL be left out. The batch bar's `⋯` opens the same menu (see task-operations "Batch bar menu"). As with the batch bar's actions, each action SHALL be one
undo step, after it batch mode SHALL stay on with the same tasks selected, except deleted ones, and a notice SHALL report how many tasks were changed. The menu of a row
that is not selected, or that is the only selected row, SHALL be the usual task menu and act only on that row; batch
mode SHALL stay on and the selection SHALL stay as it is, except that a deleted task is no longer selected.

#### Scenario: Reschedule the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Move to tomorrow"
- **THEN** `a` and `c` get tomorrow's date, `b` keeps its date, a notice reports 2 tasks moved to tomorrow, and batch mode stays on with `a` and `c` selected

#### Scenario: Menu items of a batch selection
- **GIVEN** batch mode with an open and a completed task selected
- **WHEN** the user right-clicks one of them
- **THEN** the menu offers "Mark complete", "Mark failed", "Reopen", "Status", "Move to today", "Move to tomorrow", "Postpone one week", "Modify tags…", "Move to list…", "Duplicate", "Edit details", "Cut", "Copy" and "Delete", and no "Open file"

#### Scenario: Move the selection to a picked list
- **GIVEN** batch mode with two tasks of `Home` selected, and the lists `Home` and `Work`
- **WHEN** the user chooses "Move to list…" in the menu of one of them
- **THEN** the list picker opens and offers only `Work`
- **WHEN** the user presses Enter
- **THEN** both tasks are at the end of `Work` and a notice reports that 2 tasks were moved

#### Scenario: Mark the selection as failed in one undo step
- **GIVEN** batch mode with two open tasks selected
- **WHEN** the user chooses "Mark failed" in the menu of one of them, then undoes once
- **THEN** both tasks were marked failed, and after the undo both are open again

#### Scenario: Menu of a row outside the selection
- **GIVEN** batch mode with the task `a` selected and `b` not
- **WHEN** the user right-clicks `b` and chooses "Move to tomorrow"
- **THEN** only `b` gets tomorrow's date, `a` stays selected and batch mode stays on

#### Scenario: Menu of the only selected row
- **GIVEN** batch mode with only the task `a` selected
- **WHEN** the user right-clicks `a`
- **THEN** the usual task menu opens, with "Edit details" and "Open file"; choosing "Move to tomorrow" gives `a` tomorrow's date, and `a` stays selected and batch mode stays on

#### Scenario: Copy the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected
- **WHEN** the user right-clicks `a` and chooses "Copy"
- **THEN** the clipboard holds the lines of `a` and `c`, a notice reports 2 tasks and batch mode stays on

#### Scenario: Duplicate the selection from a row's menu
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user right-clicks `a` and chooses "Duplicate"
- **THEN** `a` and `c` each get a copy right after them, `b` does not, a notice reads "Duplicated 2 tasks" and batch mode stays on

### Requirement: Enter batch mode with Shift+click or Ctrl+click

Outside batch mode, Shift+clicking or Ctrl+clicking (Cmd on macOS) a row (or its frame), a top-level task or a subtask, SHALL turn
batch mode on and then act as a click on that row without the key would in batch mode: by default the row is selected and becomes the
anchor, so a later Shift+click selects a range from it. The detail drawer SHALL close as when batch mode
is turned on from the header. The click SHALL NOT select the row's text. Ctrl+clicking a tag, list or goal name in the row SHALL
still filter by it (see main-view, "Filtering from a task row").

#### Scenario: Shift+click starts batch mode
- **GIVEN** batch mode is off with rows a to e and a open in the detail drawer
- **WHEN** the user Shift+clicks b
- **THEN** batch mode is on, the drawer is closed, only b is checked and the bar shows "1 selected"

#### Scenario: The row becomes the anchor
- **GIVEN** batch mode is off with rows a to e
- **WHEN** the user Shift+clicks b, then Shift+clicks d
- **THEN** b, c and d are checked

#### Scenario: Shift+click on a subtask
- **GIVEN** batch mode is off and an expanded task has a subtask
- **WHEN** the user Shift+clicks the subtask
- **THEN** batch mode is on, only the subtask is selected and it is the anchor of later ranges

#### Scenario: Ctrl+click starts batch mode
- **GIVEN** batch mode is off with rows a to e and a open in the detail drawer
- **WHEN** the user Ctrl+clicks the title of b, then Ctrl+clicks d
- **THEN** batch mode is on at once, the drawer is closed and b and d are checked

### Requirement: Enter batch mode from a card header

Outside batch mode, Shift+clicking or Ctrl+clicking (Cmd on macOS) the header of a card that has a checkbox in batch mode (see
"Select all tasks of a card") SHALL turn batch mode on and select exactly the rows this checkbox selects, without collapsing
or expanding the card and without selecting text. The detail drawer SHALL close as when batch mode is turned on from the
header of the view. No row SHALL become the anchor of later ranges. Clicks on the header's buttons, links and list icon SHALL keep
their own meaning, and on a card without rows the click SHALL act as one without the key. In batch mode a click on the
header SHALL act the same with and without these keys, and so SHALL a click on the shelf's header in the timeline, which has no batch mode.

#### Scenario: Ctrl+click on a list section's header
- **GIVEN** batch mode is off, the list section `Home` has the open tasks `a` and `b`, `Work` has `w`, and `w` is open in the detail drawer
- **WHEN** the user Ctrl+clicks the header of `Home`
- **THEN** batch mode is on, the drawer is closed, `a` and `b` are checked, `w` is not, and the section stays expanded

#### Scenario: Shift+click on a collapsed card
- **GIVEN** batch mode is off and the day card of tomorrow with one task is collapsed
- **WHEN** the user Shift+clicks its header
- **THEN** the bar shows "1 selected" and the card stays collapsed

#### Scenario: Controls in the header
- **GIVEN** batch mode is off
- **WHEN** the user Ctrl+clicks the `+` button in a card's header
- **THEN** the dialog for a new task opens and batch mode stays off

#### Scenario: Card without tasks
- **GIVEN** batch mode is off and the day card of tomorrow has no tasks
- **WHEN** the user Shift+clicks its header
- **THEN** the card collapses and batch mode stays off

#### Scenario: Shelf in the timeline
- **GIVEN** the timeline of "My day" shows the shelf with one task
- **WHEN** the user Ctrl+clicks the shelf's header
- **THEN** the shelf collapses and batch mode stays off

### Requirement: Dragging a batch selection

In batch mode, a row SHALL be dragged as described in "Dragging tasks". When the row's task menu acts on the
whole selection (see "Task menu of a batch selection": the row is selected, and so is at least one other row),
the drag SHALL carry every selected task, and every selected row SHALL be shown as dragged. A selected subtask
whose task (or a task above it) is selected too SHALL count as not selected: it moves with that task, under it.
Otherwise the drag SHALL carry only that row, as outside batch mode, and batch mode SHALL stay on. A drop of the
selection SHALL apply to all its tasks as described in task-operations ("Dragging a batch selection"), as one
undo step. After a drop on the board or the sidebar, batch mode SHALL stay on and the same tasks SHALL stay selected, so the
selection can be dragged on.

Where the selection would be placed among top-level tasks (a list in the sidebar, a list section or column, a
row, gap or end zone of a list board, a day, an hour, a quadrant, a column of "Recurring", a card of "Waiting for" or the
shelf), selected subtasks become top-level tasks. Before that, a dialog SHALL ask
"Turn subtasks into top-level tasks?", saying that the drag contains N subtasks that will be turned into
top-level tasks, and list them, each with the title of its task. Up to 7 subtasks SHALL be listed in full; with
more, the first 5 SHALL be listed and then "and N more", which shows the full list when clicked. The dialog SHALL
offer "Turn subtasks into top-level tasks" (focused, so Enter chooses it) and "Cancel", and a checkbox "Do not ask
in the future". "Cancel", Escape or closing the dialog SHALL change nothing and leave batch mode and the selection
as they are. Going ahead with the checkbox checked SHALL turn off the setting
"Ask before subtasks become top-level tasks" (see settings, "Working with tasks"); while it is off the dialog SHALL NOT be shown. The same
dialog SHALL ask before a selection dropped on the left half of a top-level task's line turns subtasks into
top-level tasks (see task-operations "Making a task a subtask by drag and drop"). On a task row that takes
subtasks (see "Dragging tasks"), a selection of nothing but subtasks SHALL be dropped as subtasks, as a single
subtask is; on a subtask row and among the shown subtasks of a task, a selection with top-level tasks SHALL be
too (see task-operations "Dropping a task among subtasks").

#### Scenario: Drag the selection to another list
- **GIVEN** batch mode in the list board with the tasks `a` and `c` of `Home` selected and `b` not
- **WHEN** the user drags `a` onto the section of `Work`
- **THEN** `a` and `c` are at the end of `Work` in this order, `b` stays in `Home`, a notice reports 2 tasks moved, and batch mode stays on with `a` and `c` selected

#### Scenario: Drag the selection on
- **GIVEN** the selection of the previous scenario, dropped on `Work`
- **WHEN** the user drags `c` onto the section of `Errands`
- **THEN** `a` and `c` move on to `Errands`

#### Scenario: Drag the selection to a list in the sidebar
- **GIVEN** batch mode with the tasks `a` and `c` of `Home` selected
- **WHEN** the user drags `a` onto `Work` in the sidebar
- **THEN** `a` and `c` are at the end of `Work`, and batch mode stays on with `a` and `c` selected

#### Scenario: Drag an unselected row in batch mode
- **GIVEN** batch mode with the tasks `a` and `c` selected and `b` not
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** only `b` moves, and batch mode stays on with `a` and `c` selected

#### Scenario: Selected subtask with its selected task
- **GIVEN** batch mode with the task `p`, its subtask `s` and the task `b` selected
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** no dialog is shown, and `p` (with `s` under it) and `b` are moved to `Work`

#### Scenario: Confirm turning subtasks into top-level tasks
- **GIVEN** batch mode with the task `b` and the subtask `s` of the unselected task `p` selected
- **WHEN** the user drags `b` onto the section of `Work`
- **THEN** a dialog lists `s` with `p`; after "Turn subtasks into top-level tasks", `b` and `s` are top-level tasks at the end of `Work`

#### Scenario: Cancel turning subtasks into top-level tasks
- **GIVEN** the dialog of the previous scenario
- **WHEN** the user clicks "Cancel"
- **THEN** nothing moves, and batch mode stays on with `b` and `s` selected

#### Scenario: Long list of subtasks
- **GIVEN** a dragged selection with 9 subtasks whose tasks are not selected
- **WHEN** the dialog opens
- **THEN** it lists the first 5 and "and 4 more"; clicking that lists all 9

#### Scenario: Do not ask in the future
- **GIVEN** the dialog is open
- **WHEN** the user checks "Do not ask in the future" and clicks "Turn subtasks into top-level tasks"
- **THEN** the subtasks are moved, the setting "Ask before subtasks become top-level tasks" is off, and the next such drag moves them without asking

#### Scenario: Selection of subtasks dropped on a task
- **GIVEN** batch mode with the subtasks `s1` and `s2` of `p` selected
- **WHEN** the user drags `s1` onto the line of the task `q`
- **THEN** `s1` and `s2` are the last subtasks of `q`, without a dialog

### Requirement: Batch range selection

Selection in batch mode SHALL follow the Nautilus file manager. Ctrl+clicking a top-level row, or clicking
its checkbox, SHALL toggle that row and make it the anchor. A plain click on a row SHALL do the same
where the setting "Click selects a single task in batch mode" (see settings) is off for the device; where it is on, the
default on desktop, it SHALL instead select only that row, deselect all others and make it the anchor. Shift+clicking a row SHALL select
every row from the anchor to that row, in display order, and deselect all other rows. Ctrl+Shift+clicking
a row SHALL give every row from the anchor to that row the anchor's current state (all selected if the
anchor is selected, all deselected if not) and leave the other rows as they are. Neither Shift+click nor
Ctrl+Shift+click SHALL move the anchor. Without an anchor on the board (none clicked yet in this batch
session, or the anchor row is no longer shown), a Shift+click or Ctrl+Shift+click SHALL toggle the
clicked row only and make it the anchor. On macOS, Cmd SHALL stand in for Ctrl. Shift+clicking SHALL NOT
select the rows' text. A click in the area around a row's checkbox (from the row's left edge to 20 px past the left edge
of the title text, and as far above and below the checkbox's centre as the row's left edge is from it) SHALL count
as a click on the checkbox, so it toggles the row even where a plain click selects only one row.

#### Scenario: Select a range
- **GIVEN** batch mode is on with rows a, b, c, d and e
- **WHEN** the user clicks b, then Shift+clicks d
- **THEN** b, c and d are checked and the bar shows "3 selected"

#### Scenario: Range upwards
- **GIVEN** batch mode is on with rows a to e
- **WHEN** the user clicks d, then Shift+clicks b
- **THEN** b, c and d are checked

#### Scenario: Shift+click replaces the selection
- **GIVEN** batch mode is on with rows a to e and a and e selected
- **WHEN** the user clicks c, then Shift+clicks d
- **THEN** only c and d are checked

#### Scenario: Shift+click again from the same anchor
- **GIVEN** batch mode is on with rows a to e
- **WHEN** the user clicks a, Shift+clicks e, then Shift+clicks c
- **THEN** a, b and c are checked and d and e are unchecked

#### Scenario: Ctrl+click toggles like a click
- **GIVEN** batch mode is on with rows a to e and a selected
- **WHEN** the user Ctrl+clicks a and then Ctrl+clicks c
- **THEN** only c is checked, and a later Shift+click on e selects c, d and e

#### Scenario: Ctrl+Shift+click adds a range
- **GIVEN** batch mode is on with rows a to e and a selected
- **WHEN** the user clicks c, then Ctrl+Shift+clicks e
- **THEN** a, c, d and e are checked and b is unchecked

#### Scenario: Ctrl+Shift+click removes a range
- **GIVEN** batch mode is on with rows a to e all selected
- **WHEN** the user clicks b to deselect it, then Ctrl+Shift+clicks d
- **THEN** b, c and d are unchecked while a and e stay checked

#### Scenario: Range with the checkboxes
- **GIVEN** batch mode is on with rows a to e
- **WHEN** the user ticks the checkbox of a, then Shift+clicks the checkbox of c
- **THEN** a, b and c are checked

#### Scenario: Shift+click without an anchor
- **GIVEN** batch mode has just been turned on
- **WHEN** the user Shift+clicks c
- **THEN** only c is checked

#### Scenario: Click selects only one task
- **GIVEN** "Click selects a single task in batch mode" is on and batch mode is on with rows a to e and a and b selected
- **WHEN** the user clicks d
- **THEN** only d is checked, and Ctrl+clicking b or ticking the checkbox of b then adds b

#### Scenario: Click beside the checkbox
- **GIVEN** "Click selects a single task in batch mode" is on and batch mode is on with rows a to e and a selected
- **WHEN** the user clicks between the checkbox of c and its title, or on the first 20 px of the title
- **THEN** a and c are checked

### Requirement: Select all tasks of a card

In batch mode the header of every card that shows task rows (a day card, the "Shelved tasks" card, a list section, a kanban or
recurring column, a matrix quadrant, a card of "Waiting for", the schedule's all-day section) SHALL show a checkbox. It SHALL
be checked when all top-level rows the card shows are selected (subtasks don't count, see "Batch selection of subtasks"), indeterminate when only some are, and
unchecked when none are. Clicking it SHALL select all of these rows, or deselect them all when all
were selected, without collapsing or expanding the card. It SHALL have the size of the row checkboxes
and be lined up with them, with as much space after it as a row leaves between its checkbox and its title. A collapsed card SHALL keep its checkbox, which selects the rows the card
shows when expanded. Completed tasks in a collapsed or not yet loaded completed group SHALL NOT be
selected. Cards outside
batch mode SHALL show no such checkbox, and neither SHALL cards without rows, except matrix quadrants (see
matrix-board).

#### Scenario: Select a whole day
- **GIVEN** batch mode is on in "My week" with three tasks on Sunday and one on Saturday
- **WHEN** the user clicks the checkbox in Sunday's header
- **THEN** Sunday's three rows are checked, Saturday's row is not and the bar shows "3 selected"

#### Scenario: Deselect a whole card
- **GIVEN** batch mode is on and all rows of a list section are selected
- **WHEN** the user clicks the section header's checkbox
- **THEN** none of its rows is selected and its checkbox is unchecked

#### Scenario: Partly selected card
- **GIVEN** batch mode is on and one of a card's two rows is selected
- **THEN** the card's checkbox is indeterminate
- **WHEN** the user clicks it
- **THEN** both rows are selected and the checkbox is checked

#### Scenario: Selection across cards
- **GIVEN** a task appears in two day cards of "My month"
- **WHEN** the user selects all of the first card
- **THEN** the task is selected in both cards, so the second card's checkbox shows its state

#### Scenario: Hidden rows stay unselected
- **GIVEN** batch mode is on and a list section has open tasks and a collapsed completed group
- **WHEN** the user clicks the section header's checkbox
- **THEN** only the open tasks are selected, and the section stays expanded

#### Scenario: Collapsed card
- **GIVEN** batch mode is on and a day card with a task is collapsed
- **THEN** its header still shows the checkbox
- **WHEN** the user clicks it
- **THEN** the task is selected, the card stays collapsed, and the task's row is checked once the card is expanded

#### Scenario: Select all tasks of a person
- **GIVEN** batch mode is on in "Waiting for" and two tasks wait for `Alice` and one for `Bob`
- **WHEN** the user clicks the checkbox in the heading of `Alice`
- **THEN** the bar shows "2 selected" and the heading of `Alice` shows the chip "2 tasks selected"

#### Scenario: Select all shelved tasks
- **GIVEN** batch mode is on in "My day" with two shelved tasks and one task planned for today
- **WHEN** the user clicks the checkbox in the header of "Shelved tasks"
- **THEN** both shelved rows are checked, today's row is not, and the card stays expanded

#### Scenario: Not outside batch mode
- **GIVEN** batch mode is off
- **THEN** no card header shows a checkbox, and none shows one for a card without tasks in batch mode

#### Scenario: Lined up with the rows
- **GIVEN** batch mode is on, on a desktop or a phone
- **THEN** each card's header checkbox is as large as the row checkboxes below it and starts at the same horizontal position
- **AND** the space between the header checkbox and what follows it equals the space between a row's checkbox and its title

### Requirement: Select all from a card's menu

The menu of every card that shows the checkbox of "Select all tasks of a card" in batch mode SHALL offer "Select all", in and
outside batch mode, and so SHALL the menu of the title of a list's page, for all rows of the page. The list menu of the
sidebar SHALL NOT offer it. It SHALL select the rows the checkbox selects and keep the other selected rows; outside batch
mode it SHALL turn batch mode on first. Once all of these rows are selected the entry SHALL read "Deselect all" and
deselect them, and batch mode SHALL stay on. Without rows the entry SHALL be disabled.

#### Scenario: Start batch mode with a card's rows
- **GIVEN** batch mode is off and Sunday's card in "My week" shows two tasks, one with a subtask
- **WHEN** the user chooses "Select all" in the card's menu
- **THEN** batch mode is on, the two tasks are selected, and the bar shows "2 selected"
- **WHEN** the user opens the menu again and chooses "Deselect all"
- **THEN** nothing is selected and batch mode stays on

#### Scenario: Add a card to the selection
- **GIVEN** batch mode is on in "All" with one task of `Work` and one of the two tasks of `Home` selected
- **WHEN** the user chooses "Select all" in the menu of the section `Home`
- **THEN** the bar shows "3 selected"

#### Scenario: Card without rows
- **WHEN** the user opens the menu of the section of an empty list
- **THEN** "Select all" is disabled

#### Scenario: Completed tasks out of sight
- **GIVEN** a list section shows an open task and a collapsed completed group
- **WHEN** the user chooses "Select all" in its menu
- **THEN** only the open task is selected

#### Scenario: Title of a list's page
- **GIVEN** the page of the list `Home` shows two tasks in the List, Board or Matrix layout
- **WHEN** the user chooses "Select all" in the menu of the title
- **THEN** both tasks are selected

#### Scenario: Columns by status
- **GIVEN** the Board layout of "All"
- **WHEN** the user chooses "Select all" in the menu of the "All" column, or of "In progress" when grouped by status
- **THEN** the rows of that column are selected

### Requirement: Time on rows

A row whose task has spent time or an estimate SHALL show them in its meta as `<spent> / <estimate>`
(`1h30m / 2h`), as the spent time alone when there is no estimate, and as `– / <estimate>` when
nothing is spent. For a task with subtasks the spent time shown SHALL be its own plus that of its
subtasks, and the estimate its own or, if it has none, the sum of its subtasks' estimates. Spent time
above the estimate SHALL be highlighted. Completed and failed tasks SHALL show their time as well.

#### Scenario: Spent and estimate
- **WHEN** the row of `- [ ] Write report [estimate::2h] [spent::1h30m]` is shown
- **THEN** its meta shows `1h30m / 2h`

#### Scenario: Spent only
- **WHEN** the row of `- [ ] a [spent::45m]` is shown
- **THEN** its meta shows `45m`

#### Scenario: Estimate only
- **WHEN** the row of `- [ ] a [estimate::1h]` is shown
- **THEN** its meta shows `– / 1h`

#### Scenario: Over the estimate
- **WHEN** the row of `- [ ] a [estimate::1h] [spent::1h20m]` is shown
- **THEN** `1h20m / 1h` is highlighted

#### Scenario: Time of subtasks
- **GIVEN** `- [ ] p [spent::10m]` with the subtasks `- [ ] c [spent::20m] [estimate::30m]` and `- [ ] d [estimate::1h]`
- **THEN** the row of `p` shows `30m / 1h30m`, and the row of `c` shows `20m / 30m`

#### Scenario: No time
- **WHEN** the row of `- [ ] a` is shown
- **THEN** its meta shows no time

### Requirement: Focus marker on rows

The row of the task of the running or paused focus session SHALL be marked at its circle; if that
task is a subtask, the row of its top-level task SHALL be marked as well. The marker SHALL NOT show
the running time, and other rows SHALL be unchanged.

#### Scenario: Focused task
- **GIVEN** a focus session runs for `Write report`
- **THEN** the row of `Write report` is marked on every board that shows it, and no other row is

#### Scenario: Focused subtask in a collapsed row
- **GIVEN** a focus session runs for `Outline`, a subtask of `Write report`, whose subtasks are collapsed
- **THEN** the row of `Write report` is marked

#### Scenario: Marker removed
- **GIVEN** the row of `Write report` is marked
- **WHEN** the session is stopped
- **THEN** the row is no longer marked

### Requirement: Deadline mark

The meta of an open task with a deadline SHALL show a deadline mark after its date: "Due" followed
by the deadline as a relative date (e.g. "Due today", "Due Fri", "Due 12/31 Thu"), with the full
date as its tooltip. A deadline-only task SHALL show the mark in place of a date. The mark SHALL be
highlighted as a warning when the deadline is today or at most N days ahead, N being the setting
"Warn N days before deadline", or when the task's date is after its deadline. When the deadline is
before today, the mark SHALL read "Overdue N days" and be highlighted like an overdue date. Rows of
completed tasks SHALL show no deadline mark.

#### Scenario: Deadline far ahead
- **GIVEN** the interface is English, today is Saturday 2026-12-05, "Warn N days before deadline" is 2 and the task `- [ ] Report 📅 2026-12-08 🗓️ 2026-12-11`
- **THEN** its row shows "Tue" and the mark "Due Fri", not highlighted

#### Scenario: Deadline close
- **GIVEN** today is 2026-12-09, "Warn N days before deadline" is 2 and the task `- [ ] Report 📅 2026-12-09 🗓️ 2026-12-11`
- **THEN** the mark "Due Fri" is highlighted as a warning

#### Scenario: Warning turned off
- **GIVEN** today is 2026-12-11, "Warn N days before deadline" is 0 and the task `- [ ] Report 📅 2026-12-11 🗓️ 2026-12-11`
- **THEN** the mark "Due today" is not highlighted

#### Scenario: Deadline passed
- **GIVEN** today is 2026-12-14 and the open task `- [ ] Report 📅 2026-12-14 🗓️ 2026-12-11 [postponed::6]`
- **THEN** its row shows "Postponed 6 days" and the highlighted mark "Overdue 3 days"

#### Scenario: Planned after the deadline
- **GIVEN** today is 2026-12-05, "Warn N days before deadline" is 2 and the task `- [ ] Report 📅 2026-12-20 🗓️ 2026-12-18`
- **THEN** the mark "Due 12/18 Fri" is highlighted as a warning

#### Scenario: Deadline-only task
- **GIVEN** today is Saturday 2026-12-05 and the task `- [ ] Tax return 🗓️ 2026-12-31`
- **THEN** its row shows no date and the mark "Due 12/31 Thu", with the tooltip "Deadline: 2026-12-31"

#### Scenario: Completed task
- **GIVEN** the task `- [x] Report 📅 2026-12-08 🗓️ 2026-12-11 ✅ 2026-12-09`
- **THEN** its row shows no deadline mark
