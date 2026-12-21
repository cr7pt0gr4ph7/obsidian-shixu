## Context

A repeat rule is the text after `🔁`. The plugin understands `every [N] day|weekday|week|month|year[s]`
([[data-model#Repeat rule]]); anything else is a custom rule that repeats on the next day. Completing
a repeating task keeps the completed line and inserts the next occurrence after it
([[decisions#Next occurrence as a new copy]]). The next date is counted from the task's date and
rolled past today.

Auto-postpone ([[decisions#Auto-postpone overdue tasks]]) moves every open overdue task to today when
Shixu loads or the day changes. For a repeating task this happens before it is completed, so the next
date is counted from today. [[task-lifecycle#Rescheduling#Auto-postpone]] records this as a
`-contradicts` edge to [[openspec:recurrence#Next occurrence date]], and `bugs-to-fix.md` lists the
failing tests.

The Obsidian Tasks plugin, whose format Shixu keeps readable
([[constraints#Tasks plugin task format]]), documents these rules: `every 10 days when done`,
`every week on Tuesday, Friday`, `every 3 weeks on Friday`, `every month on the 1st`,
`every month on the last`, `every month on the last Friday`, `every month on the 2nd last Friday`,
`every 6 months on the 2nd Wednesday`, `every January on the 15th`. Its documentation says it cannot
end a series ("until" is broken by a bug in its rule library, "for N times" is impossible because it
does not link occurrences). It counts the next date from the due date, then the scheduled date, then
the start date, and moves the other dates by the same number of days.

## Goals / Non-Goals

**Goals:** chores that count from completion; weekly rules on set weekdays and monthly rules on a set
day; ending a series; skipping one occurrence without completing or failing it; picking all of this
without typing syntax; fixing the auto-postpone conflict.

**Non-Goals:** yearly rules on a set month and day; rules the Tasks plugin does not have
(`every 2nd last Friday` is read but not offered); recognizing Chinese rules typed by hand in a file;
habit statistics per series; routines that reset without copies; a dialog for postponing every
overdue task by hand (no such action exists in `v2`).

## Decisions

### Rules in the Tasks plugin's syntax

New rules are written exactly as the Tasks plugin documents them: `every week on Monday, Thursday`,
`every month on the 15th`, `every month on the last`, `every month on the 2nd Tuesday`,
`every 10 days when done`. Quick add in Chinese writes the same English rule, as it already does for
`每2周`. Reading is case-insensitive; writing uses lower-case keywords and capitalized weekday names,
the casing of the Tasks plugin's documentation. This changes the requirement that standard rules are
stored in lower case.

- Rejected: a Shixu syntax of its own (`🔁 weekly:mon,thu`) or Chinese rules in the file
  (`🔁 每周一、四`). Shorter, but the Tasks plugin would not repeat the task, and users who know the
  Tasks plugin could not read it.
- motivated_by [[constraints#Tasks plugin task format]] {weight: primary} and
  [[decisions#Read leniently, write canonically]].

### Repeating tasks stay out of auto-postpone

Auto-postpone leaves an open task with a repeat rule on its date, unless the rule ends in `when done`.
It is still shown on today as overdue (as every overdue task is), with "Postponed N days" derived from
its date. Its next occurrence is counted from its schedule, so the series does not drift. A rule
counting from completion is postponed as before: its next date does not depend on the task's date.
Custom rules (which the plugin does not understand) are left alone too, and their next date (the day
after the task's date) is now rolled past today like the others, so completing an overdue `🔁 每天`
task gives tomorrow rather than another day in the past.

A move the user makes (a quick date button, "Move to today", dragging, typing a date) changes the
date, and the next occurrence counts from the new date, as in the Tasks plugin.

- Rejected: keep moving repeating tasks to today and remember the old date in a field
  (`[repeatFrom::2026-12-03]`). Today's boards would look the same as now, but every postponed line
  carries one more field, and a later automation rule that turns postponing of repeating tasks on
  again would have to keep that field in step.
- Rejected: derive the old date as the date minus `[postponed::N]`. Moves by hand add to the same
  counter, so the two cannot be told apart.
- This narrows [[decisions#Auto-postpone overdue tasks]] in the same way
  [[decisions#Shelving keeps the date]] did for shelved tasks. The automation rules idea proposes
  per-list and per-rule exceptions to auto-postpone; this behavior is meant to become a ready-made rule
  there ("Don't auto-postpone repeating tasks"), on by default.
- motivated_by [[openspec:recurrence#Next occurrence date]] {weight: primary} and
  [[data-model#Task dates#Overdue task]].

### Next dates: the first match after the reference date

For every understood rule the next date is the first date after the reference date that matches the
rule, counting periods from the reference date's own week, month or year in steps of the interval.
Weeks start on Monday. A monthly rule on a day that a month lacks (the 31st, a 5th weekday) skips that
month, as in the Tasks plugin; the plain `every month` keeps its end-of-month clamping. The result is
then rolled forward by whole periods until it is after today.

The reference date is the task's date (today if it has none), or for a rule ending in `when done`
the task's completion date. With two dates (prepared for "Deadline and do-date as two dates"), a
fixed schedule counts from the deadline (`📅`), as in the Tasks plugin, and a rule counting from
completion sets the do-date (`⏳`) from the completion date. The other date keeps its distance.

- Rejected for `when done` with two dates: counting the deadline from completion, as the Tasks
  plugin does. With `⏳ Mon 📅 Thu` and `every 10 days when done`, the task would come back 7 days after
  it was done instead of 10; the do-date is when the next round happens. The two plugins only differ
  when the Tasks plugin completes the task, since Shixu writes both new dates into the new line.
- motivated_by [[constraints#Tasks plugin task format]] {weight: secondary}.

### End of a series as fields

`[repeatUntil::YYYY-MM-DD]` stops a series after that date; `[repeatLeft::N]` says how many
occurrences are left, this one included. Both are copied to the next occurrence (`repeatLeft`
decreased by one); none is created past the end. Their names are configurable like the other fields,
with the built-in Chinese names `重复截止` and `剩余次数`.

- Rejected: `every week until 2027-06-30` or `every week for 5 times` in the rule. rrule-style text,
  but the Tasks plugin documents both as unsupported, and a rule it cannot read stops its repeating.
  As fields, the Tasks plugin ignores them and keeps repeating past the end, which is the lesser harm.
- Rejected: counting completed copies to know how many occurred. Copies can be deleted or moved, and
  [[decisions#Task identity from content]] gives no lasting link between them.
- motivated_by [[constraints#Tasks plugin task format]] {weight: primary},
  [[constraints#Inline field syntax]] and [[decisions#Configurable field names]].

### A skipped occurrence leaves a closed line

"Skip this occurrence" closes the occurrence as `- [-] … [skipped::yes] ❌ <today>` and inserts the
next occurrence after it, as completing does. Shixu shows it as "Skipped <date>", and counts,
progress, statistics, streaks and reports leave it out: it was neither work done nor work failed.
Reopening it removes the mark and the date; the next occurrence stays, as after reopening a completed
task.

- Rejected: moving the task to its next date in place. Simplest, and the file stays shorter, but a
  later habit tracker could not tell a skipped occurrence from a missed one.
- Rejected: `[x]` with `[skipped::yes]`. The Tasks plugin and Dataview would count it as done.
- Rejected: a status character of its own (`[>]`). The Tasks plugin knows it only with a custom
  status setting, and other tools not at all.
- motivated_by [[decisions#Next occurrence as a new copy]] {weight: primary} and
  [[constraints#Tasks plugin task format]].

### Presets from the task's date, details in an editor

The repeat selector stays a single select. For a dated task its options are derived from the date
(Tuesday the 15th: "Weekly on Tuesday", "Monthly on the 15th", "Monthly on the 3rd Tuesday"; on the
last day of a month also "Monthly on the last day"), followed by "Custom…", which opens a small
editor with a preview of the next dates. "Count from completion" is a checkbox under the selector,
not inside the editor, because it is the most wanted of the new rules.

- Rejected: an inline rule builder that is always visible. Clear, but too tall for the "New task"
  dialog and the phone layout.
- Rejected: a text field for the rule with a live preview. Cheapest and close to the Tasks plugin,
  but hard to discover, and users who type Chinese would have to write English rules.
- motivated_by [[constraints#Touch devices and small screens]].

### Columns by period on the Recurring board

Every understood rule goes into the column of its period, whatever its interval, weekdays, day of
the month, `when done` or end: `every 2 weeks` and `every week on Monday, Thursday` into "Weekly",
`every 10 days when done` into "Daily". "Custom" keeps only rules the plugin does not understand.
This changes the current rule that intervals go into "Custom".

## Constraints

- [[constraints#Tasks plugin task format]] constrains the rule text, the `when done` suffix, the
  skipped line (`[-]` with `❌`) and the choice to keep the end of a series out of the rule.
- [[constraints#Inline field syntax]] constrains the three new fields.
- [[constraints#Vault files change outside the plugin]]: a skipped or ended series can be edited by
  hand; the plugin reads whatever the line says and never relies on other occurrences.

## Risks / Trade-offs

- Overdue repeating tasks pile up with growing "Postponed N days" if the user never completes them.
  They are shown on today anyway, and completing or skipping one rolls it past today.
- `[-]` lines for skipped occurrences look like failed tasks in the Markdown editor and in other
  tools. The `[skipped::yes]` field tells them apart.
- Writing weekday names capitalized changes rules that users typed in lower case
  (`every week on monday`) on the next save. The rule means the same.
