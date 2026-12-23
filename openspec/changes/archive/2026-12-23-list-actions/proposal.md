## Why

What can be done with a list was hard to find or hard to take back. A list's own page had
no list menu, deleting a list could only be repaired from the system's trash, and a list's defaults were
hidden in a dialog called "List appearance". The sidebar could
not be used by keyboard at all. After a list was renamed, "Revert" and restoring a deleted task looked
for the list's old name.

## What Changes

- **List menu on the list's page.** `⋯` beside the title and a right-click on the title open the list's
  menu. On phones and in narrow views its entries are in the header's `⋯` menu.
- **Deleting a list can be undone.** Undo brings back the file and the list's color, icon, place in the
  order, pin and the other settings that named it. If another list took the name, the list comes back
  as "Name 2". Undo lasts for the session; the file still goes to the trash.
- **A failed undo keeps its step.** If a file cannot be written, a notice says so and undo stays possible.
- **List details.** The dialog "List appearance" is now called "List details". "Edit defaults" in the
  list menu opens it at the defaults for new tasks.
- **A specific date as default date.** Besides "Today", "Tomorrow" and so on, the default date can be a
  calendar date. Once it has passed, new tasks start without a date and the dialog says so.
- **Sidebar by keyboard.** Tab, `↑` and `↓` reach every visible entry; Enter opens it, Space expands or
  collapses it.
- **Renamed lists are followed.** "Revert" in "Activity" and restoring in "Recently deleted" use the
  list's present name, also after several renames.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-lists`: new requirement "Undoing a list deletion"; the list menu, deleting, renaming the open
  list, the list dialog and the default date.
- `task-operations`: list deletions are undo steps; an undo that cannot be written.
- `contexts`: the dialog's new name in "Context color and icon".
- `sidebar`: new requirement "Sidebar by keyboard".
- `main-view`, `mobile`: the list menu in the header.
- `settings`, `list-boards`: the dialog's new name and the default date.
- `activity-log`, `recently-deleted`: lists renamed since. Both capabilities are still open changes, so
  their specs are edited there; the deltas here repeat the changed requirements.

## Impact

- lat.md: [[decisions#Deleting a list is an undo step with its settings]],
  [[decisions#A passed default date is not used]],
  [[decisions#Sidebar entries are focusable rows]],
  [[decisions#Renames are followed, not rewritten]] and
  [[decisions#Menu button for every context menu]].
- Data: `default-date` in a list file may be
  a date (`YYYY-MM-DD`). Values written before keep working.
- Not part of it: the deferred change `keep-tasks-of-deleted-lists`, which would keep the tasks of a
  deleted list in "Recently deleted".
