## Context

Completions are known per day from the `✅` dates of top-level tasks. `streak-care` provides a streak
helper that takes the rule for "this day counts" and the rest rules. The heatmap of "My month"
shades each day in 5 levels by its completions, and each day card of "My day" shows its number of
open tasks in the header. The plugin stores settings only.

## Goals / Non-Goals

**Goals:**

- Let a user set a personal bar for a day and see, without reading numbers, whether today reached it.
- Show the same bar over time, in the heatmap and as a streak.
- Reward as little as possible for splitting or inventing tasks.
- Invisible until turned on.

**Non-Goals:**

- Goals other than a number of tasks ("clear the day", "all important tasks"), see decision 1.
- A history of goals, per-list or per-context goals, weekly goals.
- Percentages above 100%, points, levels or a notice when the goal is reached.
- Quarterly goals that tasks link to (a separate feature with its own name).

## Decisions

1. **The goal is a number of tasks completed on a day.** It is the only kind of goal whose past can
   be read from the files: a day reached it when at least N top-level tasks carry its `✅` date.
   - *Alternative:* "clear My day" or "all of today's important tasks". Not derivable for past days:
     automatic postponing moves open tasks to today, so every past day looks cleared
     ([[decisions#Auto-postpone overdue tasks]]). A history would have to be stored per day, in
     `data.json` (against [[decisions#Plain Markdown as the only data store]]) or in a file the
     plugin writes on its own. Rejected; "Day complete" (change `day-complete`) covers the moment
     of a cleared day without a history.
2. **A threshold, not a score.** The ring closes at N and shows nothing beyond it; texts never say
   "7 of 5" or "140%"; the heatmap marker is the same for 5 and for 15 completions. The setting
   stops at 10. Only top-level tasks count ([[decisions#Count top-level tasks in statistics]]), so
   breaking a task into subtasks earns nothing, and day-off tasks do not count.
   - A count goal still rewards splitting work into several top-level tasks to some degree. That is
     the price of the only derivable goal; the design limits the reward to reaching the bar once.
3. **Past days follow the current goal.** Changing the goal from 3 to 5 re-judges every day. No
   history of the setting is kept.
   - *Alternative:* store the goal with its start date. Rejected: stored history for a rarely
     needed distinction; the setting's description says that past days follow it.
4. **Completions count on the day they were completed**, whatever date the task had: finishing
   tomorrow's task today counts for today. This differs on purpose from the day progress bar, which
   is about the tasks planned for the day. For the heatmap marker, the day's count is the one the
   heatmap already shows (completion date, or the task's date if it has none).
5. **The ring counts the whole day; the heatmap and the streak follow their board.** The ring ignores
   the search, the filters and the chosen context, like "Day complete". The marker follows the
   count of its heatmap cell and the goal streak the figures of "Statistics", which a chosen context
   narrows ([[openspec:contexts#Counts in a chosen context]]).
6. **Marker on top of the shading.** The 5 levels stay as specified, so the heatmap reads the same
   with and without a goal; a small dot in the cell's corner marks a goal day.
   - *Alternative:* shade by goal progress. Rejected: it would change a specified, familiar scale
     and make two installations' heatmaps mean different things.
7. **Two streak figures on one card.** The number stays the streak of days with a completion, as the
   user chose; the second line names the goal streak while a goal is set, in place of the
   encouragement and rest texts of `streak-care`. The goal streak uses the same helper with "goal
   day" as the counting rule and the same rest days, missed day and days off.
8. **Named "Daily goal" / "每日目标".** Chosen by the user; a later feature for goals that tasks
   link to must use another word in the interface.

## Risks / Trade-offs

- **The goal streak is more fragile than the streak** and may read 0 next to a long streak. → It is
  only named in the second line, and rest days and the missed day apply to it as well.
- **The ring's meaning is not obvious without a tooltip on touch devices.** → It has an accessible
  label with the same text, and a long press shows the tooltip as elsewhere in the view.
- **Raising the goal erases goal days of the past.** → Stated in the setting's description.

## Open Questions

None.
