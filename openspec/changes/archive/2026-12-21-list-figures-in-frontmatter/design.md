## Context

A list file's frontmatter is kept as raw text (`ListInfo.frontmatter`) and written back in front of
the heading by `formatListFile`. `setFrontmatterProps` in `src/store.ts` changes single top-level
lines in it (used for `icon` and `color`); every other line stays byte for byte. All list writes go
through `TaskStore.persist`, which marks the path as the plugin's own write, so the vault event that
follows does not trigger a re-read. Undo snapshots hold `ListInfo.source`, the file's text as last
read or written.

Bases reads frontmatter properties as note properties (`note.shixu_open`, or just `shixu_open`) and
shows numbers, dates and checkboxes well. Its formulas can compare a date property with `today()`,
so a clock-dependent value can be computed in the view instead of being stored. Dataview reads the
same properties; YAML dates in `YYYY-MM-DD` form become dates in both.

The user decided: figures may be outdated after hand edits (a refresh after outside edits is the
separate open change `refresh-list-figures-after-edits`); top-level tasks only; all-time progress;
a prompt on switching the toggle plus buttons; the dashboard path is asked for; names of stored
list properties are decided in the changes that add them.

## Goals / Non-Goals

**Goals:**

- A Bases or Dataview dashboard of the lists with no code and no other plugin.
- The plugin never writes a list file that it would not have written anyway, except on a confirmed
  bulk action.
- Two devices with the same tasks in a file agree on its bytes, so sync cannot ping-pong.
- With the toggle off, nothing about the plugin's behavior or the files changes.

**Non-Goals:**

- Figures that change with the clock: overdue count, days left, "done in the last 30 days".
- Keeping figures current after edits outside the plugin.
- Reading the figures back, or configurable names for them.
- Figures for memo files or goal notes.
- Names and storage of stored list properties (project flag, deadline, default date and tags).

## Decisions

