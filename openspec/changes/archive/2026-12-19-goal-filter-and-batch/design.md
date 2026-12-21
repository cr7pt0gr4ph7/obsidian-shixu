## Context

The boards share tag and list filters with pills, negation and modifier clicks (main-view "Tag
filter", "List filter", "Filtering from a task row", "Filter pills"). A goal is a third thing a task
row can be filtered by.

## Goals / Non-Goals

**Goals:** the goal filter behaves exactly like the tag filter, so there is nothing new to learn.

**Non-Goals:** a "Goals" group in the sidebar (the section lists them); dragging tasks onto goals;
searching tasks by goal name.

## Decisions

### The goal filter follows the tag filter

A task is shown if it names the goal or has a subtask that names it; several goal filters must all
match, like several tags, because a task can name several goals. A negative goal filter hides tasks
that name the goal themselves.

- motivated_by:: [[view#Task row]]

Rejected: "any of the goals" like lists. A task is in one list but can have several goals, so goals
behave like tags.

### The sidebar badge counts active goals

Like "Memos" counts memos. Rejected: counting neglected goals, which would read as an alarm and is
empty when the neglected mark is turned off.

### Batch mode only adds a goal

"Goal" in the batch bar links the selected tasks to one goal; tasks that already name it are skipped.
Removing a goal from many tasks is left to the task menu.

- motivated_by:: [[decisions#Undo by file snapshots]] (one batch action is one undo step)

## Constraints

- [[constraints#Touch devices and small screens]]: modifier clicks do not exist on phones; a tap on
  a chip sets the filter and the pill removes it.

## Risks / Trade-offs

- A chip click that filters instead of opening the note may surprise users who expect a link. → The
  tooltip says "Show only tasks for Ship v2", and the drawer pill opens the note.

## Open Questions

None.
