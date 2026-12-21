---
status: deferred
---

> Recorded on 2026-12-21 from the fleshing out of feature idea 62 ("Swipe actions
> and a bottom bar on phones"). Not scheduled. It builds on the swipe actions change, in which a left
> swipe reveals a tray that holds only `⋯`.

## Why

In the first version of swipe actions, swiping a task row to the left reveals a tray with a single
`⋯` button that opens the task menu. Rescheduling or deleting then still takes a swipe, a tap on `⋯`
and a tap in the menu. Phone task apps show the most used actions in the tray itself.

## What Changes

- The tray revealed by a left swipe shows "Tomorrow", "Date…" and "Delete" before `⋯`:

  ```
  ┌──────────────────────────────────┐
  │ Buy mi ┃ Tomorrow │ Date… │ 🗑 │ ⋯ │
  └──────────────────────────────────┘
  ```

- "Tomorrow" moves the task to tomorrow, like "Move to tomorrow" in the task menu.
- "Date…" opens the date picker for the task. In "My day" and "My week", for top-level tasks, the
  entry is "Shelve" (or "Unshelve" for a shelved task) instead.
- "Delete" deletes the task.
- Each action closes the tray and shows the notice with "Undo" that the swipe actions change
  introduces for undoable actions on touch devices.
- On a subtask the tray shows "Tomorrow", "Date…", "Delete" and `⋯`; never "Shelve".
- In rows too narrow for four buttons the tray shows icons without labels.

## Open decisions

- Whether the user can choose the tray's entries in the settings, or they are fixed.
- Whether a long left swipe (most of the row's width) runs the first entry at once.
- Whether "In progress" (from the in-progress status change) belongs in the tray.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mobile`: the swipe actions requirement added by the swipe actions change gains the tray entries.

## Impact

- Requirements: modifies the swipe requirement of `mobile` (name set by the swipe actions change);
  uses [[openspec:task-rows#Task menu]], [[openspec:task-operations#Shelving tasks]] and
  [[openspec:task-operations#Undo]] unchanged.
- lat.md: [[view#Phone layout]], [[view#Task row]].
- Decisions: [[decisions#Menu button for every context menu]] (every tray entry is also in the menu
  that `⋯` opens, so the tray stays a shortcut); [[decisions#Cheap setup per task row]] (the tray is
  built when it is revealed, not per row); [[decisions#Two-row task rows by row width]] (narrow rows).
- Code: the swipe module and tray added by the swipe actions change, `src/view/task/row.ts`.
- Verification: with synthetic touch events in tests and in Obsidian for Linux; the feel of the
  gesture only on a device.
