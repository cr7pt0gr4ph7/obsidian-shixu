## Context

Quiet Tasks keeps every task as a line of a Markdown list file and has no notion of time spent. The plugin
class registers the view, the commands and the settings tab; it has no status bar item, plays no
sound and keeps no state besides `data.json`. The task store reads the list files into memory and
writes a whole file from memory on every change ([[architecture#Task store]]). Task ids exist in
memory only and change when Obsidian restarts ([[decisions#Task identity from content]]).

The user decided on 2026-12-19: spent time is a total on the task line plus a Markdown log of
sessions; the planned length is named `estimate`; a missed end always asks; focus needs a task; short
and long breaks are part of the first version; a running timer is kept per device.

Constraints the design must respect:

- [[constraints#Vault files change outside the plugin]] binds when and how spent time is written: the
  list in memory can be stale when a session ends.
- [[constraints#Inline field syntax]] binds the two new field names and their values.
- [[constraints#Tasks plugin task format]] has no marker for a duration, so nothing is taken from it.
- [[constraints#Touch devices and small screens]] binds where the timer is shown on phones.
- [[constraints#Obsidian keymap runs first]] and [[constraints#Input method editors]] bind the key
  `F`.

Two rules of the platform are not recorded yet and become `Constraint` sections:

- **No background execution on phones.** Obsidian's mobile app is suspended when the screen is
  locked or another app is in front: timers do not fire, no sound can be played and a plugin cannot
  schedule a system notification. Obsidian mobile also shows no status bar. Source: Obsidian mobile
  app. It `constrains` [[openspec:focus-timer#Return after a missed end]],
  [[openspec:focus-timer#End of a countdown]], [[openspec:focus-timer#Status bar item]] and
  [[openspec:mobile#Focus timer on phones]] {strength: must}.
- **Plugin settings sync as one file.** `data.json` is synced as a whole and the last writer wins,
  so state that changes often on one device can be overwritten by a settings change on another.
  Source: Obsidian Sync and file-based sync tools. It `constrains`
  [[openspec:focus-timer#Timer kept per device]] {strength: must}.

## Goals / Non-Goals

**Goals:**

- Record how long a task took with one action to start and none to finish.
- Time on the task line, readable and editable in any Markdown editor.
- No write to the vault while a timer runs, and no lost edits when it ends.
- A length field that time blocks in "Schedule" and "Fit my day" can use later without a change of
  format.
- A timer that the today panel (status bar), "What now?" and hotkey commands can build on.

**Non-Goals:**

- Sessions without a task, and a timer shown on other devices.
- Hours in the trend chart and a time range picker: left to "Deeper statistics".
- Estimates in quick add (`~2h`) and a mode chosen per session.
- Drawing tasks with their length in "Schedule".
- Repairing the focus log or the totals when they are edited apart.

## Decisions

### Time fields as inline fields

A task's planned length and spent time are the inline fields `[estimate::…]` and `[spent::…]`,
written after `[order::N]` and before the completion date, with configurable names and the built-in
Chinese names `预计` and `耗时`.

The Tasks plugin has no emoji for a duration, and inline fields are what Quiet Tasks uses wherever it has
none. `estimate` was chosen by the user over `duration` and `planned`; the name is fixed once files
contain it.

<option outcome="rejected">

An end time on the `⏰` marker (`⏰ 09:00-10:00`) for the planned length: it only works for tasks
with a time, and would be a second way to write what `estimate` says.

</option>

<consequence kind="bad">

A line that already has `[spent::…]` or `[estimate::…]` with a duration as title text is read as a
time field from now on.

</consequence>

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: primary}
- motivated_by:: [[constraints#Inline field syntax]] {weight: secondary}
- motivated_by:: [[decisions#Configurable field names]] {weight: secondary}

### Durations stored as time

A duration is stored in whole minutes and written as `45m`, `2h` or `1h30m`. Other forms (`90m`,
`1.5h`, `1h 30m`, `1:30`, `90`) are read and rewritten in that form on the next save. `3 pomodoros`
is accepted in the drawer only and converted with the focus length of that moment.

Dataview reads the written form as a duration, so `[spent::1h30m]` can be summed in its queries.
Checked on 2026-12-19 by running Dataview's own inline field parser (source at commit `5ad0994`,
version 0.5.70): `1h30m`, `1h 30m`, `45m`, `2h`, `90m` and `1.5h` become durations (`m` is minutes,
months are `mo`); `1:30` stays text and `90` is a number. Those two are forms Quiet Tasks reads but never
writes. Dataview's documentation names `6hr7min` and `2m` as examples of the same syntax.

<option outcome="rejected">

Storing the number of pomodoros: the focus length is a setting, so changing it would change what
every stored estimate means, without rewriting a file.

</option>

- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary}

### Total on the task line, sessions in a focus log

The task line holds the total (`[spent::1h30m]`); each session is also appended as one line to a
Markdown file, the focus log. The field answers "how long did this task take", the log answers "what
did I focus on that day". Statistics per day, list and tag read the log.

A log line carries the date, start time, length, list, title and tags as text. It needs no task id,
stays true when the task is renamed or deleted, and appended lines merge well in sync.

<option id="total-and-log" outcome="chosen">

Total on the line plus the log file.

</option>

<option id="total-only" outcome="rejected">

The total only: smallest, but a total has no dates, so a day's focused time could only be guessed
from completion dates.

</option>

<option id="sessions-in-note" outcome="rejected">

One line per session in the task's note: the note is the user's text and is shown in the drawer, it
would grow without limit, and statistics would have to read every note.

</option>

<consequence kind="bad">

Two sources: the total and the log can differ after either is edited by hand or a recording is
undone. Neither is repaired from the other.

</consequence>

<consequence kind="risk">

Tags are written into the log as `[tags::a, b]`, without `#`, so that Obsidian's tag pane does not
count every session as a use of the tag.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Task identity from content]] {weight: secondary, note: "log lines need no task id"}

### Spent time written once, after a fresh read

Nothing is written to the vault while a session runs. When it ends, the plugin reads the list file
again, finds the task, adds the minutes to the value found there and saves, as one undo step.

The store writes whole files from memory. A session can end minutes after a phone is unlocked or
Obsidian is started, before sync has delivered other devices' edits and before the 250 ms re-read
has run; reading first keeps the window for overwriting such edits as short as for any click.

<option outcome="rejected">

Writing the running total every minute: the time would survive a crash, but each write is a sync
event and a chance of a conflict, for a value that is only final at the end.

</option>

<consequence kind="bad">

Undoing the recording restores the task line but leaves the log line, see
[[decisions#Undo by file snapshots]].

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Ignore own writes when syncing]] {weight: secondary}

### Running timer kept on the device

The running session is kept in Obsidian's per-vault local storage on the device
(`App.saveLocalStorage`), not in `data.json` and not in the vault.

A timer belongs to the device it was started on. In `data.json` it would travel to other devices
with the settings and could be overwritten there, and in the vault it would be a file written every
time the timer is paused.

This amends [[decisions#Plain Markdown as the only data store]], which names `data.json` as the only
state outside the Markdown files: the running timer becomes a third, transient kind of state. All
recorded time is still Markdown.

<option outcome="rejected">

In `data.json`: the timer would show on other devices where plugin settings are synced, but the file
is last-writer-wins.

</option>

- motivated_by:: Plugin settings sync as one file (new constraint) {weight: primary}

### Timer finds its task by content

The timer holds the task's in-memory id while Obsidian runs and follows the store's own changes.
Across a restart or an outside edit it finds the task by its block id if the line has one, otherwise
by list, title, date and created date. A task it cannot find gets no time; the session goes to the
focus log and a notice says so.

<option outcome="rejected">

Writing a block id onto the task when focus starts: exact, but it changes a line the user did not
edit, which [[decisions#Task identity from content]] rules out.

</option>

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

### Timer owned by the plugin

The timer is a service of the plugin class. The view, the status bar item and the commands show and
control it; closing the view changes nothing.

- motivated_by:: [[decisions#One view with sections]] {weight: primary, note: "the one view can be closed while a session runs"}

### One status bar item for Quiet Tasks

The timer shows in a single status bar item created by the plugin. The planned today panel will use
the same item for its "3/8 today" summary and show the timer in it while a session runs, instead of
adding a second item.

<option outcome="rejected">

One item per feature: two Quiet Tasks items would compete for a narrow status bar.

</option>

### Always ask after a missed end

A countdown whose end was not announced at its time, and a stopwatch found running after a restart
or a long suspension, record nothing until the user answers the "While you were away" dialog.

<option outcome="rejected">

Crediting a missed countdown in full with a notice: one click less and at most one session of error,
but time would be recorded that the user never saw. Rejected by the user.

</option>

- motivated_by:: No background execution on phones (new constraint) {weight: primary}

### Only the header chip ticks

Rows show a static marker for the focused task and their times only change when a file is saved. The
running time is drawn in the header chip, the status bar item and the drawer of the focused task.

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: primary}

### Time of subtasks rolls up

A subtask has its own fields. Its parent's row shows the parent's time plus the subtasks', and
statistics count a subtask's session for its top-level task's list without counting another task.

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {weight: primary}

## Risks / Trade-offs

- A task renamed in the Markdown editor during a session loses that session's time on its line → the
  session is still in the focus log, and the notice names it.
- The total and the log drift apart after hand edits → documented; each has one use.
- The device sleeps during a desktop countdown → treated like a locked phone: the dialog asks.
- The focus log grows by one line per session → a few thousand lines a year at most; read once and
  re-read on change.
- `F` is a new single-letter key in the view → only while no text field has the focus, like `N`.
- The system notification needs the platform's permission → if it is refused the notice and the
  sound remain; no error is shown.

## Migration Plan

No migration. Settings saved before the change get the two field names through
[[openspec:settings#Completing partly saved field names]] and the focus log path on the next start.
No list file is rewritten; the fields appear on a line when time is first recorded or entered.
Removing the feature later leaves `[spent::…]` and `[estimate::…]` as text in titles.
