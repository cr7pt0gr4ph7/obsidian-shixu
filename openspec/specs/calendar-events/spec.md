# calendar-events Specification

## Purpose

Defines the calendar feeds a user adds in the settings (iCalendar addresses or `.ics` files in the vault), how they are fetched, cached and kept private, and how their events are shown, read-only, on the planning boards "My day", "My week", "My month" and "Schedule".

## Requirements

### Requirement: Calendar feeds

The settings SHALL have the page "External calendars", with a description. Its link SHALL show how many
calendars there are, also without any ("0 calendars"). The page SHALL list the calendar feeds, one row per feed, with a "Name", a "Source", a color, an "Enabled" toggle
and a control to delete the feed. The page's description SHALL have a button "Add calendar"; the feeds SHALL follow it in the
same box, and after them "Refresh calendars", "Refresh interval" and "Keep addresses out of the settings file". A feed's color SHALL be chosen with
the same color picker as a list's color; a new feed SHALL get a color no other feed uses. The description
SHALL say what a feed is; without feeds, the list SHALL say that there are none. Changes SHALL be saved immediately and SHALL update an
open view. Deleting a feed SHALL ask for confirmation and SHALL remove its events and its cache.

#### Scenario: Add a feed
- **WHEN** the user clicks "Add calendar", enters the name `Work` and the source `https://example.com/work.ics` and confirms
- **THEN** a row `Work` is listed with a color and "Enabled" on, and the events of the feed appear in an open "Schedule"

#### Scenario: No feeds
- **GIVEN** a new installation
- **THEN** the settings page "External calendars" says "No calendars yet." below a description that explains what a calendar feed is

#### Scenario: Disable a feed
- **GIVEN** the feed `Work` has an event today
- **WHEN** the user turns "Enabled" off for `Work`
- **THEN** the event is no longer shown on any board, and the feed is not refreshed

#### Scenario: Delete a feed
- **WHEN** the user deletes the feed `Work` and confirms
- **THEN** the row and its events are gone, and its cache file is removed

#### Scenario: Number of calendars on the link
- **GIVEN** two calendar feeds
- **WHEN** the user opens the plugin's settings tab
- **THEN** the link "External calendars" shows "2 calendars"
- **WHEN** the user deletes both and goes back
- **THEN** the link shows "0 calendars"

### Requirement: Feed sources

A feed's source SHALL be an address starting with `https://`, `http://` or `webcal://`, or the path
of an `.ics` file in the vault. A `webcal://` address SHALL be fetched as `https://`. While the user
types a source that is not an address, the `.ics` files of the vault SHALL be suggested. Any other
source SHALL be marked as invalid and SHALL NOT be saved.

#### Scenario: Webcal address
- **WHEN** the user enters the source `webcal://example.com/home.ics`
- **THEN** the plugin fetches `https://example.com/home.ics`

#### Scenario: Vault file
- **GIVEN** the vault holds `Calendars/School.ics`
- **WHEN** the user types `Sch` in "Source"
- **THEN** `Calendars/School.ics` is suggested, and picking it sets it as the source

#### Scenario: Invalid source
- **WHEN** the user enters the source `ftp://example.com/a.ics`
- **THEN** the field is marked as invalid and the feed is not saved

### Requirement: Checking a new feed

When a feed is added or its source is changed, the plugin SHALL fetch it once and show the result
in the feed's row: the number of events found, or the reason it failed. A feed that failed SHALL
still be saved.

#### Scenario: Feed found
- **WHEN** the user adds a feed whose file holds 42 events
- **THEN** the row shows "42 events"

#### Scenario: Not a calendar
- **WHEN** the user adds a feed whose address returns a web page
- **THEN** the row shows that the address is not a calendar feed, and the feed stays in the list

### Requirement: Refreshing feeds

The plugin SHALL refresh every enabled feed when it starts, at the refresh interval while a Quiet Tasks view is
open, when the window becomes visible again and the last refresh is older than the interval (see "Refresh interval"), and
when the user runs the command "Refresh calendars" or clicks "Refresh" on the settings page "External calendars".
A feed from a vault file SHALL be read again when the file changes. A refresh SHALL NOT delay the
first display of a board.

