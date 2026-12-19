## MODIFIED Requirements

### Requirement: My day

"My day" SHALL show the days starting at today (shifted by ‹ and ›, reset by "Today"), for 1, 3 or
7 days as chosen with the "Today only" / "3 days" / "7 days" buttons (saved; 3 by default). In the
list layout (see "Planning board layouts") the days SHALL be a stack of day cards. Each card SHALL
show the date with "Today", "Tomorrow" or "In 2 days" where it applies,
the number of open tasks, a `+` button for a new task on that day and the day's tasks sorted by the
current sort mode.

#### Scenario: Day span
- **WHEN** the user clicks "7 days"
- **THEN** seven day cards are shown, also after a restart

#### Scenario: Navigate
- **WHEN** the user clicks › in "My day" with 3 days shown
- **THEN** the cards show tomorrow and the two days after it

#### Scenario: Three days by default
- **GIVEN** a new installation and today is 2026-12-18
- **WHEN** "My day" is shown
- **THEN** cards for 2026-12-18, 2026-12-19 and 2026-12-20 are shown, labeled "Today", "Tomorrow" and "In 2 days"

#### Scenario: Today only
- **WHEN** the user clicks "Today only"
- **THEN** only one day card is shown

#### Scenario: Back to today
- **GIVEN** the user clicked › twice
- **WHEN** the user clicks "Today"
- **THEN** the first card shows today again

#### Scenario: Previous day
- **WHEN** the user clicks ‹ in "My day"
- **THEN** the first card shows yesterday, without a "Today" label

#### Scenario: Card contents
- **GIVEN** tomorrow has two open tasks and one completed task, and "Hide completed" is off
- **THEN** tomorrow's card shows the date with "Tomorrow", the number 2, a `+` button and the three tasks sorted by the current sort mode

#### Scenario: New task on a day
- **WHEN** the user clicks `+` on the card of 2026-12-20
- **THEN** "New task" opens with the date 2026-12-20

### Requirement: My week

"My week" SHALL show the seven days Monday to Sunday of the current week (shifted by ‹ and › by a
week, reset by "This week"). In the list layout (see "Planning board layouts") it SHALL show one card per
day with weekday, date, a "today" marker, the number of open tasks and a `+` button, with the same
drop behavior as "My day".

#### Scenario: Week starts on Monday
- **GIVEN** today is Sunday 2026-12-06
- **THEN** "My week" shows Monday 2026-11-30 to Sunday 2026-12-06

#### Scenario: Navigate weeks
- **GIVEN** today is Friday 2026-12-18
- **WHEN** the user clicks › in "My week"
- **THEN** Monday 2026-12-21 to Sunday 2026-12-27 are shown
- **WHEN** the user clicks "This week"
- **THEN** Monday 2026-12-14 to Sunday 2026-12-20 are shown again

#### Scenario: Day card in My week
- **GIVEN** today is Friday 2026-12-18
- **THEN** the card of 2026-12-18 shows its weekday, its date, a "today" marker, the number of open tasks and a `+` button

#### Scenario: Drop in My week
- **WHEN** the user drops a task of Monday on Wednesday's card
- **THEN** the task is rescheduled to Wednesday

## ADDED Requirements

### Requirement: Planning board layouts

"My day" and "My week" SHALL each be shown in the list layout (the stack of day cards) or the board
layout (the timeline of "Timeline columns"). The header button ("Board" / "List") SHALL switch the
shown board between them. The choice SHALL be saved for each of the two boards on its own,
independently of the layout of "All"; the list layout is the default. The board layout SHALL show
the same days as the list layout, with the same date navigation and day span. Switching to the board
layout SHALL end batch mode.

#### Scenario: Switch My week to the board
- **GIVEN** today is Saturday 2026-12-19
- **WHEN** the user clicks "Board" in "My week"
- **THEN** a timeline with seven columns from Monday 2026-12-14 to Sunday 2026-12-20 is shown, also after a restart
- **AND** the button reads "List"

#### Scenario: Switch back to the list
- **GIVEN** "My week" is shown in the board layout
- **WHEN** the user clicks "List"
- **THEN** the seven day cards are shown again, also after a restart

