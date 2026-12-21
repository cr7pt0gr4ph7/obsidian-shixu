## Context

`computeStats` in `src/stats.ts` builds a map of completions per day from the `✅` dates of top-level
tasks and walks back from today for at most 365 days; the first day without a completion (other than
today) ends the streak. Automatic postponing (`src/store.ts`) gives every open, unshelved task dated
before today the date of today and adds the overdue days to `[postponed::N]`. The files hold dates,
not times, and the plugin stores nothing but its settings.

## Goals / Non-Goals

**Goals:**

- A streak that survives planned rest (weekends, a vacation) and one unplanned slip per week.
- No hidden state: the same files and settings always give the same streak, on every device.
- One streak helper that takes "which days count" and "which days rest", so the goal streak of
  `daily-goal` and a later per-habit streak reuse it.

**Non-Goals:**

- A consumable "freeze" the user spends, or any other stored streak state.
- Pausing repeating tasks during a vacation: the next occurrence is only created when a task is
  completed ([[decisions#Next occurrence as a new copy]]), so nothing runs that could be paused.
- Turning automatic postponing off during a vacation: tasks still move to today, so "My day" is right
  whenever the user looks.
- Milestones and a yearly look back (left to the deeper statistics work).
- Notifications outside the view.

## Decisions

1. **The streak is a rule over days.** Walking back from today, a day *counts* when a top-level task
   was completed on it. A day without a completion is *skipped* when it is today, a rest day (a
   weekday chosen in the settings, or a day off), or the week's one bridged day; any other day
   without a completion ends the streak. The streak is the number of counting days. The walk stops at
   the earliest completion date, so it ends even when every weekday is a rest day, and has no 365-day
   limit.
   - *Alternative:* a freeze the user earns and spends. Rejected: it needs stored state (against
     [[decisions#Plain Markdown as the only data store]]), turns rest into a currency, and differs
     between devices until the settings sync.
   - Skipped days are not counted: a streak of "12 days" means 12 days with a completion.
2. **The bridged day is per calendar week.** With the toggle on, the first non-rest day without a
   completion found in a Monday-to-Sunday week is bridged; a second one in the same week ends the
   streak. Sunday and the following Monday lie in different weeks, so two missed days in a row can
   both be bridged there.
   - *Alternative:* one missed day in any 7 days. Harder to explain and to show ("this week");
     rejected for the simpler rule.
3. **Days off are tagged tasks.** A top-level task that has the day-off tag, is not failed and has a
   date makes the days it covers days off (covering as in "Tasks on a day"). The tag is a setting,
   empty by default, so nothing changes until the user names one.
   - *Alternative:* dates saved in `data.json`, set from a day's menu. Easier to enter, but it is
     the user's history outside Markdown: invisible in the vault, lost with the settings file and
     against [[decisions#Plain Markdown as the only data store]]. Rejected by the user.
   - *Alternative:* a property in a note's frontmatter. No board shows it, and no existing input
     writes it. Rejected.
   - The tag has no default per language ([[decisions#Freeze defaults on first launch]] would freeze
     one into every vault, where it could match tasks tagged `#off` for another reason).
   - The tag must be a tag Obsidian recognizes ([[constraints#Obsidian tag syntax]]); it matches
     exactly, without sub-tags.
4. **A day-off task is a marker, not work.** It appears as a row on the days it covers, so the user
   sees why the day is free, and can be edited like any task. It is not shown on today as overdue, is
   not moved by automatic postponing, and is left out of the day's open number, the day progress,
   "Day complete" and the completions the streak and the records count. Other figures (list counts,
   KPI cards, heatmap) keep counting it like any task, to keep the change small.
   - Without this, a past vacation task would be moved to today every morning and make every day a
     day off.
5. **Days off are not counted as postponed.** When automatic postponing moves a task from its date
   to today, it adds the number of days from the task's date up to yesterday that are not days off.
   A task due on Friday and left open through a nine-day vacation comes back with one more postponed
   day, not ten. Rest weekdays do count: a task that slips over a weekend was not done on a day the
   user had dated it for, and the setting describes the streak, not the calendar.
   - supersedes nothing, but narrows [[decisions#Auto-postpone overdue tasks]]: the counter no
     longer equals calendar days overdue. To be recorded as a new decision "Days off are not
     postponed days".
   - Moving a task by hand keeps counting calendar days ([[data-model#Postponed counter]]).
6. **The evening line is shown only when a completion today would change the outcome.** It needs a
   streak of at least 3 counting days, no completion today, a local time of 18:00 or later, and
   today not being skippable (not a rest day or day off, and the week's bridged day used or the
   toggle off). It counts all tasks, whatever context or filter is chosen, and uses the minute timer
   of [[openspec:main-view#Day rollover]]. 18:00 is fixed; a setting for the hour can follow if
   asked for.
   - The line is the one element of the feature that prompts the user, so it has its own toggle.
7. **Records under the cards.** "Longest streak" uses the rules of decision 1 with the current
   settings over all completion dates; "Best day" is the largest number of completions on one day.
   Both follow the chosen context like every figure in "Statistics", and the line is hidden while
   nothing was ever completed.

## Risks / Trade-offs

- **Changing "Rest days" or the day-off tag changes past streaks and records.** → Accepted and
  stated in the setting's description: the figures are always derived with the current settings.
- **A user completes the vacation task and expects a "done" count.** → It does not count for the
  streak, by decision 4; the row still shows as completed.
- **Backfilled completions** (a `✅` date typed for a past day) extend a streak. → The files are
  the truth; the plugin does not police them.
- **The evening line nags.** → One line, in one card, with its own toggle, and never on a day of rest.
- **The postponed counter changes meaning.** → Only for users who set a day-off tag; documented in
  the README and in the decision record.

## Open Questions

- Should rest weekdays also be left out of the postponed count? The design says no (decision 5).