#### Scenario: Refresh by command
- **GIVEN** a new event was added to the calendar behind the feed `Work`
- **WHEN** the user runs "Refresh calendars"
- **THEN** the event appears on its day, and a notice says the calendars were refreshed

#### Scenario: Vault file changed
- **GIVEN** a feed with the source `Calendars/School.ics`
- **WHEN** the file is replaced by a version with one more event
- **THEN** the event appears without a manual refresh

#### Scenario: Back after a pause
- **GIVEN** "Refresh interval" is "30 min", and the feeds were refreshed 45 minutes ago and Obsidian was in the background since
- **WHEN** the user returns to Obsidian with the Quiet Tasks view open
- **THEN** the feeds are refreshed

#### Scenario: Board shown first
- **WHEN** the Quiet Tasks view opens on "My day" while feeds are being fetched
- **THEN** the tasks are shown at once, and the events appear when they are ready

### Requirement: Refresh interval

The settings page "External calendars" SHALL offer "Refresh interval" below "Refresh calendars", with the choices "Manual",
"At startup", "30 seconds", "1 min", "5 min", "15 min", "30 min" (the default), "1 hour", "2 hours", "3 hours", "6 hours",
"12 hours" and "24 hours". With "Manual" the plugin SHALL refresh the feeds only when the user asks for it, with "At startup"
also when it starts, and with a time also at this interval while a Quiet Tasks view is open. A refresh SHALL NOT start
at the interval while another is still running. A changed interval SHALL apply at once. Whatever the choice, a new feed
SHALL be checked (see "Checking a new feed") and a feed from a vault file SHALL be read again when the file changes. A saved
value that is none of the choices SHALL be read as "30 min".

The description of "Refresh calendars" SHALL say when the feeds are refreshed with the chosen interval, with a time in bold,
and SHALL follow a change at once.

#### Scenario: Description follows the interval
- **GIVEN** a new installation
- **THEN** "Refresh calendars" says "Happens by itself when Obsidian starts and every **30 min** while the view is open."
- **WHEN** the user sets "Refresh interval" to "2 hours"
- **THEN** it says "every **2 hours**" instead
- **WHEN** the user sets it to "At startup"
- **THEN** it says "Happens by itself only when Obsidian starts."

#### Scenario: Every 30 seconds
- **GIVEN** "Refresh interval" is "30 seconds" and the Quiet Tasks view is open
- **WHEN** 30 seconds have passed since the last refresh
- **THEN** the feeds are refreshed

#### Scenario: Only at startup
- **GIVEN** "Refresh interval" is "At startup"
- **WHEN** Obsidian starts and stays open for a day
- **THEN** the feeds are refreshed once

#### Scenario: Manual
- **GIVEN** "Refresh interval" is "Manual"
- **WHEN** Obsidian starts, stays open for a day and is brought back from the background
- **THEN** no feed is refreshed, and the boards show the events of the last refresh
- **WHEN** the user clicks "Refresh"
- **THEN** the feeds are refreshed

### Requirement: Event cache

The plugin SHALL keep the content of each feed as fetched last in a file in the plugin's folder and
SHALL show the events from it until a refresh succeeds. The cache SHALL NOT be written to the vault's
notes or to the settings file. Removing the cache SHALL lose nothing but the offline copy.

#### Scenario: Offline start
- **GIVEN** the feed `Work` was fetched yesterday with an event today at 09:30, and the device is offline
- **WHEN** Obsidian starts and the user opens "Schedule"
- **THEN** the event is shown at 09:30

#### Scenario: Cache removed
- **GIVEN** the cache files were deleted while Obsidian was closed
- **WHEN** Obsidian starts online
- **THEN** the feeds are fetched and their events are shown as before

### Requirement: Feed errors

A feed that cannot be fetched or read SHALL keep the events fetched last. Its row in the settings
SHALL show "Updated <time>" after a success or the reason after a failure, together with the time
of the last success. A refresh that the user did not ask for SHALL NOT show a notice when it fails;
while any enabled feed's last refresh failed, the events button SHALL show a warning mark and say so
in its tooltip. A refresh the user asked for SHALL show a notice naming the feeds that failed.

