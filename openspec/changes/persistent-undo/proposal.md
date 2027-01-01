---
status: deferred
---
## Why

The undo history lives in memory. After Obsidian restarts, the plugin is reloaded or the app is
closed on a phone, the last changes can no longer be undone, although the user may notice a
mistake only then.

Deferred: the user decided against it for now. An undo step is a snapshot of whole list files, and
after a restart the files have often changed through sync or the editor; writing an old snapshot
back would silently discard those changes. "Recently deleted" (change `recently-deleted-tasks`) and
"Revert" in the activity log (change `activity-log`) cover the cases that matter most.

## What Changes

- The undo history (up to 30 steps) is kept on the device and is available again after a restart.
- A step is only offered while every file it would restore still has exactly the content the
  plugin last wrote in that step. If a file was changed since, by the editor, another device or a
  sync tool, the step and all older steps are dropped, and the "Undo" button is hidden.
- The history is not synced between devices.
- "Undo" after a restart names the step and its time in the notice.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-operations`: "Undo" keeps the history across restarts and adds the check that the files
  are unchanged; "Undo access and scope" names the time of a step from an earlier session.

## Impact

- Code: the undo stack in `packages/shared/task-store/src/store.ts`, and a per-device store for the snapshots.
- Open points to settle before this is taken up:
  - Where the snapshots are kept. They are full copies of list files, so `data.json` is unsuitable
    (size, and it syncs); a per-device store is a second kind of state besides Markdown files and
    settings, which [[decisions#Plain Markdown as the only data store]] rules out today.
  - Whether the unchanged-files check should also apply within a session: today undoing a step
    after an outside edit of the same file discards that edit
    ([[decisions#Undo by file snapshots]], [[constraints#Vault files change outside the plugin]]).
  - How often a step would actually be available on vaults that sync.
- Requirements modified: [[openspec:task-operations#Undo]],
  [[openspec:task-operations#Undo access and scope]].
- lat.md sections to update: [[task-lifecycle#Undo]], [[decisions#Undo by file snapshots]],
  [[architecture#Task store]].
