# focus-timer Specification

## Purpose

Defines focus sessions on a task: starting, pausing, stopping and switching them, the countdown and stopwatch modes, breaks, the end of a countdown, the status bar item, what survives closing the view or Obsidian, the return after a missed end, recording spent time and the focus log.

## Requirements

### Requirement: Starting focus

The plugin SHALL start a focus session on an open task or subtask from: "Start focus" in the task
menu, the "Start focus" button of the detail drawer, the key `F` for the selected task, and the
command "Start focus on selected task", which like the other `task-` commands is available only while
the Quiet Tasks view is the active tab and an open task is selected (see commands "Command availability"). A
focus session always belongs to one task; the plugin SHALL NOT offer a session without a task. The
session SHALL use the mode set in the settings.

#### Scenario: Start from the task menu
- **GIVEN** the default mode is "Countdown" with a focus length of 25 minutes
- **WHEN** the user chooses "Start focus" in the menu of the open task `Write report`
- **THEN** a countdown of 25:00 runs for `Write report`

#### Scenario: Start on a subtask
- **GIVEN** the task `Write report` has the open subtask `Outline`
- **WHEN** the user chooses "Start focus" in the menu of `Outline`
- **THEN** the session belongs to `Outline`

#### Scenario: Not offered for closed tasks
- **WHEN** the user opens the menu of a completed or failed task
- **THEN** the menu has no "Start focus"

#### Scenario: Command without a selected task
- **GIVEN** no task is selected, or the view is closed
- **WHEN** the user opens the command palette or presses the hotkey bound to "Start focus on selected task"
- **THEN** the palette does not offer the command and no session starts

### Requirement: Timer modes

The plugin SHALL offer two modes: "Countdown", which runs down from the focus length and ends by
itself, and "Stopwatch", which counts up until the user stops it. The default mode and the focus
length SHALL be settings.

#### Scenario: Stopwatch counts up
- **GIVEN** the default mode is "Stopwatch"
- **WHEN** the user starts focus on a task and 10 minutes pass
- **THEN** the timer shows 10:00 and keeps running

#### Scenario: Countdown ends by itself
- **GIVEN** the default mode is "Countdown" with a focus length of 25 minutes
- **WHEN** the user starts focus on a task and 25 minutes pass
- **THEN** the session ends and 25m is recorded for the task

### Requirement: One timer at a time

Only one session SHALL run at a time on a device. Starting focus on another task while a session
runs SHALL end the running session as stopped early, record its time and start the new one, without
asking. Starting focus during a break SHALL end the break.

#### Scenario: Switch to another task
- **GIVEN** a session on `Write report` has run for 12 minutes
- **WHEN** the user starts focus on `Call bank`
- **THEN** 12m is recorded for `Write report` and a new session runs for `Call bank`

#### Scenario: Start during a break
- **GIVEN** a break is running
- **WHEN** the user starts focus on a task
- **THEN** the break ends and the session starts

### Requirement: Pausing and stopping

The user SHALL be able to pause, resume and stop the running session from the status bar item, the
header chip, the detail drawer of the focused task, the key `F` (pause and resume, while the focused
task is selected) and the commands "Pause or resume focus" and "Stop focus", which are available
everywhere in Obsidian while a session or break exists. Paused time SHALL NOT
count. Stopping SHALL record the time focused so far; a session of less than one minute SHALL be
recorded nowhere. Recorded time SHALL be rounded down to whole minutes.

#### Scenario: Paused time does not count
- **GIVEN** a countdown of 25 minutes has run for 10 minutes
- **WHEN** the user pauses it for 20 minutes and resumes
- **THEN** the countdown continues at 15:00

#### Scenario: Stop early
- **GIVEN** a countdown of 25 minutes has run for 12 minutes and 40 seconds
- **WHEN** the user stops it
- **THEN** 12m is recorded for the task and no break starts

#### Scenario: Very short session
- **GIVEN** a session has run for 40 seconds
- **WHEN** the user stops it
- **THEN** nothing is recorded

#### Scenario: Commands while idle
- **GIVEN** no session is running
- **WHEN** the user opens the command palette, or presses a hotkey bound to "Stop focus" or "Pause or resume focus"
- **THEN** the palette offers neither command and nothing happens

### Requirement: End of a countdown

When a countdown reaches zero while Obsidian is running, the plugin SHALL record the focus length for
the task, show the notice `Focus finished: <time> on "<title>"`, play a short sound if "Sound" is on,
and on desktop show a system notification if "System notification" is on and Obsidian's window does
not have the focus. It SHALL NOT complete the task.

