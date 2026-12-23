## Why

Every task is typed from scratch. A task the user needs again, with all its subtasks (packing for a
trip, publishing a release), has to be rebuilt by hand; only repeating tasks copy themselves. The
task menu has no "Duplicate".

This is the first step of the "templates for tasks and lists" idea and stands on its own.

## What Changes

- The task menu gets "Duplicate", after "Move to list". It is offered for open, completed and failed
  tasks, for subtasks, and on phones through the long-press menu.
- The copy is inserted right after the task (for a subtask: under the same parent) and a notice
  reads "Task duplicated".
- The copy keeps the title, tags, note, start date, date, deadline, time, repeat rule, priority, shelf
  mark, day order, estimate, blockers, people waited for, goals, links and the subtasks with their
  nesting, notes and attributes.
- The copy and its subtasks are open: no completion date, no block id, postponed count 0, no time
  spent, and a created date as for a new task (today, if "Set creation date on new tasks" is on).
- A command "Duplicate selected task" does the same for the selected task or the ticked tasks.
- Batch mode: a "Duplicate" button in the batch bar and "Duplicate" in the menu of a selection give
  every selected task a copy right after it, in one undo step; the notice reads "Duplicated N
  tasks" and batch mode stays on with the originals selected. A selected subtask of a selected task is copied with its parent only.
- Undo removes the copy (or all copies of a batch) in one step.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-operations`: new requirement "Duplicating tasks"; "Batch actions" offers "Duplicate".
- `task-operations`: "Batch actions on subtasks" names duplicating with moving and deleting.
- `task-rows`: "Task menu" and "Task menu of a batch selection" offer "Duplicate".
- `commands`: "Commands and their ids", "Selected task commands" and "Task commands in batch mode"
  gain "Duplicate selected task" (`task-duplicate`).

## Impact

- Requirements: adds `[[openspec:task-operations#Duplicating tasks]]`; modifies
  `[[openspec:task-operations#Batch actions]]`, `[[openspec:task-rows#Task menu]]` and
  `[[openspec:task-rows#Task menu of a batch selection]]`.
- lat.md sections to update: `[[task-lifecycle#Creating a task]]` (a new subsection for
  duplicating), `[[task-lifecycle#Batch actions]]`, `[[task-lifecycle#Batch actions#Task menu of a
  selection]]`, `[[view#Task row]]`.
- Decisions and constraints that bind the area:
  - `[[decisions#Task identity from content]]`: a copy has the same list, title, date and status
    as its original; see design.md.
  - `[[decisions#Next occurrence as a new copy]]`: its duplicate check also sees a duplicated
    repeating task; see design.md.
  - `[[decisions#Undo by file snapshots]]`: a duplicate changes list content only, so it is an
    ordinary undo step.
  - `[[decisions#Plain Markdown as the only data store]]`, `[[decisions#Read leniently, write
    canonically]]`: the copy is written as ordinary task lines; no new syntax.
  - `[[constraints#Touch devices and small screens]]`: the batch bar wraps, and the menu entry is
    reached by long-press.
- Code (in `packages/plugin/`): `src/store.ts` (`duplicateTasks`, `copyForDuplicate`, next to the
  clipboard's `copyForClipboard`), `src/view/task/actions.ts` (`duplicateTask`, `batchDuplicate`),
  `src/view/task/row.ts` (menu items), `src/view/header/BatchBar.svelte` (button),
  `src/commands.ts` (command), `src/features/history/describe.ts` (activity log), `src/icons.ts` (`copy-plus`),
  `src/locales/*.json`.
- Tests: `test/ui/task-operations.test.ts`, `test/ui/task-rows.test.ts`, `test/ui/commands.test.ts`.