#### Scenario: Server error in the background
- **GIVEN** the feed `Work` was last fetched at 08:00, and its address now answers with an error
- **WHEN** the feeds are refreshed by the timer
- **THEN** no notice is shown, the events from 08:00 stay, the events button shows a warning mark, and the row of `Work` shows the error and "Updated 08:00"

#### Scenario: Manual refresh fails
- **GIVEN** the device is offline
- **WHEN** the user runs "Refresh calendars"
- **THEN** a notice says that `Work` could not be refreshed

#### Scenario: Recovered
- **GIVEN** the feed `Work` failed at the last refresh
- **WHEN** the next refresh succeeds
- **THEN** the warning mark is gone and the row shows "Updated <time>"

#### Scenario: Unreadable event
- **GIVEN** a feed with 10 events, one of which has no start
- **THEN** the other 9 events are shown and the feed counts as refreshed

### Requirement: Feed URLs as secrets

The settings page "External calendars" SHALL offer "Keep addresses out of the settings file", with a description, off by
default. While it is off, feed addresses SHALL be saved in the plugin's settings file, and the
description SHALL say that this file may be synced or committed with the vault. While it is on,
feed addresses SHALL be saved in Obsidian's secret storage and SHALL NOT be written to the settings
file. Turning it on or off SHALL move the addresses of the existing feeds. In Obsidian versions
without secret storage (before 1.11.4) the setting SHALL be shown disabled with the reason. A feed
whose address is missing on a device SHALL say "Enter the address on this device" in its row and
SHALL show no events. Paths of vault files are not secrets and SHALL stay in the settings file.

#### Scenario: Turn it on
- **GIVEN** the feed `Work` with an address in the settings file
- **WHEN** the user turns "Keep addresses out of the settings file" on
- **THEN** the settings file no longer contains the address, and the feed keeps working

#### Scenario: Turn it off
- **GIVEN** "Keep addresses out of the settings file" is on
- **WHEN** the user turns it off
- **THEN** the addresses are saved in the settings file again

#### Scenario: Second device
- **GIVEN** "Keep addresses out of the settings file" is on and the settings were synced to a phone that has no secret for `Work`
- **THEN** the row of `Work` on the phone says "Enter the address on this device", and after the user enters it the events appear

#### Scenario: Older Obsidian
- **GIVEN** Obsidian 1.10
- **THEN** "Keep addresses out of the settings file" is disabled and says that it needs Obsidian 1.11.4 or later

### Requirement: Feed URLs stay private

The settings SHALL show only the host of a saved feed address (e.g. `calendar.google.com`), with a
control to replace the address. The full address SHALL NOT appear in notices, error texts, tooltips
or the developer console. The plugin SHALL send a feed's address only to that address's own server.

#### Scenario: Saved address
- **GIVEN** the feed `Work` with the source `https://calendar.google.com/calendar/ical/abc/private-123/basic.ics`
- **WHEN** the user opens the settings page "External calendars"
- **THEN** the row shows `calendar.google.com` and not the rest of the address

#### Scenario: Error text
- **WHEN** the feed above fails with a server error
- **THEN** the row and any notice name the feed `Work` and the error, not the address

### Requirement: Events on a day

A timed event SHALL appear on every day, in the device's time zone, on which it runs; an event that
ends at midnight SHALL NOT appear on the day that starts then. An all-day event SHALL appear on
every date from its start to the day before its end, whatever the time zone. Cancelled events SHALL
NOT appear. An event without a title SHALL be shown as "(No title)".

#### Scenario: Timed event
- **GIVEN** an event on 2026-12-18 from 09:30 to 10:15
- **THEN** it appears on December 18 only

#### Scenario: All-day event
- **GIVEN** an all-day event with the start 2026-12-18 and the end 2026-12-19
- **THEN** it appears on December 18 only

#### Scenario: Multi-day event
- **GIVEN** an all-day event `Conference` with the start 2026-12-08 and the end 2026-12-11
- **THEN** it appears on December 8, 9 and 10, with the badge `12/8~12/10 · day 2/3` on December 9

#### Scenario: Across midnight
- **GIVEN** an event from 2026-12-18 22:00 to 2026-12-19 01:00
- **THEN** it appears on December 18 with `22:00–01:00` and on December 19 with `until 01:00`

