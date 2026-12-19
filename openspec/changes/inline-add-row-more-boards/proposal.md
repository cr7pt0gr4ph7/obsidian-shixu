---
status: deferred
---
## Why

The change `inline-add-row` puts an "Add task" line into list sections, the single list, kanban
list columns and the day cards of "My day" and "My week". Four more places have a `+` button that
opens the "New task" dialog with defaults and could take the same line. They were left out of the
first version to keep it small and because each raises a question of its own. This proposal records
them; it is open and nothing in it is decided.

## What Changes

Each of these is a candidate, to be decided one by one:

- **Matrix quadrants**: the line after a quadrant's tasks adds with the quadrant's priority, the
  matrix's list filter and, with the date filter "Today" or a chosen day, that date (the defaults of
  [[openspec:matrix-board#New task in a quadrant]]). Open: quadrants are small, so the line takes
  room from the tasks; a priority word typed in the text moves the task to another quadrant.
- **"Unscheduled"**: the line after each list's group adds to that list without a date. Open: a
  task typed with a date leaves the board at once, which looks as if nothing was added.
- **Recurring columns**: the line adds with the column's repeat rule and today's date, as the
  column's `+` does. Open: the "Custom" column has no `+` and would have no line; a repeat rule
  typed in the text moves the task to another column.
- **Day stream of "My month"**: the line under each day of the stream adds on that day. Open: the
  stream lists many days, so a line per day may be too much; a line only under the selected day is
  the alternative.

In all four the line would behave as specified in the capability `inline-add-row`: the same field,
keys, preview, list chip (where the card gives no list) and hand-over to the dialog.

Left out on purpose, also here: the kanban "All" column (it has no list), "Schedule" (a click on an
empty slot already gives the time), the shelved tasks card, collapsed cards and batch mode.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `inline-add-row`: "Add task line" and "Defaults from the card" would name the added places.

## Impact

- Depends on the change `inline-add-row`; it cannot be designed before that one is implemented.
- Requirements that would be modified: [[openspec:inline-add-row#Add task line]],
  [[openspec:inline-add-row#Defaults from the card]].
- Requirements that give the defaults: [[openspec:matrix-board#New task in a quadrant]],
  [[openspec:unscheduled-board#Unscheduled board]], [[openspec:recurring-board#Recurring board]],
  [[openspec:planning-boards#My month day stream]].
- lat.md: the section for the row in `view.md` and [[task-lifecycle#Creating a task#Context defaults]].
- Code: `QuadrantBoard`, `UndatedBoard`, `RepeatBoard` and `MonthBoard`.
