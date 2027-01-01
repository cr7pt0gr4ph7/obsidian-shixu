## Context

`TaskStore.remove` and `batchDelete` in `packages/shared/task-store/src/store.ts` push an undo step (a snapshot of the affected
list files), remove the tasks from the in-memory lists and save the files. The undo stack lives in
memory and holds 30 steps. Nothing else remembers a deleted task. Lists are all Markdown files in
the task folder (`listFiles`), read through Obsidian's vault API, which does not index hidden
folders such as `.obsidian`.

## Goals / Non-Goals

**Goals:**

- A task deleted in the plugin can be restored days later, after a restart, without touching the
  rest of its list file.
- The kept tasks are readable without the plugin, and the user decides where they are kept and for
  how long.
- No list file is written differently than today.

**Non-Goals:**

- Keeping tasks that were removed in the editor, by another plugin or by sync.
- Keeping the tasks of a deleted list (deferred change `keep-tasks-of-deleted-lists`).
- An activity log (change `activity-log`) and undo that survives a restart (deferred change
  `persistent-undo`).
- Restoring a task to its former position in the list.
- Batch selection in "Recently deleted".

## Decisions

1. **Deleted tasks in a Markdown file, by default in the plugin folder.** One file holds all
   entries; its path is a setting, with `deleted-tasks.md` in the plugin's own folder
   (`this.manifest.dir`) as the default. The default keeps deleted tasks out of search, the graph,
   and queries of other plugins, and creates no file among the user's notes without being asked.
   A user who wants the file synced or visible sets a vault path.
   - motivated_by [[decisions#Plain Markdown as the only data store]]: the data stays Markdown that
     can be read and edited without the plugin.
   - It amends that decision's sentence "The only other state is `data.json`": the plugin folder
     now also holds the deleted tasks file (and nothing else).
   - *Rejected:* `data.json`. Every deletion would rewrite the settings file, and on synced vaults a
     stale device could overwrite settings.
   - *Rejected:* a per-device database (IndexedDB, localStorage). Not readable, not portable.
   - *Rejected:* a file in the task folder by default. It would appear among the user's notes and
     in sync history on every installation, and need the exclusion from the lists in every vault.
   - *Consequence (bad):* the default file is per device under Obsidian Sync, is removed when the
     plugin is uninstalled, and cannot be opened in Obsidian's editor. The setting's description
     says so.
2. **Entries hold the task's lines verbatim in a fenced code block.** Heading with the time, a
   `list::` line, an optional `parent::` line, then the lines as the list file codec writes them.
   Restoring parses the block with the normal parser, so every field survives without a second
   format. Inside a code block the lines are no tasks for the Tasks plugin, Dataview or Obsidian's
   task counts when the file lies in the vault.
   - motivated_by [[decisions#Tasks plugin emoji syntax with inline fields]] and
     [[constraints#Inline field syntax]] (the `list::` and `parent::` lines).
   - *Rejected:* task lines with extra fields (`[deleted::…]`). Deleted open tasks would show up as
     open tasks in other plugins.
3. **Read on demand, through the adapter.** The file is read with `app.vault.adapter` whenever the
   section is shown and immediately before each change, and written back whole. No copy is kept in
   memory, so edits by the user or a sync tool are never overwritten by stale state, and the same
   code works for hidden and vault paths. The sidebar badge is refreshed after the view's own
   changes and when the lists are re-read.
   - motivated_by [[constraints#Vault files change outside the plugin]].
   - For a path inside the task or memo folder the write is marked as the plugin's own
     ([[decisions#Ignore own writes when syncing]]).
4. **Expired entries are hidden at once and removed with the next write.** The plugin never writes
   the file only to prune it, so opening the view changes no file.
   - motivated_by the rule recorded in [[decisions#List appearance in the frontmatter]]: no file
     changes without a user action.
5. **Undo changes the deleted tasks file by entry, not by snapshot.** The undo step of a deletion
   remembers the entries it added and removes them if they are still there; the undo step of a
   restore puts the entry back. A snapshot of the whole file would bring back entries the user has
   since removed with "Delete forever" or "Empty".
   - motivated_by [[decisions#Undo by file snapshots]]: list files are still restored by snapshot;
     only this file is handled by entry.
6. **Restore appends at the end of the list.** The entry stores the list name and, for a subtask,
   the parent's title; no position.
   - motivated_by [[decisions#Task identity from content]] and
     [[decisions#Text outside tasks stays in place]]: there are no stored ids, and positions are
     meaningless once the file has changed. This matches where a moved task goes.
7. **A missing list is created again on "Restore".** The user sees it in the notice and can move
   the task; "Restore to list" picks another list up front.
   - *Rejected:* always asking for a list. It adds a dialog to the common case.
8. **Keeping is written before deleting.** The entry is added first, then the task is removed from
   its list. If the entry cannot be written the deletion still happens, with a warning, because
   undo still covers it in the running session.

## Constraints

- [[constraints#Vault files change outside the plugin]] binds "Deleted tasks file changed outside
  the plugin": every read may find a different file.
- Obsidian removes a plugin's folder on uninstall and Obsidian Sync syncs only fixed files of it
  (source: Obsidian plugin and Sync behavior). This binds "Deleted tasks file" and the description
  in "History settings".
- [[constraints#Touch devices and small screens]] binds "Recently deleted on phones".

## Risks / Trade-offs

- Two devices that share the file and restore the same task before syncing end up with the task
  twice. Accepted; the user deletes one.
- A restored open task with a past date is moved to today by auto-postpone the next time the view
  opens. Accepted; it is what happens to any overdue task.
- With "∞" the file grows without limit. The section shows all entries; if this gets slow, rows
  below the first screen are mounted after the first paint, as in the list boards.
- A user who deletes a sensitive task may expect it to be gone. The notice stays "Deleted"; the
  settings description and the empty message of the section name the retention period.

## Open Questions

- Should the first deletion after the update tell the user once that deleted tasks are now kept?