#### Scenario: Ends at midnight
- **GIVEN** an event from 2026-12-18 22:00 to 2026-12-19 00:00
- **THEN** it appears on December 18 only

#### Scenario: Cancelled event
- **GIVEN** an event with the status `CANCELLED`
- **THEN** it does not appear

### Requirement: Recurring events

A recurring event SHALL appear on every day its rule yields, without the excluded dates, and with
occurrences that were moved or changed shown as changed.

#### Scenario: Weekly event
- **GIVEN** an event `Standup` at 09:30 that repeats every week on Monday and Thursday from 2026-12-07
- **THEN** it appears on December 7, 10, 14 and 17 and not on December 8

#### Scenario: Excluded date
- **GIVEN** the event above with December 14 excluded
- **THEN** it does not appear on December 14

#### Scenario: Moved occurrence
- **GIVEN** the event above whose occurrence of December 17 was moved to December 18 at 11:00 with the title `Standup (moved)`
- **THEN** December 17 shows no `Standup`, and December 18 shows `Standup (moved)` at 11:00

#### Scenario: Ended series
- **GIVEN** an event that repeats daily until 2026-12-10
- **THEN** it does not appear on December 11

### Requirement: Event times

A timed event SHALL be shown in the device's time zone, whatever time zone the feed states,
including Outlook's time zone names. An event without a time zone SHALL be shown at the time
written. A recurring event SHALL keep its local time in its own time zone across daylight saving
changes.

#### Scenario: Other time zone
- **GIVEN** the device is in Berlin and an event at 09:00 in `America/New_York` on 2026-12-18
- **THEN** it is shown at 15:00

#### Scenario: Outlook zone name
- **GIVEN** the device is in London and an event at 10:00 in the zone `W. Europe Standard Time` on 2026-12-18
- **THEN** it is shown at 09:00

#### Scenario: Daylight saving change
- **GIVEN** the device is in Berlin and a weekly event at 09:00 in `Europe/Berlin` that started in October 2026
- **THEN** it is shown at 09:00 both before and after October 25

#### Scenario: Floating time
- **GIVEN** an event at 12:00 without a time zone
- **THEN** it is shown at 12:00 on every device

### Requirement: Events from the plugin's own export

