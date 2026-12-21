## ADDED Requirements

### Requirement: Export settings

The "Calendars" section of the settings tab SHALL have a group "Export tasks" with: "Keep a
calendar file up to date" (off by default); "Calendar file", the path of the file in the vault
(default `Shixu/Tasks.ics`, or `时序/事项.ics` with a Chinese interface; `.ics` is added if missing,
and an empty value means the default); "Open tasks", a toggle (on by default) with the range "All"
(default), "Next 7 days", "Next 30 days" or "Next 365 days"; and "Done tasks", a toggle (off by
default) with the range "All", "Last 7 days", "Last 30 days" (default) or "Last 365 days". A range
SHALL be disabled while its toggle is off. Changes SHALL be saved immediately.

#### Scenario: Defaults
- **GIVEN** a new installation with an English interface
- **THEN** "Keep a calendar file up to date" is off, "Calendar file" is `Shixu/Tasks.ics`, "Open tasks" is on with "All", and "Done tasks" is off with "Last 30 days" disabled

#### Scenario: Path without extension
- **WHEN** the user sets "Calendar file" to `Calendars/My tasks`
- **THEN** the setting is saved as `Calendars/My tasks.ics`

#### Scenario: Turn the export on
- **GIVEN** the open task `- [ ] Pay rent 📅 2026-12-20`
- **WHEN** the user turns "Keep a calendar file up to date" on
- **THEN** `Shixu/Tasks.ics` is created with an event `Pay rent` on 2026-12-20

#### Scenario: Turn the export off
- **GIVEN** the export is on and `Shixu/Tasks.ics` exists
- **WHEN** the user turns "Keep a calendar file up to date" off
- **THEN** the file stays as it is and is no longer updated

### Requirement: Export command

The command "Export tasks as calendar file" SHALL write the calendar file once, to the path and
with the choices of "Export settings", whether or not "Keep a calendar file up to date" is on, and
SHALL show a notice with the path and the number of exported tasks.

#### Scenario: Export by command
- **GIVEN** "Keep a calendar file up to date" is off and 3 open tasks have a date
- **WHEN** the user runs "Export tasks as calendar file"
- **THEN** `Shixu/Tasks.ics` holds 3 events, and a notice says that 3 tasks were exported to `Shixu/Tasks.ics`

#### Scenario: Not kept up to date
- **GIVEN** the user exported by command with the export off
- **WHEN** a task's date changes
- **THEN** the file is not rewritten

### Requirement: Keeping the file up to date

While "Keep a calendar file up to date" is on, the plugin SHALL write the calendar file when it
starts, 5 seconds after the last change of the tasks (by the plugin or outside it), when the day
changes, and when an export setting changes. It SHALL write only when the content differs from the
file. A missing file SHALL be created, with its folders. Writing the file SHALL NOT re-read the
lists and SHALL NOT add an undo step. A changed "Calendar file" path SHALL write the new file and
leave the old one in place.

#### Scenario: Task rescheduled
- **GIVEN** the export is on and `Pay rent` is exported on 2026-12-20
- **WHEN** the user moves the task to 2026-12-22
- **THEN** within a few seconds the file shows `Pay rent` on 2026-12-22

#### Scenario: Several changes, one write
- **WHEN** the user completes five tasks in batch mode
- **THEN** the file is written once

#### Scenario: Nothing to write
- **GIVEN** the export is on and the file is up to date
- **WHEN** the user edits the note of a task without a date
- **THEN** the file is not written

#### Scenario: Edited outside the plugin
- **GIVEN** the export is on
- **WHEN** a list file is changed in the Markdown editor so that a task gets the date 2026-12-24
- **THEN** the calendar file gains the task's event

#### Scenario: File deleted
- **GIVEN** the export is on and the user deleted the calendar file
- **WHEN** a task changes
- **THEN** the file is created again

