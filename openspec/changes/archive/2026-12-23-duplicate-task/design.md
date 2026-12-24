## Context

The store already makes two kinds of copies: the next occurrence of a repeating task
(`spawnNextRepeatIfNeeded`) and the parent copy of "Move to new task" (`moveToNewTask`). Both drop
the block id and set the created date as for a new task. "Duplicate" is a third copy with its own
rules about what is kept.

## Decisions

### A duplicate is the same task, open again

The copy keeps everything the user typed (title, tags, note, start date, date, deadline, time,
repeat rule, priority, shelf mark, day order, estimate, blockers, people waited for, goals, links,
subtasks with their own attributes) and drops everything that records what happened to the
original: status, completion date, postponed count, time spent, created date and block id.

- Rejected: resetting the subtasks' dates as the next occurrence does. There the dates belong to the
  finished occurrence; a duplicate is made of a plan the user still wants as it is.
- Rejected: dropping the repeat rule. Decided by the user: a duplicate of a repeating task repeats.
- Rejected: a "(copy)" suffix in the title. The user would have to remove it almost every time.
- motivated_by:: `[[data-model#Task]]`
- The block id must go because `[[List#^id]]` links need it to be unique in the file, as in
  `[[openspec:task-file-format#Block ids at the end of task lines]]`.

### The copy sits right after its original

A top-level copy is inserted after the original in the file, a subtask's copy after it under the
same parent. The day order value is copied, so both sit together in a manually sorted day as well.

- Rejected: appending to the end of the list, as "Move to list" does: the copy would be out of
  sight in a long list.

### Identical twins and task identity

A fresh copy of an open task has the same list, title, date and status as its original, which is
what `[[decisions#Task identity from content]]` matches on. On a re-read the first of the two lines
in file order keeps the first id, so the original keeps its identity and the copy gets a new one
while they are still identical. The effect: if the copy is open in the drawer or expanded when the
file changes outside the plugin, the drawer closes or the row collapses. The plugin's own save does
not re-read, so this does not happen right after duplicating.

- Accepted as is; no change to the identity rule.

### Duplicated repeating tasks share the duplicate check

`[[decisions#Next occurrence as a new copy]]` creates no next occurrence when an open sibling with
the same title, date and rule exists. With an unchanged duplicate, completing the original creates
no next occurrence while its twin is open; completing the twin then creates one. The two series
stay merged until the user changes the title, date or rule of one of them. Accepted: two identical
repeating tasks on the same day are one series to the plugin.

### Built on the clipboard's copy, not on paste

`copyForDuplicate` sits next to the clipboard's `copyForClipboard` and copies links the same way;
`duplicateTasks` uses the store's `outermostHits` for "a selected subtask goes with its parent",
like the other batch operations. It does not go through `pasteTasks`, which places all tasks after
one anchor; a duplicate has one anchor per task. The command reuses the task command table, so it
works on the selected task and on the ticked tasks without code of its own.

## Constraints

- `[[constraints#Vault files change outside the plugin]]` binds the identity behavior above.
- `[[constraints#Touch devices and small screens]]` binds where "Duplicate" is reachable on phones:
  long-press menu and the wrapping batch bar; no hover-only control.

## Risks

- One more button in the batch bar, which on phones already wraps to several rows.
