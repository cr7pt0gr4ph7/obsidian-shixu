---
status: deferred
---
## Why

The planned status bar item shows today's count and the next timed task, e.g.
`3/8 today · 14:30 Call Anna`. A click on it goes to "My day" or to the Today panel in the sidebar,
as chosen in a setting. Both leave the note's surroundings unchanged only if the sidebar is already
open; otherwise the click switches the tab or opens a sidebar.

A small popover above the status bar item would answer "what is left today?" and let the user tick
a task off without changing the workspace at all. It was left out of the first version of the status
bar item to keep it small. This proposal records it; it is open and nothing in it is decided. It
depends on the status bar item and the Today panel, which are not built yet.

## What Changes

- The setting that chooses what a click on the status bar item does gets a third choice, "Popover",
  next to "My day" and "Today panel".
- With that choice, a click on the item opens a popover anchored above it that lists today's tasks
  as the Today panel does: the same tasks and order as today's card in "My day" (overdue tasks
  included, shelved ones not), with completion circles and the progress line.
- A click on a circle completes the task and the popover stays open; a click on a row opens the
  task's details as the Today panel does; a link in the popover's footer opens "My day".
- Escape, a click outside it or a second click on the status bar item closes the popover.
- The popover is not available on phones, which have no status bar.

## Open questions

- **How much of the panel:** only rows and circles, or also the "Add task" line, the task menu and
  the completed tasks behind the progress line? Each makes the popover closer to a second panel.
- **Keyboard:** whether a command "Show today's tasks" opens the popover from the keyboard, and
  whether the arrow keys, Space and Enter work in it as in the main view.
- **Size:** the height limit for a long day (scrolling inside the popover, or "and 12 more" with a
  link to "My day").
- **Hover:** whether hovering the item should preview the popover, or only a click opens it.
- **Default:** whether "Popover" should become the default click action once it exists.

## Impact

- The status bar item and its click setting (to be specified with the Today panel change), and the
  row host shared by the Today panel, which the popover would be a third user of.
- Specs: a requirement for the popover in the capability that will define the status bar item; one
  more option in [[openspec:settings#View preferences]] or wherever the click setting is specified.
- Decisions that bind the area: [[decisions#One view with sections]] (the popover, like the panel,
  holds no filters, undo or sidebar of its own), [[decisions#Menu button for every context menu]]
  (if rows in the popover get the task menu) and [[decisions#Cheap setup per task row]].
- Constraint: [[constraints#Touch devices and small screens]] (no status bar on phones).
