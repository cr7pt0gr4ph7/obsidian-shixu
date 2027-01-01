---
status: deferred
---
## Why

Deleting a list moves its file to the trash chosen in Obsidian's settings. With the system trash or
"permanently delete" the tasks cannot be brought back from inside Obsidian, and even with the
vault's `.trash` folder only the whole file can be recovered, by hand. "Recently deleted" (change
`recently-deleted-tasks`) keeps single deleted tasks but leaves the tasks of a deleted list out.

Deferred: the user decided to ship "Recently deleted" for single tasks first and to leave deleted
lists to Obsidian's trash for now.

## What Changes

- When the user deletes a list, its tasks are also added to the deleted tasks file, one entry per
  top-level task, before the file goes to Obsidian's trash.
- In "Recently deleted" these tasks are grouped under the name of the deleted list, with "Restore
  list" (creates the list again with all of its kept tasks, in their order) next to restoring
  single tasks.
- The confirmation dialog of "Delete list" says that the tasks are kept in "Recently deleted" for
  the retention period.
- With "Keep deleted tasks" set to "Off", deleting a list works as today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `recently-deleted`: "Keeping deleted tasks" also covers the tasks of a deleted list; the section
  groups them by list and offers "Restore list".
- `task-lists`: "Deleting lists" keeps the tasks and changes the dialog's text.

## Impact

- Depends on the change `recently-deleted-tasks`.
- Code: `deleteList` in `packages/shared/task-store/src/store.ts`, the deleted tasks file module and the section component.
- Open points to settle before this is taken up:
  - A user who set Obsidian to delete files permanently would still get a copy of the tasks. This
    has to be weighed against [[constraints#Trash follows Obsidian]], which
    constrains [[openspec:task-lists#Deleting lists]].
  - Whether the list's frontmatter, preamble and text outside tasks are kept too
    ([[decisions#Text outside tasks stays in place]]); the entry format holds only task lines.
  - Whether the list's color, icon, order position and pin come back with "Restore list".
- lat.md sections to update: [[data-model#List]], [[task-lifecycle#Deleting a task]],
  [[view#Section]].