#### Scenario: List layout by default
- **GIVEN** a new installation
- **THEN** "My day" and "My week" show day cards

#### Scenario: Each board keeps its own layout
- **GIVEN** "All" uses the kanban layout and "My day" the list layout
- **WHEN** the user clicks "Board" in "My week"
- **THEN** "My day" still shows day cards and "All" still shows the kanban layout

#### Scenario: Day span in the board
- **GIVEN** today is 2026-12-19 and "My day" is shown in the board layout with "3 days"
- **THEN** the timeline has the columns 2026-12-19, 2026-12-20 and 2026-12-21
- **WHEN** the user clicks "7 days"
- **THEN** the timeline has seven columns from 2026-12-19 to 2026-12-25

#### Scenario: Navigate in the board
- **GIVEN** today is Saturday 2026-12-19 and "My week" is shown in the board layout
- **WHEN** the user clicks ›
- **THEN** the columns show Monday 2026-12-21 to Sunday 2026-12-27
- **WHEN** the user clicks "This week"
- **THEN** the columns show Monday 2026-12-14 to Sunday 2026-12-20 again

#### Scenario: Batch mode ends
- **GIVEN** batch mode is on in the list layout of "My day"
- **WHEN** the user clicks "Board"
- **THEN** batch mode is off

### Requirement: Timeline columns

In the board layout the plugin SHALL show one column per day, side by side, under a heading with the
day's label (in "My day" the date with "Today", "Tomorrow" or "In 2 days" where it applies, in "My
week" weekday and date), the number of the day's open tasks and a `+` button for a new task on that
day. Today's column SHALL be marked. All columns SHALL share one "All day" strip row (see "All-day
strip") and one row per hour from 07:00 to 23:00 with the hour's label on the left (see "Timeline
hours"). Which task is shown on which day SHALL follow "Tasks on a day", without shelved tasks. The
search, the tag and list filters and "Hide completed" SHALL apply to every column; a column without
tasks SHALL stay in place.

#### Scenario: Columns of My week
- **GIVEN** today is Saturday 2026-12-19 and "My week" is shown in the board layout
- **THEN** seven columns are shown, headed by weekday and date from Monday 2026-12-14 to Sunday 2026-12-20, and Saturday's column is marked as today

#### Scenario: Column headings of My day
- **GIVEN** today is 2026-12-19 and "My day" is shown in the board layout with "3 days"
- **THEN** the columns are headed "Today", "Tomorrow" and "In 2 days" with their dates

#### Scenario: Open count and new task
- **GIVEN** 2026-12-16 has two open tasks and one completed task
- **THEN** the heading of 2026-12-16 shows the number 2
- **WHEN** the user clicks `+` in that heading
- **THEN** "New task" opens with the date 2026-12-16

#### Scenario: Hours of the board
- **WHEN** the board layout is shown
- **THEN** it has one row per hour from 07:00 to 23:00 across all columns, each labeled on the left

#### Scenario: Overdue tasks on today
- **GIVEN** today is 2026-12-19 and the open task `a 📅 2026-12-15 ⏰ 10:00`
- **THEN** `a` is shown in the 10:00 row of the column of 2026-12-15 and of the column of 2026-12-19

#### Scenario: Search empties a column
- **GIVEN** 2026-12-16 has only the task `Report` and the user searches for `call`
- **THEN** the column of 2026-12-16 is still shown, without tasks

#### Scenario: Hide completed
- **GIVEN** the completed task `- [x] a 📅 2026-12-16 ⏰ 09:00` and "Hide completed" is on
- **THEN** the column of 2026-12-16 does not show `a`
- **WHEN** the user turns "Hide completed" off
- **THEN** `a` is shown in the 09:00 row, marked as completed

### Requirement: All-day strip

