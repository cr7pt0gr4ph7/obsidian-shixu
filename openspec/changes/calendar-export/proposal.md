## Why

Tasks with a date are plans for a day, but they are visible only inside Obsidian. A user who looks
at a calendar app to see the week does not see them there, and has to enter deadlines twice or
switch between the two apps.

## What Changes

- The plugin can write the dated tasks to a calendar file (`.ics`) in the vault, which a calendar
  app can subscribe to or import. The export is one-way: the plugin never reads the file back, and
  changes made to it are overwritten.
- New settings under "Calendars" → "Export tasks":
  - "Keep a calendar file up to date" (off by default).
  - "Calendar file": the path in the vault (default `Shixu/Tasks.ics`).
  - "Open tasks": a toggle (on) with the range "All", "Next 7 days", "Next 30 days" or "Next 365
    days". Overdue open tasks are always included while the toggle is on.
  - "Done tasks": a toggle (off) with the range "All", "Last 7 days", "Last 30 days" or "Last 365
    days".
- While "Keep a calendar file up to date" is on, the file is written a few seconds after tasks
  change, at start and when the day changes, and only when its content differs.
- The command "Export tasks as calendar file" writes the file once, with the same settings, whether
  or not the toggle is on.
- What the file contains: one event per top-level task with a date.
  - A task without a time is an all-day event; a task with a start date and a date is an all-day
    event over those days.
  - A task with a time is a 30-minute event at that time, written as local time without a time
    zone, so it reads 09:30 wherever the calendar is opened.
  - The event's title is the task's title, with `✓ ` in front for a completed task. Its description
    holds the list's name and the task's note; its categories hold the list and the tags.
  - A repeating task is exported as its current occurrence only.
  - Tasks without a date, failed tasks and subtasks are not exported.
- The plugin only overwrites a file it wrote itself. If another file is at the chosen path, it shows
  an error and writes nothing.
- The settings explain how a calendar app can reach the file: desktop apps that read local files
  (e.g. Thunderbird), or a share link from the service that syncs the vault. Google Calendar and
  Outlook on the web subscribe only to addresses, not to files.

Not part of this change:

- Reading the file back or changing tasks from a calendar app.
- Publishing the file under an address; the plugin runs no server and uploads nothing.
- Repeat rules in the export, reminders (alarms), durations other than 30 minutes, and to-do entries
  (`VTODO`) instead of events.
- Showing calendar feeds in the plugin: see the change `calendar-events`.

## Capabilities

### New Capabilities

- `calendar-export`: the export settings, when the file is written, which tasks it contains, how a
  task becomes an event, stable identifiers and content, and the protection of other files.

### Modified Capabilities

None.

## Dependencies

- Independent of `calendar-events`; either can be implemented first. Both add to the "Calendars"
  section of the settings, and the second one to land adds its part to the existing section.
  `calendar-events` already leaves out events whose identifier ends in `@shixu-tasks`, so a user
  who adds the exported file as a feed does not see every task twice.

## Impact

- Requirements added: [[openspec:calendar-export#Export settings]],
  [[openspec:calendar-export#Export command]], [[openspec:calendar-export#Keeping the file up to date]],
  [[openspec:calendar-export#Exported tasks]], [[openspec:calendar-export#Events for tasks]],
  [[openspec:calendar-export#Event text]], [[openspec:calendar-export#Event identifiers]],
  [[openspec:calendar-export#Same tasks give the same file]],
  [[openspec:calendar-export#Calendar file format]],
  [[openspec:calendar-export#Other files are not overwritten]],
  [[openspec:calendar-export#Export help]].
- Requirements that stay as they are and that the export must not disturb:
  [[openspec:task-lists#List discovery]] (an `.ics` file is never a list),
  [[openspec:task-lists#Sync with external changes]] (writing the file triggers no re-read of the
  lists), [[openspec:planning-boards#Tasks on a day]] (the export uses the same days),
  [[openspec:settings#Initial values of unsaved settings]].
- lat.md sections touched: [[settings]] (the export settings), [[architecture#Plugin entry]] (the
  command, the write after task changes), [[data-model]] (a "Calendar file" concept), and new
  decisions in `decisions.md`.
- Decisions that bind the area:
  - [[decisions#Plain Markdown as the only data store]]: the calendar file is output derived from
    the lists, never a store; the plugin does not read it. It is the first file other than Markdown
    that the plugin writes into the vault.
  - [[decisions#Task identity from content]]: tasks have no stored id, so an event's identifier is
    derived from the task's content and changes when the task is renamed or moved to another list.
  - [[decisions#Settings never rewrite list files]]: changing the export settings rewrites only the
    calendar file.
  - [[decisions#Ignore own writes when syncing]]: the plugin's write of the calendar file is not a
    change of the lists.
  - [[decisions#Next occurrence as a new copy]]: a repeating task exists once, so it is exported
    once.
  - [[decisions#Count top-level tasks in statistics]]: only top-level tasks are exported.
- Constraints: [[constraints#Vault files change outside the plugin]] (the file can be deleted or
  replaced), [[constraints#Portable file names]] (the path setting). New: the calendar file format
  (RFC 5545) defines line length, escaping and line endings; calendar apps subscribe to addresses
  and seldom to local files.
- Code: a new `src/calendar/export.ts` (tasks to calendar text) and a writer with a delay; the
  settings in `src/settings.ts` and `src/settings-view.ts`; the command in `src/main.ts`; English
  and Chinese texts. No new dependency: writing the format needs no parser.
- New settings: `calendarExport` (on/off, path, open and done toggles and ranges). One new file in
  the vault while the export is on or after the command. Task files do not change.
