## Context

Every undoable action in `TaskStore` calls `pushUndo(label, lists)` before it changes the lists, so
there is one place that knows each change and its label. Automatic postponing
(`applyAutoPostpone`), list creation, renaming and deletion, and `undo` itself do not pass through
it. Undo restores whole files from snapshots in memory; nothing about a change survives a restart.
The change `recently-deleted-tasks` adds a Markdown file in the plugin folder, read on demand
through `app.vault.adapter`.

## Goals / Non-Goals

**Goals:**

- The user can see what the plugin changed, including what it changed on its own.
- The changes users most often regret a day later (dates, status, list) can be reverted after a
  restart without touching anything else in the file.
- The log is readable without the plugin and can be shared by devices with different interface
  languages.

**Non-Goals:**

- Logging changes made outside the plugin.
- Reverting edits, reorders, additions, deletions (use "Recently deleted") and list changes.
- Undo that survives a restart (deferred change `persistent-undo`).
- Statistics from the log; "This week's log" in "Statistics" keeps reading completion dates from
  the list files.

## Decisions

1. **The log is a Markdown file like the deleted tasks file.** Same default location (the plugin
   folder), same kind of path setting, same reading on demand through the adapter, same rule that
   expired entries are removed only with the next write.
   - motivated_by [[decisions#Plain Markdown as the only data store]] and the decisions of
     `recently-deleted-tasks`.
   - *Rejected:* `data.json` and a per-device database, for the reasons given there. A log is
     written far more often than the deleted tasks file, which makes `data.json` worse still.
2. **Lines use fixed English words and inline fields; the section translates.** The file is the
   same whatever the interface language, so devices that share it agree, and switching the
   language does not leave old entries in the other language. The fields carry the values
   "Revert" needs, so no second, hidden record exists.
   - motivated_by [[constraints#Inline field syntax]].
   - *Rejected:* localized sentences in the file. Not parsable across languages.
   - *Rejected:* a sentence for people plus a JSON record for the plugin. Two things to keep in step.
3. **Entries are appended; days and lines are in time order.** Appending merges best when two
   devices write the same file. The section reverses the order for display.
4. **Logging hooks into `pushUndo` and four other places.** An action names the kind of change and
   its tasks when it adds its undo step; `pushUndo` compares the tasks before and after the change
   and logs the values. Actions with values of their own (a completion's next occurrence, the number
   of a list's tasks) log by hand. Auto-postpone, list operations, undo and revert log directly. A
   test reads the store's source and fails for an operation that adds an undo step and logs nothing.
5. **"Revert" is a narrow set of inverse operations with a guard.** Only date (with the postponed
   count), status and list are reverted, each by an existing store operation. A task is touched
   only when it is found by list and title and still has the logged value after the change.
   - -contradicts [[decisions#Undo by file snapshots]], which rejected inverse operations: for undo
     that still holds. Revert is a separate, smaller feature, because snapshots cannot be kept
     across restarts safely (see `persistent-undo`).
   - motivated_by [[decisions#Task identity from content]]: list and title are the only identity
     that survives a restart.
   - *Rejected:* reverting every kind of entry. Edits and reorders have no safe inverse once the
     file has changed.
   - *Consequence (bad):* a task that was renamed or moved since cannot be reverted, and with two
     tasks of the same title in a list the first matching one is taken.
6. **"Revert" is offered by kind and checked on click.** Checking every visible entry against the
   lists on each render would cost time for no gain; the notice says what could not be reverted.
7. **Completing a repeating task is not revertible.** It also created the next occurrence
   ([[decisions#Next occurrence as a new copy]]); reverting would have to find and delete that copy.
8. **Reverting auto-postpone turns the setting off, after asking.**
   - motivated_by [[decisions#Auto-postpone overdue tasks]]: with the setting on, the reverted
     tasks are overdue and would be postponed again when the view opens.
   - *Rejected:* remembering reverted tasks so auto-postpone skips them. Hidden per-task state that
     a task line cannot express.
9. **The log never blocks a change.** A failed write of the log is ignored after one notice per
   session.

## Constraints

- [[constraints#Vault files change outside the plugin]] binds "Activity section" and "Reverting a
  logged change": the log and the lists may both have changed since an entry was written.
- The plugin folder is removed on uninstall and only partly synced by Obsidian Sync (as recorded
  for `recently-deleted-tasks`); this binds "Activity log file".

## Risks / Trade-offs

- A very active user writes the file on every change. Each write re-reads and rewrites the whole
  file; with "∞" it grows without limit. Mitigation if needed: one file per month.
- Titles with a double quote or a closing bracket need escaping in the file; the codec has to
  round-trip them.
- The log makes the titles of deleted tasks outlive "Delete forever" until they expire. The
  description of "Keep activity log" says so.

## Open Questions

- Should "Delete forever" and "Empty" also blank the titles of those tasks in the log?
- Should the default period of the log differ from that of deleted tasks?
- Should a day in "Activity" offer "Copy" as the reports do?
