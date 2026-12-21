## Context

All tasks are in memory in the task store after the lists are read; a task has a date, an optional
start date, an optional time and no duration or stored id. The plugin writes only list and memo
files today. `taskCoversDate` decides on which days a task appears.

Calendar apps differ in what they accept: Google Calendar and Outlook on the web subscribe only to
an address; Apple Calendar and Thunderbird can also read or import a local file. A file in the
vault reaches the first group only through a share link of the user's sync service.

## Goals / Non-Goals

**Goals:** dated tasks visible in a calendar app without entering them twice; a file that does not
churn the vault's sync; the user decides how much history and future the file holds.

**Non-Goals:** two-way sync; hosting the file; repeat rules, alarms and durations; `VTODO`.

## Decisions

### A derived file in the vault, written by the plugin and never read

The export is a `.ics` file at a path the user chooses. The vault is the only place the plugin can
write that the user's sync and other apps can reach.

- Rejected: a file in the plugin folder. Sync tools and calendar apps do not look there.
- Rejected: only copying the calendar text to the clipboard. A subscription needs a file that stays
  up to date.
- This stays within [[decisions#Plain Markdown as the only data store]]: the file is output, like a
  copied report, and deleting it loses nothing.

### An automatic file and a one-shot command

"Keep a calendar file up to date" rewrites the file after task changes. The command writes it once
for users who import by hand. Both use the same settings and the same path.

### Toggles and ranges choose the tasks

"Open tasks" (All / Next 7 / 30 / 365 days) and "Done tasks" (All / Last 7 / 30 / 365 days), each
with its own toggle. The defaults are open tasks "All" and done tasks off: a calendar that shows
what is planned.

- A range of open tasks ends N days after today; overdue open tasks are always inside it, since
  they are still planned work.
- A range of done tasks counts from the completion date (or the task's date if none).
- Failed tasks are never exported: they were neither done nor are they planned.
- Rejected: one fixed choice (open tasks only). The user asked for control over both groups.

### Events, not to-dos

Each task becomes a `VEVENT`. Subscribed calendars in Apple Calendar, Google Calendar and Outlook
show events and ignore `VTODO` entries.

### Timed tasks are 30 minutes in floating local time

A task has a time but no duration and no time zone. The event is 30 minutes long and written without
a time zone, so "09:30" stays 09:30 on every device, as it does in the plugin. No time zone
definitions are needed in the file.

- Rejected: a zero-length event. Several calendar apps hide or mis-draw it.
- Rejected: the device's time zone. Two devices in different zones would write different files.

### Identifiers from content

An event's identifier is the task's block id if it has one, otherwise a hash of the list's name, the
title and the creation date (or the date if none), with a counter for tasks that are otherwise
equal, followed by `@shixu-tasks`. Renaming a task changes its identifier; a subscribed calendar
then drops one event and adds another, which the user does not notice.

- Rejected: writing an id into every task line. It clutters the files
  ([[constraints#Vault files change outside the plugin]]).
- motivated_by [[decisions#Task identity from content]].

### The same tasks give the same bytes

The file holds no time of writing: every event's timestamp comes from the task (creation date, else
its date), events are sorted by date and identifier, and the file is written only when its content
changed. Two devices with the same lists write identical files, so sync sees no conflict and no
change every few seconds.

- Consequence: with a range, the file changes when the day changes even without edits. It is
  rewritten then.

### Only overwrite the plugin's own file

Before writing, the plugin checks that the path is free or holds a file with its own product
identifier. Otherwise it writes nothing and says so. A mistyped path can then never destroy a
calendar file the user keeps in the vault.

### Write with a delay

The file is written 5 seconds after the last task change, so a batch edit or a drag causes one
write. Writing happens on desktop and on phones.

## Risks / Trade-offs

- Many users will find that their calendar app cannot reach a vault file. Mitigation: the help text
  in the settings says which apps can and how a share link works; the feature is off by default.
- A long history with "Done tasks: All" makes a large file that is rewritten on every change.
  Mitigation: the ranges; the default leaves done tasks out.
- Two devices with different unsynced lists write different files. Mitigation: the file is derived;
  the next write after the lists have synced settles it.

## Open Questions

- Should the default length of a timed task (30 minutes) be a setting?
- Should a completed task be exported on its date or on its completion date? The proposal uses its
  date, so an event does not move when the task is ticked off.