An event whose identifier ends with `@quiet-tasks` (written by the plugin's own task export) SHALL
NOT be shown, so that a task never appears a second time as an event.

#### Scenario: Own export as a feed
- **GIVEN** a feed whose file holds an event with the identifier `a1b2c3@quiet-tasks` and an event with another identifier
- **THEN** only the second event is shown

### Requirement: Event appearance

A calendar event SHALL show a calendar icon where a task shows its completion circle, its time
range (`09:30–10:15`; an all-day event shows none) and its title, in the color of its feed. It
SHALL have no checkbox, SHALL NOT be draggable, SHALL NOT be selectable in batch mode and SHALL NOT
accept dropped tasks. Its tooltip SHALL name its calendar.

#### Scenario: Event next to a task
- **GIVEN** the task `Standup notes ⏰ 09:00` in the red list `Work` and the event `Standup` from 09:30 to 10:15 in the blue feed `Team`
- **WHEN** "Schedule" shows that day
- **THEN** the task shows a completion circle in red, and the event shows a calendar icon, `09:30–10:15` and `Standup` in blue

#### Scenario: Batch mode
- **GIVEN** "My day" is in batch mode
- **THEN** events show no checkbox, and "Select all" does not count them

### Requirement: Events in Schedule

"Schedule" SHALL show the day's all-day events at the top of "All day / no time", before the tasks,
and each timed event in the row of its start hour, sorted with the row's tasks by time. Events that
start before 07:00 SHALL be shown in the 07:00 row and events that start after 23:00 in the 23:00
row, with their real times. An event longer than an hour SHALL be shown in its start row only. The
count of "All day / no time" SHALL count tasks only. Clicking an event SHALL NOT open "New task".

#### Scenario: Timed event in its row
- **GIVEN** the event `Review` from 11:00 to 12:30 and the task `Call bank ⏰ 11:15`
- **THEN** the 11:00 row shows `Review` with `11:00–12:30` before `Call bank`, and the 12:00 row shows neither

#### Scenario: All-day event
- **GIVEN** an all-day event `Public holiday` and an untimed task `Pay rent` today
- **THEN** "All day / no time" shows `Public holiday` before `Pay rent`, with the count 1

#### Scenario: Early event
- **GIVEN** an event from 06:00 to 06:45
- **THEN** it is shown in the 07:00 row with `06:00–06:45`

#### Scenario: Event that started the day before
- **GIVEN** an event from 22:00 the day before until 01:00 today
- **THEN** today's 07:00 row shows it with `until 01:00`

### Requirement: Events in day cards

A day card of "My day" and "My week" SHALL show the day's events in one line under the card header:
the number of events, then each event's start time and title in order of time, all-day events
first, cut off with `…` where the card is too narrow. Clicking the line (or Enter / Space on it)
SHALL expand it to one line per event and collapse it again; the expanded state SHALL NOT be saved.
A day without events SHALL show no line. The number in the card header SHALL count tasks only. The
"Shelved tasks" card SHALL show no events.

#### Scenario: Compact line
- **GIVEN** today has the all-day event `Public holiday` and the events `Standup` at 09:30 and `Review` at 11:00
- **THEN** today's card in "My day" shows `3 events · Public holiday · 09:30 Standup · 11:00 Review` under its header

#### Scenario: One event
- **GIVEN** tomorrow has only the event `Dentist` at 14:00
- **THEN** tomorrow's card shows `1 event · 14:00 Dentist`

#### Scenario: Expand
- **WHEN** the user clicks the line of today's card
- **THEN** the three events are listed one per line with their time ranges, and a second click shows the compact line again

#### Scenario: Collapsed card
- **GIVEN** tomorrow's card is collapsed
- **THEN** it shows no event line

#### Scenario: Header number
- **GIVEN** today has 2 open tasks and 3 events
- **THEN** today's card header shows the number 2

### Requirement: Events in My month

The cards of the "My month" day stream SHALL show the day's events in the same line as the day
cards of "My day". The calendar of "My month" SHALL NOT change with events: its shading, dots,
tooltips, month summary and active days count tasks only. While "Completed only" is on, the stream
SHALL show no events.

#### Scenario: Stream card
- **GIVEN** December 9 has one open task and the event `Dentist` at 14:00
- **THEN** the card of December 9 shows `1 event · 14:00 Dentist` above the task

#### Scenario: Calendar unchanged
- **GIVEN** December 12 has two events and no tasks
- **THEN** the calendar cell of December 12 has no shading and no dot, and its tooltip counts no tasks

#### Scenario: Completed only
- **WHEN** the user turns "Completed only" on
- **THEN** the stream shows no event lines, and days that have only events get no card

### Requirement: Event details

Clicking or tapping an event (or Enter on it) SHALL open a small panel with the event's title, its
date and time range, its location if any, the name of its calendar in the feed's color, the
beginning of its description if any, and the button "Create task". Escape, a click outside or a
second click on the event SHALL close it. The panel SHALL NOT offer to change or delete the event.

#### Scenario: Open the details
- **GIVEN** the event `Review` on 2026-12-18 from 11:00 to 12:30 in `Room 4` from the feed `Team`
- **WHEN** the user clicks it in "Schedule"
- **THEN** a panel shows `Review`, `2026-12-18 Fri 11:00–12:30`, `Room 4`, `Team` and "Create task"

#### Scenario: Close with Escape
- **GIVEN** the details of an event are open
- **WHEN** the user presses Escape
- **THEN** the panel closes and the board stays as it was

### Requirement: Task from an event

"Create task" in an event's details SHALL open the "New task" dialog with the title "Prepare for
<event title>", the event's date and, for a timed event, its start time, and the list a new task
would get on that board. For an event shown on a later day of its run, the date SHALL be the shown
day. Saving SHALL create an ordinary task; the event SHALL stay as it is, and nothing SHALL link the
two.

#### Scenario: Timed event
- **GIVEN** the event `Review` on 2026-12-18 from 11:00 to 12:30
- **WHEN** the user clicks "Create task" in its details
- **THEN** "New task" opens with the title `Prepare for Review`, the date 2026-12-18 and the time 11:00

#### Scenario: All-day event
- **GIVEN** the all-day event `Conference` from December 8 to 10, opened on December 9
- **WHEN** the user clicks "Create task"
- **THEN** "New task" opens with the title `Prepare for Conference`, the date 2026-12-09 and no time

#### Scenario: Saved task
- **WHEN** the user saves the dialog of the first scenario unchanged into the list `Work`
- **THEN** the file of `Work` gains `- [ ] Prepare for Review 📅 2026-12-18 ⏰ 11:00`, and the event is still shown

### Requirement: Events button

While at least one feed exists, the header of "My day", "My week", "My month" and "Schedule" SHALL
show an events button (`calendar`) with the other icon buttons: blue with the tooltip "Hide events"
while events are shown, gray with "Show events" otherwise. Clicking it SHALL show or hide all
calendar events on these four boards. The choice SHALL be on at first and SHALL be saved (see
settings "View preferences"). Without feeds, the button SHALL NOT be shown.

#### Scenario: Hide events
- **GIVEN** today has events and "My day" shows their line
- **WHEN** the user clicks "Hide events"
- **THEN** no board shows events, and the button is gray with the tooltip "Show events"

#### Scenario: No feeds
- **GIVEN** no feed was added
- **THEN** the header of "My day" shows no events button

#### Scenario: Other boards
- **WHEN** "All" is shown
- **THEN** the header shows no events button and the board no events

### Requirement: Searching events

While a search text is entered, the planning boards SHALL show only the events whose title or
location contains the text (case-insensitive), and the count in an event line SHALL count those.
The tag filter, the list filter and the quick filters SHALL NOT hide events. "Hide completed" SHALL
NOT hide events. Events SHALL NOT be listed under "Matches in other views".

#### Scenario: Search by title
- **GIVEN** today has the events `Standup` and `Review`
- **WHEN** the user searches for `stand` in "My day"
- **THEN** today's card shows `1 event · 09:30 Standup`

#### Scenario: Search by location
- **GIVEN** the event `Review` in `Room 4`
- **WHEN** the user searches for `room 4`
- **THEN** `Review` is shown

#### Scenario: Tag filter
- **GIVEN** today has two events
- **WHEN** the user picks the tag `#billing` in "My day"
- **THEN** both events are still shown

#### Scenario: Not among other matches
- **WHEN** the user searches for `standup` in "All"
- **THEN** "Matches in other views" lists no event

### Requirement: Events are not tasks

Calendar events SHALL NOT count in the day progress, in the number of a day card or a board column,
in the sidebar's section counts, in the "My month" calendar, or in "Statistics", and SHALL NOT
appear in the daily, weekly or monthly report or on any board other than "My day", "My week", "My
month" and "Schedule". The plugin SHALL NOT write events to any file of the vault and SHALL NOT
postpone them.

#### Scenario: Day progress
- **GIVEN** today has 1 completed task, 1 open task and 3 events
- **THEN** the progress bar of "My day" reads `1/2 (50%)`

#### Scenario: Sidebar counts
- **GIVEN** today has 2 open tasks, one of them with a time, and 3 timed events
- **THEN** "My day" shows the badge 2 and "Schedule" the badge 1

#### Scenario: Daily report
- **GIVEN** tomorrow has the task `Standup notes ⏰ 09:00` and the event `Standup` at 09:30
- **WHEN** the user copies the daily report
- **THEN** "Tomorrow's plan" lists the task and not the event

#### Scenario: Past events
- **GIVEN** today is 2026-12-18 and an event on 2026-12-15
- **THEN** it is not shown on today's card

### Requirement: Events on phones

In the phone layout, events SHALL be shown as on the desktop. Tapping an event SHALL open its
details as a panel that fits the screen's width, with a close button. Long-pressing an event SHALL
NOT start batch mode. Feeds SHALL be refreshed when the app returns to the foreground under the
rule of "Refreshing feeds", and never while it is in the background.

#### Scenario: Tap an event
- **WHEN** the user taps an event in "My day" on a phone
- **THEN** its details open across the screen's width with "Create task" and a close button

#### Scenario: Long-press
- **WHEN** the user long-presses an event on a phone
- **THEN** batch mode does not start
