## Context

Tag and list filters are view state shared by every task board: several tags (all must match,
directly or through a subtask), several lists (one must match) and negated ones. `FilterBar.svelte`
shows them as pills but is hidden in "Memos" and "Statistics", and selecting a tag there switches to
"All". After `add-statistics-periods-and-year-view`, "Statistics" has a period, a chart per period,
the "Completed by" card with "Lists", "Tags" and "Weekdays", and a completed log for the period.

## Goals / Non-Goals

**Goals:**

- Statistics for one project: a list, a tag or a combination.
- Get from a number to the tasks behind it without leaving the section.
- One filter model in the whole view, no second one for statistics.

**Non-Goals:**

- Applying the search text to "Statistics".
- Filtered reports.
- Quick filters ("Urgent", "Postponed", …) in "Statistics".
- Selecting several chart parts at once.

## Decisions

1. **The shared tag and list filters apply to "Statistics".** The same filters, pills and "remove
   all" icon as on the task boards.
   - *Rejected:* a selector inside "Statistics" with its own state. It would leave the "Tag filter"
     requirement untouched, but the view would have two filter models, and a filter set on a board
     would silently not apply to the statistics.
   - Consequence (bad): the part of [[openspec:main-view#Tag filter]] that switches from
     "Statistics" to "All" is reversed. A user who used a tag in the sidebar to jump from
     "Statistics" to the task list now stays in "Statistics".
   - motivated_by [[decisions#One view with sections]]: filters are shared by all boards.
2. **List and tag rows behave like chips in a task row.** A click replaces the filters (or clears
   the only one), Shift adds, Ctrl or Cmd excludes, with the same tooltips.
   - *Rejected:* a click that only narrows the log, as for bars. The same click on a tag would then
     mean two things in one view, and the rest of the section would still show all tags.
   - Consequence: after a click on `Work`, the "Lists" tab shows only `Work`; the pill or a second
     click brings the others back.
3. **Bars, heatmap days and weekdays select days for the log only.** A day or weekday is not a
   filter the boards know, so the selection is local to the log, shown as a pill in the log card,
   and cleared when the period changes.
   - *Rejected:* jumping to "My month" on the clicked day: it leaves the section and has no place
     for weeks or weekdays.
   - *Rejected:* a selection that also narrows the "Completed by" card: one click would change
     three cards, and the period selector already does that job.
4. **Reports are not filtered.** "Copy daily report", "Copy weekly report" and "Copy year in review"
   give the same text whatever filter is active, as the commands and the other boards do.
   - *Rejected:* filtered reports from "Statistics": the same button would give different reports
     depending on a pill that may be scrolled out of view. See Open Questions.
5. **The search text is not applied.** The header of "Statistics" keeps showing only its title.
6. **Touch.** A tap selects and filters like a click. Adding and excluding filters needs a modifier
   key and is not offered on touch in "Statistics", as in task rows.
   - motivated_by [[constraints#Touch devices and small screens]].

## Constraints

- [[constraints#Touch devices and small screens]] binds "Log selection" and "Filtering from the
  breakdowns": every selection must work by tap, and the selection must be visible without hover.
- [[decisions#Count top-level tasks in statistics]]: a filtered figure counts the top-level tasks
  the filters show, including those shown because a subtask has the tag.

## Risks / Trade-offs

- A filter set on a board stays active in "Statistics" and changes every number → the filter bar
  with its pills is shown at the top of the section, and the "remove all" icon clears them.
- On a phone the log is below the chart, so a tap on a bar changes something off screen → the
  value line under the chart (first change) still shows the tapped bar's count; see Open Questions.

## Open Questions

- Should a selection scroll the log into view when it is off screen?
- Should "Copy year in review" follow the filters, with the filters named in its heading?
