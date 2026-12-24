---
status: deferred
---
> **Deferred.** Recorded while task statuses and kanban columns (`task-statuses`, `kanban-columns`) were
> designed, on 2026-12-22. A rough proposal, not scheduled; do not implement before the user picks it up.

## Why

The plugin changes a task line only where the user acts on it. Lines written by hand, by other
plugins or by older versions can therefore disagree with what the plugin would write: a task with a
`[waiting::…]` field but without the "Waiting" status, a box of a deleted status, field names that
were renamed since. Today the only fix is to edit each line.

## What Changes

- A command and a button in the settings, "Clean up task data…", that checks every list file.
- It opens a preview of what it would change: per rule the number of lines, and per file the lines
  before and after. Rules and single lines can be left out. Nothing is written before "Apply".
- First rules: give tasks with a waiting field the "Waiting" status (and the other way round, take
  the status off tasks without people, if the user wants that); rewrite one box as another.
- Applying is one undo step.

## Open Questions

- Which further rules: old field names, emoji or field form, `[X]` as `[x]`?
- Does it cover task lines in notes outside the task folder?
- How large can one undo step be ([[decisions#Undo by file snapshots]] keeps file snapshots)?

## Capabilities

### New Capabilities

- `vault-data-cleanup`: the rules, the preview and applying it.

## Impact

- Decisions that bind the area: [[decisions#Settings never rewrite list files]] (this is a user
  action, not a setting), [[decisions#Read leniently, write canonically]],
  [[decisions#Undo by file snapshots]], [[constraints#Vault files change outside the plugin]].
- Code: a new module for the rules, a preview dialog, `TaskStore`.
- Users' files: only the lines the user confirms.