#### Scenario: Day change with a range
- **GIVEN** today is 2026-12-18, "Open tasks" is "Next 7 days" and an open task is dated 2026-12-26
- **WHEN** the day changes to 2026-12-19
- **THEN** the file is written and now holds the task

### Requirement: Exported tasks

The calendar file SHALL hold one event for every top-level task that has a date or a start date and
that the toggles select. With "Open tasks" on, open tasks SHALL be exported: all of them with "All",
otherwise those whose first day is at most N days after today, overdue ones included. With "Done
tasks" on, completed tasks SHALL be exported: all of them with "All", otherwise those completed
within the last N days (by their completion date, or their date if none). Tasks without a date and
a start date, failed tasks and subtasks SHALL NOT be exported. Shelved tasks SHALL be exported like
other tasks.

#### Scenario: Open tasks in a range
- **GIVEN** today is 2026-12-18, "Open tasks" is "Next 7 days" and open tasks dated 2026-12-10, 2026-12-25 and 2026-12-26
- **THEN** the tasks of December 10 and 25 are exported and that of December 26 is not

#### Scenario: Done tasks off
- **GIVEN** "Done tasks" is off and a task dated 2026-12-17 was completed
- **THEN** it is not exported

#### Scenario: Done tasks in a range
- **GIVEN** today is 2026-12-18, "Done tasks" is on with "Last 7 days", and tasks completed on 2026-12-11 and 2026-12-10
- **THEN** the task completed on December 11 is exported and the other is not

#### Scenario: Both toggles off
- **GIVEN** "Open tasks" and "Done tasks" are off
- **THEN** the file is a valid calendar without events

#### Scenario: Not exported
- **GIVEN** the tasks `- [ ] Idea`, `- [-] Call back 📅 2026-12-18 ❌ 2026-12-18` and a task without a date with the subtask `- [ ] b 📅 2026-12-19`
- **THEN** none of them is exported

### Requirement: Events for tasks

A task without a time SHALL be an all-day event on its date; a task with a start date and a later
date SHALL be one all-day event from the start date to the date, both included; a task with only a
start date SHALL be an all-day event on its start date. A task with a time SHALL be an event of 30
minutes starting at that time on its date (for a multi-day task: on its last day), written as local
time without a time zone. A repeating task SHALL be exported as one event without a repeat rule. A
completed task SHALL stay on its date.

#### Scenario: All-day task
- **GIVEN** the task `- [ ] Pay rent 📅 2026-12-20`
- **THEN** its event is an all-day event on 2026-12-20

#### Scenario: Timed task
- **GIVEN** the task `- [ ] Standup ⏰ 09:30 📅 2026-12-18`
- **THEN** its event runs from 09:30 to 10:00 on 2026-12-18, without a time zone

#### Scenario: Multi-day task
- **GIVEN** the task `- [ ] Trip 🛫 2026-12-08 📅 2026-12-10`
- **THEN** its event is an all-day event that covers December 8, 9 and 10

#### Scenario: Late task
- **GIVEN** the task `- [ ] Backup ⏰ 23:45 📅 2026-12-18`
- **THEN** its event runs from 23:45 on December 18 to 00:15 on December 19

#### Scenario: Repeating task
- **GIVEN** the task `- [ ] Water plants 🔁 every week 📅 2026-12-19`
- **THEN** the file holds one event on 2026-12-19 and none on 2026-12-26

### Requirement: Event text

An event's title SHALL be the task's title as plain text (without Markdown link syntax), with `✓ `
in front for a completed task. Its description SHALL name the list and, after it, hold the task's
note. Its categories SHALL be the list's name and the task's tags without `#`. Open subtasks SHALL
be listed in the description, one per line.

#### Scenario: Title and list
- **GIVEN** the task `- [ ] Call [[Anna]] about #billing 📅 2026-12-18` in the list `Work` with the note `ask about invoice`
- **THEN** its event has the title `Call Anna about #billing`, a description that starts with `Work` and contains `ask about invoice`, and the categories `Work` and `billing`

