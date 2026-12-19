## Context

A task's created date `➕` is written for new tasks only while "Set creation date on new tasks" is
on (off by default); existing tasks are never changed. The next occurrence of a repeating task and
its subtasks get today's date as created date when the previous occurrence is completed. Imported
tasks have none. A completed task counts on its completion day (see
`add-statistics-periods-and-year-view`, "Completion day").

## Goals / Non-Goals

**Goals:**

- Show flow figures where the vault can support them, and nothing where it cannot.
- Make the basis of every figure visible, so a figure over part of the tasks is not read as a
  figure over all of them.

**Non-Goals:**

- Backfilling created dates (from file history, completion dates or anything else).
- A backlog size over time: deleted tasks are gone.
- Turning the setting on for the user, or changing its default.
- Per-list or per-tag lead times.

## Decisions

1. **A part is shown only with enough coverage: at least 20 tasks with a created date, and at least
   half of the tasks it is about.** Below that the part is hidden; with all parts hidden the card is
   absent.
   - *Rejected:* always showing the card with a hint to turn the setting on: an empty card for most
     users, in a section that should stay calm.
   - *Rejected:* showing figures over any number of tasks: a median over three tasks misleads.
2. **Every part states its basis** ("based on n of m tasks"), where m is the number of tasks the
   part is about and n those with a created date.
3. **Repeating tasks are left out of all three parts.** Their created date is the completion day of
   the previous occurrence, so time to completion would be the repeat interval and "created" would
   rise with every completion.
   - motivated_by [[decisions#Next occurrence as a new copy]].
4. **Median, not mean, for the time to completion.** A few tasks that lay around for a year would
   pull a mean far from what is typical.
5. **"Created and completed" is shown only for periods that start on or after the earliest created
   date in the vault.** Before that day, tasks were created without a date, so "created" would be
   too low. Coverage cannot be measured for tasks that have no created date, which is why this part
   uses a different rule than the other two.
6. **A created date after the completion day counts as 0 days.** Files can be edited by hand.
7. **The card follows the period, except the age of open tasks**, which is marked as "now".

## Constraints

- [[constraints#Vault files change outside the plugin]]: created dates may be missing, wrong or
  later than the completion date; no figure may fail on them.
- [[decisions#Count top-level tasks in statistics]]: subtasks are not counted, whatever their
  created date.
- [[constraints#Touch devices and small screens]]: the spread is drawn as labeled bars with counts,
  readable at 360 pixels without hover.

## Risks / Trade-offs

- The thresholds (20 tasks, half) are a guess → kept in one place in the code and named in the
  requirement, so they can be changed with a small spec change.
- Users who turn the setting on see nothing for weeks → see Open Questions.

## Open Questions

- Should "Statistics" say once that these figures exist and need the setting, for example as a line
  under the "Completed by" card?
- Should the year in review gain a line for the median time to completion when coverage allows?
