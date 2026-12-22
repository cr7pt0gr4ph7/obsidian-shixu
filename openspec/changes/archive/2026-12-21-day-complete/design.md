## Context

`DayBoard.svelte` computes, for each day card, the rows of `rowsForDay` (top-level tasks covering the
day, plus open overdue tasks on today, without shelved tasks), filtered by the search, the tag and
list filters and the chosen context. `done`, `total` and `pct` of the progress bar come from these
filtered rows: `total` is every row, `done` the completed ones. Only completion dates are stored in
the files, no times, and the plugin keeps no state besides its settings.

## Goals / Non-Goals

**Goals:**

- One quiet, well-placed moment when today's tasks are done.
- The bar and the line agree on what "done" means.
- Nothing is rewarded for splitting a task into several: more tasks only mean more to finish.
- A user who turns the toggle off sees no trace of the feature.

**Non-Goals:**

- Points, levels, badges, sounds, popups or notices.
- A celebration for past days, or in "My week", "My month" and "Schedule".
- Remembering finished days (a history of them is not derivable from the files, see decision 3).
- Changing the checking animation of a single task.

## Decisions

1. **A day is complete when nothing that ends today is open, and something is done.** The open
   tasks that count are those on today's card whose date is today or earlier, or that have only a
   start date; an open multi-day task whose date is later does not count before its last day. At
   least one completed task must be on the card, so an empty day or a day of only failed tasks shows
   nothing.
   - *Alternative:* a number of tasks ("5 a day") as the definition. Rejected here: it rewards
     splitting tasks. It is offered separately as an opt-in daily goal (change `daily-goal`).
   - *Alternative:* require the bar as specified today to be full. Rejected: one failed task or one
     running multi-day task would make a finished day impossible.
   - motivated_by: [[data-model#Task dates#Multi-day task]], [[data-model#Task status]].
2. **The bar's total follows the same rule.** Failed tasks and open multi-day tasks that continue
   after the day leave the total; both stay visible as rows, and failed tasks stay in the
   expandable list. The bar keeps following the filters and the context, as every count on a board
   does, so with a filter on the bar can be full while the day is not complete.
   - *Alternative:* keep the total and let the two disagree (`4/5` under "Day complete"). Rejected
     by the user.
3. **Derived, not stored.** Whether today is complete is computed from the lists on every render.
   Whether the check mark has been drawn is remembered in the view's memory for the current date:
   it is drawn when the day turns complete while the view is open, not when the view opens on a
   complete day and not a second time on the same day. After a restart of Obsidian the line simply
   appears.
   - *Alternative:* save "celebrated on 2026-12-21" in `data.json`. Rejected: user history in the
     settings file, against [[decisions#Plain Markdown as the only data store]], for no visible gain.
   - A past day's completeness cannot be derived at all: with auto-postponing on, open tasks leave
     the day, so every past day looks complete ([[decisions#Auto-postpone overdue tasks]]). The line
     is therefore only ever shown for today.
4. **The whole day, whatever is filtered.** The line ignores the search, the tag and list filters,
   the chosen context and "Hide completed": "Day complete" under a filter that hides open tasks
   would be false. It is shown in today's card wherever that card is, also while a filter is on.
   - motivated_by: [[view#Filters]], [[view#Contexts]].
5. **A line in the card, not a notice.** The line is the first thing in the card's body (in place of
   the "No tasks" hint when the card shows no rows), on phones as on the desktop. A notice would
   cover content and disappear; a header element would not fit the phone header
   ([[constraints#Touch devices and small screens]]).
6. **One toggle in a new "Motivation" section.** The section sits after "Customizations" and before
   "Markdown fields" and will also hold the settings of `streak-care` and `daily-goal`. The toggle is
   a plain switch, not the four-way device selector of "Customizations": the line is content, not an
   input behavior that differs by device. The drawing animation needs no setting of its own; it
   follows the system's reduced-motion setting.

## Risks / Trade-offs

- **The bar's figure changes for everyone**, also with the toggle off. → Named as breaking in the
  proposal; the tooltip wording stays, and failed tasks remain in the expandable list.
- **Moving the last open task to tomorrow completes the day.** → Accepted: rescheduling is a
  decision about the day, and the count in the line only names what was done.
- **Completing a task from another board** (e.g. "All") does not draw the check mark, because "My
  day" is not shown. → The line is there when the user returns; acceptable for a quiet feature.
- **A running multi-day task shows as an open row on a "complete" day.** → Intended; its badge
  (`day 2/3`) says why.

## Open Questions

None.