#### Scenario: Completed task
- **GIVEN** "Done tasks" is on and the completed task `Pay rent`
- **THEN** its event has the title `✓ Pay rent`

#### Scenario: Subtasks
- **GIVEN** the task `Taxes` dated 2026-12-18 with the open subtasks `Collect receipts` and `Send form`
- **THEN** the description of its event lists both subtasks

### Requirement: Event identifiers

Every event SHALL have an identifier that ends with `@shixu-tasks` and stays the same from one
export to the next while the task's list, title and creation date stay the same; a task with a
block id SHALL keep its identifier even when it is renamed or moved. Two tasks SHALL never share an
identifier in one file.

#### Scenario: Stable over a date change
- **GIVEN** `Pay rent` was exported
- **WHEN** its date is changed and the file is written again
- **THEN** its event has the same identifier and the new date

#### Scenario: Renamed task with a block id
- **GIVEN** the exported task `- [ ] Pay rent 📅 2026-12-20 ^rent`
- **WHEN** it is renamed to `Pay the rent`
- **THEN** its event keeps its identifier

#### Scenario: Equal tasks
- **GIVEN** two tasks `- [ ] Call 📅 2026-12-18` in the list `Work`
- **THEN** the file holds two events with different identifiers

### Requirement: Same tasks give the same file

The content of the calendar file SHALL depend only on the tasks, the export settings and, with a
range, today's date: it SHALL NOT contain the time of writing or anything specific to the device,
and events SHALL be in a fixed order. The calendar's name in the file SHALL be "Shixu tasks".

#### Scenario: Written twice
- **WHEN** the file is exported twice by command without a change in between
- **THEN** both exports are identical byte for byte

#### Scenario: Two devices
- **GIVEN** two devices in different time zones with the same lists and settings
- **THEN** both write the same file

### Requirement: Calendar file format

The file SHALL be a calendar that common calendar apps accept (RFC 5545): lines end with CRLF,
lines longer than 75 bytes are folded without splitting a character, and commas, semicolons,
backslashes and line breaks in texts are escaped.

#### Scenario: Special characters
- **GIVEN** the task `- [ ] Buy milk, eggs; bread 📅 2026-12-18`
- **THEN** a calendar app that reads the file shows the title `Buy milk, eggs; bread`

#### Scenario: Long Chinese title
- **GIVEN** a task whose title is 60 Chinese characters long
- **THEN** the title's line is folded between characters, and a calendar app shows the full title

### Requirement: Other files are not overwritten

The plugin SHALL write the calendar file only when its path is free or holds a calendar file that
the plugin wrote. Otherwise it SHALL write nothing and SHALL say so: with a notice for the command
and for turning the export on, and with an error under "Calendar file" in the settings. A path
inside the task folder or the memo folder SHALL be allowed; the file SHALL never be read as a list
or a memo.

#### Scenario: Path taken by another calendar
- **GIVEN** `Calendars/Family.ics` is a calendar file from another app
- **WHEN** the user sets "Calendar file" to `Calendars/Family.ics` and runs "Export tasks as calendar file"
- **THEN** the file is unchanged, and a notice says that the file was not written by Shixu

#### Scenario: Own file
- **GIVEN** `Shixu/Tasks.ics` was written by the plugin
- **WHEN** the tasks change while the export is on
- **THEN** the file is overwritten

#### Scenario: Inside the task folder
- **GIVEN** "Calendar file" is `Shixu/Tasks/Tasks.ics`
- **THEN** the file is written there, and no list named `Tasks` appears

### Requirement: Export help

The "Export tasks" group SHALL explain, in a short text, that the file is for calendar apps to
read, that changes made to it are overwritten, that apps which read local files can subscribe to it
directly, and that Google Calendar and Outlook need an address, for example a share link from the
service that syncs the vault.

#### Scenario: Help text
- **WHEN** the user opens the "Calendars" section
- **THEN** "Export tasks" explains how a calendar app can reach the file and that the export is one-way