#### Scenario: Notice at the end
- **GIVEN** a countdown of 25 minutes runs for `Write report`
- **WHEN** it reaches zero
- **THEN** the notice `Focus finished: 25m on "Write report"` is shown and `Write report` is still open

#### Scenario: Sound turned off
- **GIVEN** "Sound" is off
- **WHEN** a countdown reaches zero
- **THEN** no sound is played and the notice is shown

#### Scenario: System notification in the background
- **GIVEN** Obsidian runs on a desktop, "System notification" is on and another application has the focus
- **WHEN** a countdown reaches zero
- **THEN** a system notification names the task and the time

### Requirement: Breaks

After a countdown that ended at its time the plugin SHALL run a break: a long break after every Nth
completed countdown of the day on this device ("Long break after N countdowns", 4 by default), a short break
otherwise. With "Start breaks automatically" off the break SHALL start only when the user chooses
"Start break". A break SHALL be shown like a session, labelled "Break", and SHALL offer "Skip break".
When it ends the plugin SHALL show the notice "Break over", play the sound if it is on, and start no
session. Sessions stopped early, stopwatch sessions and sessions resolved in the "While you were
away" dialog SHALL NOT be followed by a break; of these only a countdown kept in full SHALL count
towards the long break. The command "Start focus on last task" SHALL start a session on the task of
the previous session if that task is still open.

#### Scenario: Short break
- **GIVEN** the short break is 5 minutes and no countdown was completed today
- **WHEN** a countdown ends at its time
- **THEN** a break of 05:00 runs

#### Scenario: Long break after four sessions
- **GIVEN** "Long break after N countdowns" is 4, the long break is 15 minutes and three countdowns were completed today
- **WHEN** the fourth countdown ends at its time
- **THEN** a break of 15:00 runs

#### Scenario: Count starts again each day
- **GIVEN** three countdowns were completed on 2026-12-18
- **WHEN** the first countdown of 2026-12-19 ends at its time
- **THEN** a short break runs

#### Scenario: Break over
- **WHEN** a break reaches zero
- **THEN** the notice "Break over" is shown and no session is running

#### Scenario: Skip the break
- **GIVEN** a break is running
- **WHEN** the user chooses "Skip break"
- **THEN** the break ends without a notice

#### Scenario: Breaks not started automatically
- **GIVEN** "Start breaks automatically" is off
- **WHEN** a countdown ends at its time
- **THEN** no break runs and the header chip offers "Start break"

#### Scenario: Continue with the last task
- **GIVEN** the previous session was on the open task `Write report` and no session is running
- **WHEN** the user runs "Start focus on last task"
- **THEN** a session runs for `Write report`

### Requirement: Status bar item

On desktop, while a session or break exists and "Show timer in status bar" is on, the plugin's status
bar item (see status-bar) SHALL show the timer in place of today's progress: the remaining time (elapsed time for a stopwatch) and the task's
title, shortened to 30 characters: `18:42 · Write report`; a paused session SHALL be marked as
paused and a break SHALL read `Break 04:12`. Clicking the item SHALL open the Quiet Tasks view with the
focused task in the detail drawer. Its context menu SHALL offer "Pause" or "Resume", "Stop" and,
during a break, "Skip break". With no session or break the timer SHALL show nothing in the status bar,
and the item SHALL show today's progress again as status-bar describes.

#### Scenario: Running countdown
- **GIVEN** a countdown for `Write report` has 18 minutes and 42 seconds left
- **THEN** the status bar shows `18:42 · Write report`

#### Scenario: Click the item
- **GIVEN** the Quiet Tasks view is closed and a session runs for `Write report`
- **WHEN** the user clicks the status bar item
- **THEN** the view opens and `Write report` is shown in the detail drawer

#### Scenario: Idle
- **GIVEN** no session or break exists
- **THEN** the status bar shows no timer

#### Scenario: Turned off
- **GIVEN** "Show timer in status bar" is off
- **WHEN** a session runs
- **THEN** the status bar shows no timer and the header chip does

#### Scenario: Today's progress comes back
- **GIVEN** "Show today's progress" is on and a session runs for `Write report`
- **WHEN** the user stops the session
- **THEN** the status bar item shows today's progress again

#### Scenario: Times over an hour
- **GIVEN** a stopwatch has run for 1 hour, 5 minutes and 9 seconds
- **THEN** the status bar shows `1:05:09` before the title

### Requirement: Timer outside the view

The timer SHALL belong to the plugin, not to the Quiet Tasks view: it SHALL keep running, end and record
time while the view is closed, and the commands SHALL work then.

#### Scenario: View closed during a countdown
- **GIVEN** a countdown of 25 minutes runs for `Write report`
- **WHEN** the user closes the Quiet Tasks view and the countdown reaches zero
- **THEN** 25m is recorded for `Write report` and the notice is shown

