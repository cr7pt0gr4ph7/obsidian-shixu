# Dates and deadlines

A task can have a day you plan to do it and a day it must be done by. Quiet Tasks keeps the two apart, because only one of them should move.

## Date or deadline?

| Topic | Date `📅` | Deadline `🗓️` |
| --- | --- | --- |
| **Means** | The day you plan to work on it | The day it must be done by |
| **Moves** | When you reschedule it, or by itself when it is overdue | Only when you change it |
| **You type** | `friday` | `due friday` |

```md title="Projects/Tasks/Work.md"
- [ ] Write the report 📅 2026-12-08 🗓️ 2026-12-11
```

This task is on your list on December 8 and has to be done by December 11. A task with only a deadline appears on that day.

A row shows its deadline, such as "Due Fri", and highlights it as it comes near. **Settings → Quiet Tasks → Planning, focus & motivation → Warn N days before deadline** sets how early.

## Overdue tasks

Unfinished tasks of past days move to today when Obsidian starts and at midnight. Quiet Tasks counts the days in `[postponed::3]`, so you can see what keeps slipping. Shelved, blocked, waiting and [day-off](streaks.md#days-off) tasks keep their date.

To leave overdue tasks where they are, turn off **Move overdue tasks to today**.

## Several days

Give a task a start date and a date, and it shows up on every day between them, with a badge such as "12/8~12/10 · day 1/3".

```md title="Projects/Tasks/Work.md"
- [ ] Prepare the workshop 🛫 2026-12-08 📅 2026-12-10
```

## Tasks that repeat

```md title="Projects/Tasks/Home.md"
- [ ] Water the plants 🔁 every week 📅 2026-12-11
```

When you complete a repeating task, Quiet Tasks adds the next one. A rule is `every`, an optional number, and `day`, `weekday`, `week`, `month` or `year`.

## Not now

**Shelve** a task to take it off your days without deleting it. Shelved tasks wait on their own card in My day and My week.
