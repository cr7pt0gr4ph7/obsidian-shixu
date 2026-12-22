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
`every 6 months on the 2nd Wednesday`, `every January on the 15th`. It accepts more than it documents:
its `Recurrence.fromText` takes a rule of ASCII letters, digits, commas, spaces and `!`, removes a
trailing `when done`, and hands the rest to the text parser of the `rrule` library (`^2.8.1`), which
also reads `every tue, fri`, `every month on the 1st and 15th`, `every April and December on the 1st
and 24th`, `every year in January`, `every day at 9`, `every 3 hours`, `until <date>` and `for N times`.
It writes a rule back as `rrule`'s `toText()` plus `when done`. Its documentation says it cannot end a
series ("until" drifts by a day because of a time zone bug, and a count never ends because every copy
starts counting again). It counts the next date with `rrule`'s `after()` from the due date, then the
scheduled date, then the start date, with `when done` from today; for plain `every month` and
`every year` it steps the start back to the last valid day instead of skipping a month. It moves the
other dates by the same number of days.

## Goals / Non-Goals

**Goals:** every rule the Tasks plugin understands, with the same meaning; chores that count from
completion; ending a series; skipping one occurrence without completing or failing it; picking all of this
without typing syntax; fixing the auto-postpone conflict.

**Non-Goals:** rules the Tasks plugin does not understand; times of day from a rule (`at 9` does not
set `⏰`); recognizing Chinese rules typed by hand in a file;
habit statistics per series; routines that reset without copies; a dialog for postponing every
overdue task by hand (no such action exists in `v2`).

## Decisions

### Rules read and computed with rrule, as in the Tasks plugin

Shixu depends on `rrule` in the version range the Tasks plugin uses and copies its pre-processing:
the same character check, `when done` split off, the rest handed to `RRule.parseText`. A rule it
accepts is understood; anything else is a custom rule. The next date is `after()` of a rule started
on the reference date, with the Tasks plugin's step-back for plain months and years. Rules are written
back as `toText()` plus `when done`, which is what the Tasks plugin writes into a new occurrence, so a
file converges on one form ([[decisions#Read leniently, write canonically]]). Quick add in Chinese
writes the same English rules, as it already does for `每2周`. Names in the interface come from the
parsed rule, not from its text, so that every rule has a Chinese name.

Shixu departs from the Tasks plugin in four places, each recorded in a requirement:

- `every N weekdays` (N above 1) keeps Shixu's meaning, N working days later, and is written as is;
  `rrule` reads it as Monday to Friday of every N-th week. Existing Shixu tasks keep their dates.
- An `until` date may also be written `YYYY-MM-DD`, which the Tasks plugin's character check rejects;
  Shixu reads it and writes `until June 30, 2027`, which the Tasks plugin accepts.
- `until` and `for N times` end the series exactly (see "End of a series in the rule").
- The next date rolls past today, as Shixu already does.

- Rejected: a parser of Shixu's own for the same grammar. No dependency, but `rrule`'s grammar has
  many corners (`2nd last`, month lists, `in` for `on`, abbreviations, ignored trailing words), and a
  copy would drift from what the Tasks plugin accepts.
- Rejected: only the rules the Tasks plugin documents. Smaller, but a file written for the Tasks
  plugin could hold a rule Shixu would treat as "next day".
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
month, as in the Tasks plugin; the plain `every month` keeps its end-of-month clamping. Hours and
minutes are ignored, so `every 3 hours` gives the next day, as `after()` from the end of the reference
day does in the Tasks plugin. The result is then rolled forward until it is after today.

`when done` counts from the completion date after `✅`. The Tasks plugin counts from today, which is
the same day unless the task was completed on another day with "Completed on…".

The reference date is the task's date (today if it has none), or for a rule ending in `when done`
the task's completion date. With two dates (prepared for "Deadline and do-date as two dates"), a
fixed schedule counts from the deadline (`📅`), as in the Tasks plugin, and a rule counting from
completion sets the do-date (`⏳`) from the completion date. The other date keeps its distance.

- Rejected for `when done` with two dates: counting the deadline from completion, as the Tasks
  plugin does. With `⏳ Mon 📅 Thu` and `every 10 days when done`, the task would come back 7 days after
  it was done instead of 10; the do-date is when the next round happens. The two plugins only differ
  when the Tasks plugin completes the task, since Shixu writes both new dates into the new line.
- motivated_by [[constraints#Tasks plugin task format]] {weight: secondary}.

### End of a series in the rule

The end of a series is written in the rule, in the Tasks plugin's syntax: `every week until June 30,
2027` and `every week for 10 times`. Shixu applies `until` itself, on dates, so it does not drift. For
a count, the rule keeps `for 10 times` as the user wrote it, the intent of the whole series, and the
field `[repeatLeft::N]` counts the occurrences left, this one included; a copy gets N-1, and none is
created after the last. A task with `for N times` and no field counts as having N left. The field's
name is configurable like the other fields, with the built-in Chinese name `剩余次数`.

- Rejected: fields for both (`[repeatUntil::…]`, `[repeatLeft::…]`) and nothing in the rule. The
  Tasks plugin would ignore them, but the rule would no longer say how the series ends, and rules
  written for the Tasks plugin with `until` would not be honored.
- Rejected: `for N times` alone, with the count rewritten in the rule of each copy
  (`for 9 times`, `for 8 times`, …). No field, but the rule would no longer state the original intent.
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

Every understood rule goes into the column of its period (rules within a day into "Daily", rules on
months into "Yearly"), whatever its interval, weekdays, day of the month, `when done` or end: `every 2 weeks` and `every week on Monday, Thursday` into "Weekly",
`every 10 days when done` into "Daily". "Custom" keeps only rules the plugin does not understand.
This changes the current rule that intervals go into "Custom".

## Constraints

- [[constraints#Tasks plugin task format]] constrains the rule text and its written form, the
  `when done` suffix, `until` and `for N times` in the rule, and the skipped line (`[-]` with `❌`).
- A new constraint, "Tasks plugin recurrence grammar": the rules the Tasks plugin accepts are those
  of its `Recurrence.fromText` and the `rrule` text parser in the version it depends on (source: the
  Tasks plugin's and `rrule`'s source code). It constrains recurrence "Standard repeat rules", "Next
  occurrence date" and task-file-format "Repeat rule syntax".
- [[constraints#Inline field syntax]] constrains the two new fields.
- [[constraints#Vault files change outside the plugin]]: a skipped or ended series can be edited by
  hand; the plugin reads whatever the line says and never relies on other occurrences.

## Risks / Trade-offs

- Overdue repeating tasks pile up with growing "Postponed N days" if the user never completes them.
  They are shown on today anyway, and completing or skipping one rolls it past today.
- `[-]` lines for skipped occurrences look like failed tasks in the Markdown editor and in other
  tools. The `[skipped::yes]` field tells them apart.
- Writing the normalized form changes rules users typed by hand (`every tue, fri` becomes
  `every week on Tuesday, Friday`) on the next save. The rule means the same, in both plugins. Where
  `rrule` silently ignores trailing words, the written rule loses them: `every weekend` is read as
  `every week`, in the Tasks plugin too.
- The bundle grows by about 48 KB (minified `rrule`).
- `rrule` computes in UTC; dates must be handed over as UTC midnights and read back the same way, or
  next dates shift by a day in time zones west or east of UTC (the bug behind the Tasks plugin's
  `until` drift).