### Requirement: Timer kept per device

The running session (its task, mode, start, pauses and the day's count of completed countdowns)
SHALL be kept on the device, outside the vault and outside the plugin's settings file, and SHALL
survive closing the view and restarting Obsidian. Other devices SHALL see nothing of a session until
its time is recorded. While a session runs the plugin SHALL NOT write to any vault file because of
the timer.

#### Scenario: Restart during a pause
- **GIVEN** a countdown is paused at 15:00
- **WHEN** the user restarts Obsidian
- **THEN** the countdown is still paused at 15:00 for the same task

#### Scenario: No writes while running
- **GIVEN** a session runs for a task in `Work.md`
- **WHEN** 20 minutes pass without user input
- **THEN** `Work.md` and the settings file are unchanged

#### Scenario: Another device
- **GIVEN** a session runs on the desktop and the vault is synced to a phone
- **WHEN** the user opens Quiet Tasks on the phone
- **THEN** no session is shown there

### Requirement: Return after a missed end

When a countdown's end passed while Obsidian was closed or suspended (the device slept or the app was
in the background), the plugin SHALL record nothing by itself. On return it SHALL show the dialog
"While you were away" naming the task, with "Keep <focus length>", a time input with "Set time", and
"Discard". The same dialog SHALL be shown for a running stopwatch when Obsidian starts, or returns
after being suspended for more than five minutes, with its running time and an additional "Keep
running". Closing the dialog without a choice SHALL leave the session waiting and the dialog SHALL be
offered again from the header chip and the status bar item. A paused session SHALL NOT ask.

#### Scenario: Countdown ended while Obsidian was closed
- **GIVEN** a countdown of 25 minutes was started for `Write report` at 09:00 and Obsidian was closed at 09:10
- **WHEN** the user opens Obsidian at 11:00
- **THEN** the dialog "While you were away" offers "Keep 25m", "Set time" and "Discard", and nothing is recorded yet

#### Scenario: Keep the full session
- **GIVEN** the dialog is shown for a countdown of 25 minutes on `Write report`
- **WHEN** the user chooses "Keep 25m"
- **THEN** 25m is recorded for `Write report`, dated at the session's start, and no break starts

#### Scenario: Set the time
- **GIVEN** the dialog is shown for a countdown of 25 minutes
- **WHEN** the user enters `10m` and chooses "Set time"
- **THEN** 10m is recorded

#### Scenario: Discard
- **WHEN** the user chooses "Discard" in the dialog
- **THEN** nothing is recorded and no session is running

#### Scenario: Phone was locked
- **GIVEN** a countdown of 25 minutes runs on a phone and the screen is locked after 5 minutes
- **WHEN** the user unlocks the phone 40 minutes later
- **THEN** the dialog "While you were away" is shown and no sound was played meanwhile

#### Scenario: Stopwatch after a restart
- **GIVEN** a stopwatch was started at 09:00 and Obsidian was closed
- **WHEN** the user opens Obsidian at 12:12
- **THEN** the dialog shows 3h12m and offers "Keep running", "Keep 3h12m", "Set time" and "Discard"

#### Scenario: Countdown still running on return
- **GIVEN** a countdown of 25 minutes was started at 09:00 and Obsidian was closed at 09:05
- **WHEN** the user opens Obsidian at 09:15
- **THEN** the countdown shows 10:00 left and no dialog is shown

#### Scenario: Dialog closed without a choice
- **WHEN** the user closes the dialog with Escape
- **THEN** nothing is recorded and the header chip offers "While you were away…"

### Requirement: Recording spent time

Recording a session SHALL add its minutes to the task's spent time (see task-file-format "Time
fields") and append one line to the focus log (see "Focus log"). Before changing the list file the
plugin SHALL read it again from the vault and add to the value found there. Recording SHALL be one
undo step that restores the list file; undoing SHALL leave the focus log as it is.

#### Scenario: First session of a task
- **GIVEN** `Work.md` contains `- [ ] Write report 📅 2026-12-19`
- **WHEN** a session of 25 minutes on `Write report` is recorded
- **THEN** the line is `- [ ] Write report 📅 2026-12-19 [spent::25m]`

#### Scenario: Added to earlier time
- **GIVEN** `Work.md` contains `- [ ] Write report [spent::1h10m]`
- **WHEN** a session of 25 minutes is recorded
- **THEN** the line is `- [ ] Write report [spent::1h35m]`

#### Scenario: File changed while the timer ran
- **GIVEN** a session runs for `Write report`, whose line had no spent time when it started
- **WHEN** another device changes the line to `- [ ] Write report [spent::1h]` and adds the task `New`, and then 25 minutes are recorded
- **THEN** the file contains `- [ ] Write report [spent::1h25m]` and the task `New`

