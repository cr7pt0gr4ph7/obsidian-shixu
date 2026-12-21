## Context

Shixu keeps two kinds of data in the vault: lists of tasks (one Markdown file per list in the task
folder) and memos (one file per memo in the memo folder). Every board shows tasks; "Memos" is the
only section with data of its own. `src/lunar.ts` converts a calendar date to a lunar date for
1901–2099 and names festivals and solar terms; it is tested but no longer used by the view, and it
cannot yet convert a lunar date back.

Dates that are not work (birthdays, anniversaries, deadlines to look forward to, "days since") have
no home. As yearly tasks they are postponed, counted and shown as open work.

## Goals / Non-Goals

**Goals:** a place for such dates with a readable file format; yearly entries by the solar and the
lunar calendar; entries visible where the user plans (My day, My week, My month) without ever
counting as tasks.

**Non-Goals:** Chinese or configurable field names; importing from Shiguangxu; undo for countdown
changes; reminders created automatically; lunar and festival labels in the calendar; repeat rules
other than yearly; countdowns to a time of day.

## Decisions

### One countdown file with a line per entry

All entries live in one Markdown file (`Shixu/Countdowns.md`), each as a top-level list item. The
whole collection reads as one note, and adding an entry in the editor is one line.

- Rejected: a file per entry with frontmatter. It works with Obsidian's properties and leaves room
  for notes, but it is the file-per-item shape [[decisions#One file per list]] rejected for tasks,
  and a dozen dates do not need a dozen files.
- Rejected: tasks with a marker in ordinary lists. Every count, statistic, report and the automatic
  postponing would need an exception ([[decisions#Count top-level tasks in statistics]],
  [[decisions#Auto-postpone overdue tasks]]), and the Tasks plugin would show them as open forever.
- motivated_by [[decisions#Plain Markdown as the only data store]] and
  [[decisions#One file per list]].

### A plain list item in the task-line style, not a checkbox

An entry is `- name 📅 date` with `🔁 every year` and `[key::value]` fields, the syntax of
[[decisions#Tasks plugin emoji syntax with inline fields]], but without `[ ]`. Other task tools then
ignore the line, and nothing suggests it could be ticked off. A list item with a checkbox in the
countdown file is not an entry.

Lines the plugin does not read as entries are kept in place, as in list files
([[decisions#Text outside tasks stays in place]]). Reading is lenient (`*` and `+` bullets, `⏳`
instead of `📅`, any order of attributes), writing is canonical
([[decisions#Read leniently, write canonically]]).

- motivated_by [[constraints#Tasks plugin task format]] and [[constraints#Inline field syntax]].

### Everything about an entry is in its line

Type, lunar flag, color, icon and pin are fields of the line, not settings, so the file alone
describes the entries and syncs with the vault. Unlike lists, a countdown has no fallback appearance
in `data.json`.

- motivated_by [[decisions#Plain Markdown as the only data store]].

### English field names only, for now

`type`, `lunar`, `icon`, `color`, `pinned` and the value `yes` are fixed English words, whatever the
interface language and whatever the "yes" word of the task fields is. This knowingly differs from
[[decisions#Configurable field names]]; Chinese and configurable names are a later step. When they
come, the English names must stay readable, as the built-in names of the task fields are.

### Three types; a one-time entry changes direction by itself

"One-time" (no `🔁`), "Anniversary" (`🔁 every year`) and "Birthday" (`🔁 every year` with
`[type::birthday]`). A one-time entry counts down before its date and counts the days since after
it, so "exam" and "quit smoking" need no separate kinds and an entry never becomes invalid when its
day passes. Birthday and anniversary differ only in wording ("turns 60" against "10th anniversary").

- Rejected: separate "countdown" and "days since" kinds, which the user would have to switch by hand
  the day after the event.

### No year is written as year 9999

A birthday or anniversary without a known year is written `📅 9999-03-11`; years `9999` and `0000`
both read as "no year". The date keeps the shape every date in the vault has, and sorts and parses
like one. Such a date may name a day the year 9999 does not have (`02-29`, or `02-30` for a lunar
date); the entry is still read.

- Rejected: `--03-11` or `03-11`: shorter, but no other date in the files looks like that.

### A lunar entry keeps the calendar date of the event; without a year, the lunar date itself

With a year, the line holds the Gregorian date of the original event and the lunar month and day are
derived from it: `📅 1967-03-11 … [lunar::yes]` is the 1st of the 2nd lunar month. The date stays
true for any reader. Without a year this cannot be done, so month and day are then the lunar ones:
`📅 9999-02-01 … [lunar::yes]` is the same lunar date. The user chose this difference over storing
lunar dates in every lunar entry, which would make `1967-02-01` look like a calendar date and mean
another.

### Days a year does not have fall on the last day of the month

February 29 falls on February 28 in other years, as for repeating tasks
(recurrence "Next occurrence date"). The 30th of a lunar month with 29 days falls on the 29th. An
event in a lunar leap month is celebrated in the regular month of the same number, the usual custom;
a leap month cannot be given without a year.

### Ages count lunar years for lunar entries

For a lunar birthday, the age is the lunar year of the occurrence minus the lunar year of birth. A
lunar date late in the year can fall twice or not at all in one Gregorian year, so subtracting
Gregorian years would be off by one for some people.

### Shown on the planning boards as chips, outside the task lists

On "My day", "My week" and "My month", an entry appears as a chip in the header area of its day
card, and as a mark in the month calendar. Chips are not rows: they have no checkbox, cannot be
dragged, and are not part of counts, day progress, the heatmap levels, statistics, reports, search
results or a chosen context. The strip in "My day" looks ahead 7 days and always shows pinned
entries.

- motivated_by [[decisions#Count top-level tasks in statistics]] and
  [[decisions#One view with sections]].

### Reminders are ordinary tasks created on request

"Create reminder task…" opens "New task" prefilled; the task has no link back to the entry. Nothing
is written to a list without the user confirming the dialog.

- Rejected for now: a "remind N days before" field that creates a task every year. A lunar date has
  no repeat rule, so the plugin would have to write tasks by itself when the view opens.

### The countdown file is a setting with a frozen initial value

"Countdowns file" works like the folder settings: its initial value follows the interface language
(or an existing `时序/倒数日.md`), is saved at the first start and is not changed by a later change of
language ([[decisions#Freeze defaults on first launch]]). The file is excluded from the lists and
the memos wherever it lies, as the memo folder is excluded from the task folder.

### No undo in the first version

Changes to countdowns are not added to the undo history, which snapshots list files
([[decisions#Undo by file snapshots]]). Deleting asks for confirmation instead, as for memos.

## Constraints

- [[constraints#Vault files change outside the plugin]] binds the countdown file: it is re-read when
  it changes, and entries carry no stored ids.
- [[constraints#Tasks plugin task format]] and [[constraints#Inline field syntax]] bind the line
  format.
- [[constraints#Touch devices and small screens]] binds the cards, the strip and the dialog.
- [[constraints#Portable file names]] binds the "Countdowns file" setting.
- New: the lunar tables in `src/lunar.ts` cover 1901–2099. Lunar entries outside that range cannot
  be converted; the dialog refuses them and such a line in the file is counted by its calendar date.

## Risks / Trade-offs

- The two meanings of the date in lunar entries (with and without a year) can surprise someone
  editing the file by hand. The card and the dialog always show both the lunar date and the calendar
  date of the next occurrence.
- English-only field names in a Chinese vault look foreign next to `[重要::是]`. Accepted for the
  first version.
- Without undo, an accidental edit can only be reverted in the editor or with Obsidian's file
  recovery.

## Open Questions

- Does a Shiguangxu export contain anniversaries? If so, the import tool can write them into the
  countdown file in a later change.