1. **Figures depend only on the file's tasks.** `shixu_open`, `shixu_done`, `shixu_progress`,
   `shixu_next_due` and `shixu_last_done` are a pure function of the list's top-level tasks. The
   same task section gives the same five values on every device and every day. Overdue is a formula
   in the dashboard (`shixu_next_due < today()`).
   - *Alternative:* store `shixu_overdue` and days left. They change at midnight with no task
     change, so every device would rewrite many files each day. Rejected.
   - *Alternative:* progress as on the Statistics page (completed in the last 30 days). Also
     clock-dependent. Rejected; the README says that the two figures differ.
   - Motivated by [[lat.md/constraints#Constraints#Vault files change outside the plugin]] and
     [[lat.md/decisions#Decisions#Plain Markdown as the only data store]].
2. **Written only inside a save that happens anyway.** `formatListFile` sets the figures in the
   frontmatter when the setting is on, so they are part of the one `vault.modify` of `persist`.
   There is no second write, no timer and no write on load. This keeps "no file changes without a
   user action" from [[lat.md/decisions#Decisions#List appearance in the frontmatter]], needs no
   change to [[lat.md/decisions#Decisions#Ignore own writes when syncing]], and makes undo work
   without new code: the snapshot before the user's action holds the figures that match it
   ([[lat.md/decisions#Decisions#Undo by file snapshots]]).
   - *Alternative:* recompute and write after every re-read. A change arriving by sync would make
     the receiving device write, and a file open in the editor would be rewritten while the user
     types. Deferred to `refresh-list-figures-after-edits`.
   - *Consequence (bad):* figures are outdated after hand edits until the list's next save or
     "Update list figures". The setting's description says so.
   - *Consequence (bad):* automatic postponing, which already writes files when the day changes,
     now also changes `shixu_next_due` in those files. It adds no write.
3. **Line-level edits in a stable form.** The figures are set with `setFrontmatterProps`: an
   existing line keeps its place, missing ones are appended in a fixed order, a missing block is
   created. Values are plain YAML scalars: whole numbers, unquoted `YYYY-MM-DD` dates, and nothing
   after the colon for "no date" (`shixu_next_due:`), so the line set and the property types stay
   the same whether or not a date exists. Equal lists give equal bytes.
   - *Alternative:* remove the date lines when there is no date. The lines would come and go, move
     to the end when re-added, and Bases would lose the column type for files without it. Rejected.
   - *Alternative:* `FileManager.processFrontMatter`. Rejected for the reasons recorded in
     [[lat.md/decisions#Decisions#List appearance in the frontmatter]].
4. **Fixed names with the prefix `shixu_`.** The prefix marks properties the plugin computes and
   overwrites; it is reserved for them. Underscores, because a Bases formula reads `shixu-open` as
   a subtraction and would need `note["shixu-open"]`. The names are not configurable: the dashboard
   file and users' own bases depend on them, and a rename would leave the old lines in every file.
   - *Alternative:* configurable names as for `icon` and `color`. Rejected: those are stored values
     that may clash with another plugin's property; a prefixed, computed name does not.
5. **The plugin never reads the figures.** Counts in the view and on the Statistics page come from
   the tasks. A wrong or hand-edited figure cannot change what the plugin shows, and a file from a
   device with the toggle off is still correct for the plugin.
6. **Bulk actions change frontmatter lines only, after a confirmation.** "Update all lists" and
   "Remove from all lists" edit the figure lines in each file's text as read (`ListInfo.source`)
   and leave the rest byte for byte; they do not go through `formatListFile`, which would also
   rewrite hand-written task lines of every list
   ([[lat.md/decisions#Decisions#Read leniently, write canonically]]). Files that would not change
   are not written. The writes are marked as the plugin's own. They are outside the undo history,
   like automatic postponing.
   - This is an exception to [[lat.md/decisions#Decisions#Settings never rewrite list files]]: the
     toggle itself rewrites nothing, but the question it asks can, if the user confirms. The
     exception is recorded on that decision.
   - *Alternative:* no bulk actions; figures appear as lists are changed. The dashboard would stay
     half empty for lists that are rarely touched, and turning the feature off would leave lines
     only a search-and-replace removes. Rejected by the user.
   - *Consequence (risk):* undoing a step from before a removal restores that file with the figures
     it had then. They are correct for the restored tasks, but present although the toggle is off.
7. **Toggle off means hands off.** With the toggle off the plugin neither adds, updates nor removes
   figures; existing lines are ordinary frontmatter that is written back unchanged.
   - *Alternative:* remove the lines on the next save of each list. Files would change as a side
     effect of a setting, at unpredictable times. Rejected.
8. **The dashboard is generated once, on request, at a path the user confirms.** The `.base` file
   is the user's from then on: the plugin never overwrites or updates it. Its filter names the task
   folder at the time of creation (`file.inFolder("<folder>")` and `file.ext == "md"`), its column
   names are in the interface language. The list loader only reads Markdown files, so a base in the
   task folder is not a list.
   - *Alternative:* create it silently when the toggle is turned on. Rejected: a new file in the
     vault that the user did not ask for.

## Constraints

- **Bases syntax** (Obsidian help, "Bases syntax"): a `.base` file is YAML with `filters`,
  `formulas`, `properties` and `views`; an unprefixed name in a formula is a note property, and `-`
  is the subtraction operator. Binds the property names and [[openspec:list-figures#List dashboard]].
- **Vault files change outside the plugin**
  ([[lat.md/constraints#Constraints#Vault files change outside the plugin]]): binds
  [[openspec:list-figures#Writing the list figures]]; the figures cannot be assumed current.

## Risks / Trade-offs

- Two devices change the same list while offline → both changed the same frontmatter lines.
  Obsidian Sync may merge them to a number that fits neither; the next save of the list on any
  device corrects it. Git may leave conflict markers in the frontmatter, which then is not valid
  YAML until resolved (icon and color from the frontmatter are not shown meanwhile). The README
  names this under the setting.
- A device with the toggle off (settings not synced) saves a list → its figures are outdated until
  a device with the toggle on saves it. No ping-pong: a device writes only on a user's change.
- Two plugin versions with different figure definitions → each writes its own values on its own
  saves; no writes without a user's change.
- The Bases core plugin is off or Obsidian is older than 1.9 → the created file does not open as a
  dashboard. The plugin still creates it; the README states the requirement.
- Users expect current figures after hand edits → description of the setting, the command, and the
  open change `refresh-list-figures-after-edits`.

## Open Questions

- The exact view keys for sorting the cards by next due date are not in the Bases help; check them
  in a real Obsidian when building the dashboard file, and leave the sort out if unsupported.