The "All day" strip SHALL show each day's tasks without a time as chips in the day's column, sorted
by the current sort mode (in "Manual" by the day's order). A chip SHALL show a completion circle and
the title, in the color of the task's list. With more than one column, a day SHALL show at most three
chips followed by "+n more" with the number of further tasks; clicking "+n more" SHALL show all chips
of all days, and the strip's label SHALL then offer "Show less". The expanded state SHALL be kept
until the view is reopened. With one column, all chips SHALL be shown.

#### Scenario: Untimed task
- **GIVEN** the task `Taxes 📅 2026-12-18` in the green list `Home`
- **THEN** the "All day" strip shows a green chip with a completion circle and `Taxes` in the column of 2026-12-18

#### Scenario: More than three
- **GIVEN** "My week" in the board layout and five untimed tasks on 2026-12-19
- **THEN** the column of 2026-12-19 shows the first three by the current sort mode and "+2 more"
- **WHEN** the user clicks "+2 more"
- **THEN** all five chips are shown, and every other day shows all of its chips
- **WHEN** the user clicks "Show less"
- **THEN** three chips and "+2 more" are shown again

#### Scenario: One column shows all
- **GIVEN** "My day" in the board layout with "Today only" and five untimed tasks today
- **THEN** all five chips are shown and no "+n more"

#### Scenario: Manual order
- **GIVEN** the sort mode "Manual" and today's untimed tasks `A [order::2]` and `B [order::1]`
- **THEN** today's column shows `B` above `A`

### Requirement: Multi-day bars

An untimed multi-day task SHALL be shown once, as a bar at the top of the "All day" strip that spans
the columns of its days, with a completion circle and its title in the color of its list. A bar
whose range starts before the first column or ends after the last one SHALL show that it continues
on that side. Bars SHALL NOT count toward the three chips of a day. A multi-day task with a time
SHALL be shown in its hour on each of its days instead.

#### Scenario: Bar across three days
- **GIVEN** "My week" shows 2026-12-14 to 2026-12-20 in the board layout and the task `Trip 🛫 2026-12-14 📅 2026-12-16`
- **THEN** one bar `Trip` spans the columns of Monday, Tuesday and Wednesday

#### Scenario: Bar cut off at the edge
- **GIVEN** the same week and the task `Fair 🛫 2026-12-19 📅 2026-12-22`
- **THEN** the bar `Fair` spans Saturday and Sunday and shows that it continues after Sunday

#### Scenario: Bars and the chip limit
- **GIVEN** the bar `Trip` covers 2026-12-14, which also has three untimed tasks
- **THEN** the column of 2026-12-14 shows the bar and three chips, and no "+n more"

#### Scenario: Multi-day task with a time
- **GIVEN** the task `Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00`
- **THEN** `Course` is shown in the 09:00 row of Monday, Tuesday and Wednesday and not as a bar

### Requirement: Timeline hours

A task with a time SHALL be shown as an event in the row of its hour in its day's column, with times
before 07:00 shown at 07:00 and after 23:00 at 23:00. An event SHALL show a completion circle, its
time and its title on one line, in the color of its list, with the full title as tooltip. Several
events in one hour of a day SHALL be stacked, earliest first, and the hour's row SHALL grow for all
columns so that the rows of all days stay aligned.

#### Scenario: Event in its hour
- **GIVEN** the task `Standup 📅 2026-12-15 ⏰ 09:30` in the red list `Work`
- **THEN** the 09:00 row of the column of 2026-12-15 shows a red event with a completion circle, `09:30` and `Standup`

#### Scenario: Early and late tasks
- **GIVEN** tasks on 2026-12-15 at `⏰ 06:30` and `⏰ 23:45`
- **THEN** they are shown in the 07:00 row with the time 06:30 and in the 23:00 row with the time 23:45

#### Scenario: Several events in one hour
- **GIVEN** tasks on 2026-12-19 at `⏰ 09:40` and `⏰ 09:10` and one task on 2026-12-15 at `⏰ 09:00`
- **THEN** the 09:00 row of 2026-12-19 shows 09:10 above 09:40
- **AND** the 10:00 row starts at the same height in every column

#### Scenario: Long title
- **GIVEN** an event whose title does not fit its column
- **THEN** the title is cut off on one line and the tooltip shows the full title

### Requirement: Current time in the timeline

When today is one of the shown days, the plugin SHALL show a line at the current minute in the
current hour of today's column, and opening the board (clicking it in the sidebar, switching to the
board layout, or as the view's default section) SHALL scroll today's column and the current hour
into view. Other columns SHALL show no line.

#### Scenario: Line in today's column
- **GIVEN** it is 14:30 on Saturday 2026-12-19 and "My week" is opened in the board layout
- **THEN** Saturday's column shows a line halfway down its 14:00 row, the row is scrolled into view, and no other column shows a line

#### Scenario: Today not shown
- **GIVEN** "My week" shows next week in the board layout
- **THEN** no column is marked as today and no line is shown

#### Scenario: Today's column scrolled into view
- **GIVEN** today is Sunday and the seven columns do not fit the pane
- **WHEN** the user opens "My week" in the board layout
- **THEN** Sunday's column is scrolled into view

### Requirement: Timeline clicks

Clicking the empty part of an hour of a day SHALL open "New task" with that day and hour; clicking
the empty part of a day's "All day" strip SHALL open "New task" with that day and no time. Clicking a
chip, bar or event SHALL open the task in the detail drawer, and its circle SHALL complete or reopen
it. `↑` and `↓` SHALL select the shown tasks day by day, within a day the "All day" strip
first and then the hours.

#### Scenario: Click an empty hour
- **WHEN** the user clicks the empty part of the 15:00 row in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and the time 15:00

#### Scenario: Click the all-day strip
- **WHEN** the user clicks the empty part of the "All day" strip in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and no time

#### Scenario: Open and complete
- **WHEN** the user clicks an event
- **THEN** the task opens in the detail drawer
- **WHEN** the user clicks the circle of an open chip
- **THEN** the task is completed, and clicking the circle again reopens it

### Requirement: Task menu in the timeline

Right-clicking or long-pressing a chip, bar or event SHALL open the task menu, with "Move to shelf"
as on a row of the list layout. On hover or focus a chip, bar or event SHALL show a `⋯` button that
opens the same menu.

#### Scenario: Task menu
- **WHEN** the user right-clicks the chip of `a` in the column of 2026-12-17
- **THEN** the task menu opens and offers "Move to shelf"
- **WHEN** the user hovers the chip
- **THEN** it shows a `⋯` button that opens the same menu

### Requirement: Timeline drops

In the board layout chips, bars and events SHALL be draggable, and every hour of every day and every
day's part of the "All day" strip SHALL be a drop target. Dropping a task on an hour SHALL set its
date to that day and its time to the full hour; a task whose time is already in that hour SHALL keep
its minutes. Dropping a task on a day's "All day" strip SHALL set its date to that day and remove
its time. The postponed count SHALL change as for a drop on a day card (task-operations
"Postponed counter" and "Postponed counter on rescheduling"). Each drop SHALL be one undo step and show a notice naming the new day and, on an
hour, the time. In the sort mode "Manual" the "All day" strip SHALL NOT be reordered by dropping.

#### Scenario: Move to another day and hour
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the 14:00 row of the column of 2026-12-17
- **THEN** the task reads `📅 2026-12-17 ⏰ 14:00` and a notice names 2026-12-17 and 14:00

#### Scenario: Same hour on another day keeps the minutes
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the 10:00 row of the column of 2026-12-17
- **THEN** the task reads `📅 2026-12-17 ⏰ 10:20`

#### Scenario: Give an untimed task a time
- **WHEN** the user drops the chip of `Taxes 📅 2026-12-18` on the 16:00 row of the column of 2026-12-18
- **THEN** the task gets `⏰ 16:00` and keeps its date

#### Scenario: Drop on the all-day strip removes the time
- **GIVEN** the task `Dentist 📅 2026-12-15 ⏰ 10:20`
- **WHEN** the user drops it on the "All day" strip of the column of 2026-12-16
- **THEN** the task reads `📅 2026-12-16` without a time, and a notice "Rescheduled to …" names the new date

#### Scenario: Later day counts as postponed
- **GIVEN** the task `a 📅 2026-12-15`
- **WHEN** the user drops it on the "All day" strip of the column of 2026-12-17
- **THEN** the task has `[postponed::2]`

#### Scenario: One undo step
- **WHEN** the user drops a task on another day and presses Ctrl+Z
- **THEN** the task has its previous date, start date, time and postponed count

#### Scenario: No reordering in the strip
- **GIVEN** the sort mode "Manual" and today's untimed tasks `A` and `B`, in this order
- **WHEN** the user drops `A` on today's "All day" strip
- **THEN** the order is still `A`, `B` and no file is changed

### Requirement: Dropping a multi-day task in the timeline

A multi-day task dropped in the timeline SHALL keep its length. Dropped from a day of its range, its
start date and its date SHALL move by the number of days between the two columns. Otherwise (overdue
on today, or from "Shelved tasks") its date SHALL become the drop day and its start date SHALL move
by the same number of days. Its time SHALL change as in "Timeline drops".

#### Scenario: Multi-day task moves as a whole
- **GIVEN** the bar `Trip 🛫 2026-12-14 📅 2026-12-16`
- **WHEN** the user drags it from Tuesday's column to Thursday's "All day" strip
- **THEN** the task reads `🛫 2026-12-16 📅 2026-12-18`

#### Scenario: Timed multi-day task
- **GIVEN** the task `Course 🛫 2026-12-14 📅 2026-12-16 ⏰ 09:00`
- **WHEN** the user drags its event from Monday's column to the 13:00 row of Tuesday's column
- **THEN** the task reads `🛫 2026-12-15 📅 2026-12-17 ⏰ 13:00`

#### Scenario: Overdue multi-day task
- **GIVEN** today is 2026-12-19 and the open task `Draft 🛫 2026-12-14 📅 2026-12-15` is shown on today's column
- **WHEN** the user drags it from today's column to the "All day" strip of 2026-12-20
- **THEN** the task reads `🛫 2026-12-19 📅 2026-12-20`

### Requirement: Shelf in the board layout

In the board layout the "Shelved tasks" card SHALL be shown below the timeline, as described in
"Shelved tasks card", and shelved tasks SHALL NOT be shown in the columns. Dropping a shelved task on
an hour or on a day's "All day" strip SHALL take it off the shelf in addition to "Timeline drops".

#### Scenario: Shelved task stays out of the columns
- **GIVEN** the tasks `a 📅 2026-12-18 ⏰ 09:00` and `b 📅 2026-12-18 ⏰ 10:00 [shelved::yes]`
- **WHEN** "My week" is shown in the board layout
- **THEN** the column of 2026-12-18 shows `a` and not `b`, and "Shelved tasks" below the timeline shows `b`

#### Scenario: Drop from the shelf
- **GIVEN** the shelved task `b 📅 2026-12-18 [shelved::yes]`
- **WHEN** the user drops `b` from "Shelved tasks" on the 11:00 row of the column of 2026-12-16
- **THEN** `b` is no longer shelved and reads `📅 2026-12-16 ⏰ 11:00`

#### Scenario: Shelve from a chip
- **WHEN** the user chooses "Move to shelf" in the menu of the chip of `a`
- **THEN** `a` leaves its column, appears in "Shelved tasks" and keeps its date

### Requirement: Timeline in narrow panes

A day's column SHALL be at least 120 pixels wide. When the columns do not all fit the board, the
columns SHALL scroll sideways while the hour labels stay in place on the left, and the day headings
SHALL stay in place at the top while the board scrolls down. This SHALL also apply on phones. On
touch devices nothing SHALL be draggable (see mobile "Touch gestures"); clicks and long-presses work
as in "Timeline clicks" and "Task menu in the timeline".

#### Scenario: Seven days on a phone
- **GIVEN** the view is 400 pixels wide and "My week" is shown in the board layout
- **THEN** fewer than seven columns are visible, each at least 120 pixels wide
- **WHEN** the user scrolls the columns sideways
- **THEN** the other days come into view and the hour labels stay at the left edge

#### Scenario: Headings stay on top
- **WHEN** the user scrolls the board down to 20:00
- **THEN** the day headings are still shown above the columns

#### Scenario: Wide pane
- **GIVEN** the board is 1200 pixels wide and "My week" is shown in the board layout
- **THEN** all seven columns are shown with equal width and nothing scrolls sideways

#### Scenario: Tap on a phone
- **GIVEN** a touch device
- **WHEN** the user taps the empty part of the 15:00 row in the column of 2026-12-17
- **THEN** "New task" opens with the date 2026-12-17 and the time 15:00
