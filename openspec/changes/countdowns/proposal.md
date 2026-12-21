## Why

Some dates are not tasks: a birthday, a wedding anniversary, an exam, a product launch, the day a
visa runs out, "days since I quit smoking". Chinese time-management apps, Shiguangxu among them, have
a place of their own for these (倒数日 / 纪念日), and users coming from there miss it. Today the
only way is a yearly repeating task. It shows up as work to do, is postponed automatically when it is
"overdue", counts in the statistics, and cannot repeat on a lunar date, though many birthdays and
festivals follow the lunar calendar.

## What Changes

- A new section "Countdowns" (倒数日) in the sidebar under Planning, after "My month", without a
  count badge. It shows a card per entry, nearest date first: "Launch · in 39 days", "Mom's birthday
  · in 77 days · turns 60", "Together · 1,236 days".
- An entry has a name, a date, a type ("One-time", "Birthday" or "Anniversary"), a color, an icon and
  a pin. A one-time entry counts down while its date is ahead and counts the days since once it has
  passed. Birthdays and anniversaries come back every year, by the solar or by the lunar calendar.
- The year of a birthday or anniversary is optional. Without one, no age or ordinal is shown.
- Entries are created and edited in a dialog ("New countdown" / "Edit countdown"). The user always
  enters a normal calendar date; with "Lunar calendar" on, the dialog shows the lunar date and the
  next occurrence. Without a year, the lunar month and day are picked directly.
- Entries are stored in one Markdown file, a plain list item per entry, in the style of a task line
  but without a checkbox:
  `- Mom's birthday 📅 1967-03-11 🔁 every year [type::birthday] [lunar::yes] [icon::cake] [color::rose]`.
  A new setting "Countdowns file" names it (default `Shixu/Countdowns.md`, or `时序/倒数日.md` in
  Chinese). The file is never read as a list or as a memo.
- "My day" starts with a strip of chips for the pinned entries and those within the next 7 days. A
  setting turns the strip off.
- The day cards of "My day", "My week" and "My month" show a chip for each entry that falls on that
  day, and the "My month" calendar marks such days.
- Countdowns are not tasks: no checkbox, no dragging, no automatic postponing, and they are left out
  of every count, progress bar, statistic and report, of the other boards, and of a chosen context.
- "Create reminder task…" in an entry's menu opens "New task" with the entry's name and a date 7
  days before its next occurrence.

Not part of this change:

- Field names in Chinese or configurable field names. The fields `type`, `lunar`, `icon`, `color`
  and `pinned` are written and read in English only, whatever the interface language.
- Importing such entries from a Shiguangxu export. The import tool reads only tasks, categories and
  memos, and no sample export with anniversaries is at hand.
- Undoing changes to countdowns, reminders created automatically, and lunar or festival labels in
  the calendar.

## Capabilities

### New Capabilities

- `countdowns`: the countdown file and its line format, the kinds of entries and how their days are
  counted (leap days, lunar dates and leap months included), the "Countdowns" section, its cards,
  dialog and menu, the strip in "My day", the chips and marks on the planning boards, the reminder
  task and the two settings.

### Modified Capabilities

- `main-view`: "Sections" lists "Countdowns" under Planning; "Header search and toggles" says what
  the header shows there.
- `sidebar`: "Section entries and counts" lists the new entry; "Section counts" gives it no badge.
- `task-lists`: "List discovery" leaves the countdown file out of the lists.
- `memos`: "Memo files and categories" leaves the countdown file out of the memos.

## Impact