#### Scenario: Undo
- **GIVEN** 25 minutes were just recorded for `Write report`
- **WHEN** the user undoes
- **THEN** the task's line is as before and the focus log still has the session's line

### Requirement: Finding the focused task

The timer SHALL follow its task through changes made in the plugin (renaming, rescheduling,
auto-postponing, moving to another list). After Obsidian restarts, or after the list file changed
outside the plugin, it SHALL find the task by its block id if it has one, otherwise by its list,
title, date and created date. If the task cannot be found when time is recorded, the plugin SHALL
append the session to the focus log only and say so in a notice.

#### Scenario: Renamed in the drawer
- **GIVEN** a session runs for `Write report`
- **WHEN** the user renames the task to `Write annual report` in the drawer
- **THEN** the status bar shows the new title and the time is later recorded for that task

#### Scenario: Moved to another list
- **GIVEN** a session runs for a task in `Inbox`
- **WHEN** the user moves the task to `Work` and stops the session
- **THEN** the time is recorded on the task's line in `Work.md`

#### Scenario: Task renamed outside the plugin
- **GIVEN** a session runs for `Write report`, which has no block id
- **WHEN** the user renames the line in the Markdown editor to `Draft the report` and the countdown ends
- **THEN** no list file is changed, the session is in the focus log and the notice `Couldn't find "Write report": 25m was added to the focus log only` is shown

#### Scenario: Found by block id
- **GIVEN** a session runs for `- [ ] Write report ^rep1`
- **WHEN** the user renames the line in the Markdown editor to `- [ ] Draft the report ^rep1` and the countdown ends
- **THEN** the time is recorded on that line

### Requirement: Closing or deleting the focused task

Completing or failing the focused task SHALL stop the session and record its time together with the
status change, as one undo step. Deleting the focused task SHALL stop the session and append its time
to the focus log only.

#### Scenario: Complete the focused task
- **GIVEN** today is 2026-12-19 and a session on `- [ ] Write report` has run for 18 minutes
- **WHEN** the user completes the task
- **THEN** the line is `- [x] Write report [spent::18m] ✅ 2026-12-19` and no session is running

#### Scenario: Delete the focused task
- **GIVEN** a session on `Write report` has run for 18 minutes
- **WHEN** the user deletes the task
- **THEN** no session is running and the focus log has a line of 18m for `Write report`

### Requirement: Focus log

The plugin SHALL keep a Markdown file, the focus log, with one list line per recorded session:
`- <date> <start time> <length> [[<list>]] <title>`, followed by `[tags::<tag>, <tag>]` if the task
or its top-level task has tags (written without `#`). A subtask's title SHALL be written as
`<top-level title> › <subtask title>`. The file SHALL be created with the heading `# Focus log` when
the first session is recorded. The plugin SHALL only ever append lines to it; lines it cannot read
SHALL be ignored and kept. A session SHALL belong to the day it started on.

#### Scenario: Line of a session
- **GIVEN** the task `Write report #client` is in the list `Work`
- **WHEN** a session of 25 minutes that started on 2026-12-19 at 09:30 is recorded
- **THEN** the focus log ends with `- 2026-12-19 09:30 25m [[Work]] Write report [tags::client]`

#### Scenario: Task without tags
- **GIVEN** the task `Pay rent` in the list `Home` has no tags
- **WHEN** a session of 10 minutes that started on 2026-12-19 at 14:05 is recorded
- **THEN** the focus log ends with `- 2026-12-19 14:05 10m [[Home]] Pay rent`

#### Scenario: Subtask
- **GIVEN** `Outline` is a subtask of `Write report #client` in `Work`
- **WHEN** a session of 25 minutes on `Outline` that started on 2026-12-19 at 10:00 is recorded
- **THEN** the focus log ends with `- 2026-12-19 10:00 25m [[Work]] Write report › Outline [tags::client]`

#### Scenario: Log file created
- **GIVEN** the focus log file does not exist
- **WHEN** the first session is recorded
- **THEN** the file is created and starts with `# Focus log`

#### Scenario: Text added by the user
- **GIVEN** the user wrote a paragraph and the line `- 2026-12-18 16:00 45m [[Work]] Offline work` into the focus log
- **WHEN** a session is recorded
- **THEN** the paragraph and the line are unchanged, the new line is appended, and 45m counts for 2026-12-18

#### Scenario: Session across midnight
- **WHEN** a session of 50 minutes that started on 2026-12-19 at 23:40 is recorded
- **THEN** its 50m count for 2026-12-19
