## Why

Some actions were missing where users look for them, or did something of no use there:

- The menu of a completed task offered to move its planned date, which no longer matters; the day it
  was completed on, which can be wrong, could be changed only in the Markdown file.
- Memos had no menu, and "Edit goal" could not change the goal's name.
- "My week" had no report button, unlike "My day" and "My month".
- A wrong value in "Warn before a deadline" was reset without a word.
- The next occurrence of a repeating task lost the start date and the priority of its subtasks.

## What Changes

- **Completed tasks.** "Move to today" and "Move to yesterday" in the menu of a completed or failed task
  set its completion date, with the notice "Completion date set to <date>". "Postpone one week" is
  disabled. The commands, the batch bar and the menu of a selection follow the same rule: later days
  change only the open tasks.
- **Memo menu.** Right-click, `⋯` or a long press on a memo offers "Open note", "Rename memo", "Move to
  category" and "Delete".
- **"Edit goal"** has the name, too; a changed name renames the goal and its links.
- **"Report" in "My week"** copies the report of the shown week.
- **"Warn before a deadline"** shows a notice when a wrong value is reset.
- **Next occurrence.** A multi-day task keeps its length, and subtasks keep their priority.
- **Specs corrected to what the plugin does**: what "Move to new task" does not copy, that a pasted copy
  keeps the time spent, that `+` and `N` in "My day" and "Schedule" add to today while another day is
  shown, and that the detail drawer leaves the header visible on phones.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-rows`: new requirement "Completion date from the task menu"; "Task menu" and "Task menu of a
  batch selection".
- `commands`: "Selected task commands", "Task commands in batch mode".
- `task-operations`: "Batch actions", "Next occurrence of repeating tasks", "Moving a subtask to a new
  task".
- `memos`: new requirement "Memo menu"; "Editing memos", "Moving, opening and deleting memos".
- `goals`: "New goal dialog", "Renaming a goal".
- `planning-boards`: new requirement "Week report"; `statistics-and-reports`: "Weekly report".
- `settings`: "Deadline warning setting".
- `task-clipboard`: "Clipboard text of tasks", "Pasting copied tasks".
- `main-view`: "Header", "Context defaults for new tasks", "Menu buttons for context menus".
- `mobile`: "Phone layout", "Mobile overflow menu", "Touch gestures", "Detail drawer on phones".

## Impact

- lat.md: [[decisions#Date moves of completed tasks change the completion date]],
  [[decisions#No shelve button in the task details]], [[decisions#Next occurrence as a new copy]],
  [[decisions#Rename goal makes sure the links follow]],
  [[decisions#Menu button for every context menu]].
- Files: no change to the file format. An occurrence created before keeps what it has.