- Requirements added: [[openspec:countdowns#Countdown file]],
  [[openspec:countdowns#Countdown lines]], [[openspec:countdowns#Dates without a year]],
  [[openspec:countdowns#Writing countdown lines]], [[openspec:countdowns#Entry types]],
  [[openspec:countdowns#Yearly occurrences]], [[openspec:countdowns#Lunar occurrences]],
  [[openspec:countdowns#Counting days]], [[openspec:countdowns#Ages and ordinals]],
  [[openspec:countdowns#Countdowns section]], [[openspec:countdowns#Countdown cards]],
  [[openspec:countdowns#Countdown dialog]], [[openspec:countdowns#Lunar dates in the dialog]],
  [[openspec:countdowns#Countdown color and icon]], [[openspec:countdowns#Countdown menu]],
  [[openspec:countdowns#Reminder task]], [[openspec:countdowns#Countdown strip in My day]],
  [[openspec:countdowns#Countdowns on day cards]],
  [[openspec:countdowns#Countdown marks in My month]],
  [[openspec:countdowns#Countdowns are not tasks]], [[openspec:countdowns#Countdown settings]],
  [[openspec:countdowns#Initial countdown file]],
  [[openspec:countdowns#Countdown file changed outside the plugin]],
  [[openspec:countdowns#Countdowns on phones]].
- Requirements modified: [[openspec:main-view#Sections]],
  [[openspec:main-view#Header search and toggles]],
  [[openspec:sidebar#Section entries and counts]], [[openspec:sidebar#Section counts]],
  [[openspec:task-lists#List discovery]], [[openspec:memos#Memo files and categories]].
- Requirements that stay as they are and that countdowns must not disturb:
  [[openspec:planning-boards#My day]], [[openspec:planning-boards#Day progress]],
  [[openspec:planning-boards#My month heatmap]], [[openspec:planning-boards#My month day stream]],
  [[openspec:task-operations#Automatic postponing of overdue tasks]],
  [[openspec:task-operations#Undo]], [[openspec:contexts#Chosen context narrows every board]],
  [[openspec:contexts#Counts in a chosen context]], [[openspec:recurrence#Next occurrence date]]
  (the leap day rule is the same), [[openspec:settings#Initial values of unsaved settings]].
- lat.md sections touched: [[data-model]] (a new "Countdown" concept beside [[data-model#Memo]]),
  [[view#Section]] and [[view#Section#Planning boards]], [[view#Sidebar]], [[view#Phone layout]],
  [[settings]], [[architecture#Plugin entry]] (vault events for the countdown file), and new
  decisions in `decisions.md`.
- Decisions that bind the area: [[decisions#Plain Markdown as the only data store]] (entries, their
  pin, color and icon live in the file, not in the settings), [[decisions#One file per list]] (one
  file with a line per entry follows it), [[decisions#Tasks plugin emoji syntax with inline fields]]
  (`📅`, `🔁` and `[key::value]`), [[decisions#Read leniently, write canonically]],
  [[decisions#Text outside tasks stays in place]] (other lines of the file are kept),
  [[decisions#Settings never rewrite list files]], [[decisions#Freeze defaults on first launch]]
  (the initial file path), [[decisions#One view with sections]],
  [[decisions#Menu button for every context menu]], [[decisions#Count top-level tasks in statistics]]
  and [[decisions#Auto-postpone overdue tasks]] (countdowns stay out of both).
- Knowingly different from [[decisions#Configurable field names]]: the countdown fields are English
  only for now.
- Constraints: [[constraints#Vault files change outside the plugin]],
  [[constraints#Tasks plugin task format]], [[constraints#Inline field syntax]],
  [[constraints#Touch devices and small screens]], [[constraints#Portable file names]].
- Code: `src/lunar.ts` gains the lunar year and the conversion from a lunar date to a calendar date;
  a new `src/countdowns.ts` (line parser and writer, occurrences, day counts, ages) and a countdown
  store; a new board, dialog and chips under `src/view/`; the section list, the sidebar, the header,
  the day cards of the planning boards and the month calendar; list and memo discovery; settings and
  their loading in `src/main.ts`; English and Chinese texts; styles.
- New settings: `countdownFile` and `countdownStrip`. One new file in the vault, created with the
  first entry. Task files do not change.
