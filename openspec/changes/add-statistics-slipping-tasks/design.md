## Context

`[postponed::N]` holds the days a task was pushed back. Moving a task to a later date adds the
difference, auto-postpone adds the overdue days when it moves a task to today, and giving a task a
date of today or earlier, or no date, resets the counter. With auto-postpone off, an overdue task
keeps its date and its counter stays as it was. Shelved tasks are not auto-postponed.

## Goals / Non-Goals

**Goals:**

- Name the open tasks that slipped the most, in a card that is absent when there is nothing to show.
- One figure that means the same with auto-postpone on and off.

**Non-Goals:**

- A history of postponements, or how often a task was postponed: the files do not hold it.
- Slipping tasks per period, or among completed tasks.
- Acting on the tasks from the card (rescheduling, failing): the detail drawer does that.

## Decisions

1. **Days slipped = postponed counter + days overdue now.** With auto-postpone on, the second part
   is 0 after the view opened; with it off, it carries the whole slip.
   - *Rejected:* the counter alone: with auto-postpone off, a task three weeks overdue would not
     appear.
   - motivated_by [[decisions#Auto-postpone overdue tasks]].
2. **Shelved tasks are left out.** Shelving is a decision to set a task aside; listing it as
   slipping would nag about something already decided.
   - motivated_by [[decisions#Shelving keeps the date]].
3. **Five tasks, no "show more".** The card is a prompt to act on the worst cases; the quick filter
   "Postponed" on the list boards shows all of them.
4. **The card belongs to the present, not to the period.** It lists open tasks, like the quadrant
   card, and does not change with the period selector.
5. **Failed tasks appear as a number in the period summary only**, and only when there are any, so
   the summary does not grow a "0 failed" for most users.

## Constraints

- [[decisions#Count top-level tasks in statistics]]: only top-level tasks are listed; a slipped
  subtask does not make its parent appear.
- [[constraints#Touch devices and small screens]]: the days are shown in the row, not in a tooltip.

## Open Questions

- Should a task with a repeat rule be listed? It is listed in this proposal; a daily habit that
  slipped a week is still a slipping task.
