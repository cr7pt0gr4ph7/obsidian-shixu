## Why

Every open task looks equally doable. Two common situations have no place: "I can't do B before A
is done" and "I asked Alice; now I wait". Such tasks crowd "My day" and the lists, get postponed
day after day although nothing can be done about them, and nothing tells the user when the way is
free again or who has kept them waiting the longest.

## What Changes

**Blocked tasks**

- A task can name the tasks it is blocked by. The blocker carries an Obsidian block id (`^inv1`);
  the blocked task links to it: `[blockedBy::[[Work#^inv1]], [[Home#^key]]]`, or
  `⛔[[Work#^inv1]] ⛔[[Home#^key]]` with "Use emoji shorthands" on. Both forms are always read.
- "Blocked by…" in the task menu and a "Blocked by" row in the detail drawer pick a blocker with a
  suggestion input (open top-level tasks, the same list first). A blocker without a block id gets
  one. Subtasks can be blocked; the picker does not offer them as blockers.
- A task is blocked while one of its blockers is open. Blockers may be in another list or in any
  note of the vault. A completed, failed, deleted or missing blocker does not block.
- Blocked rows show a lock with the blockers' titles. The drawer lists the blockers as chips that
  open them, and on a blocker the tasks it blocks.
- Completing, failing or deleting the last open blocker shows the notice "B is now unblocked".
- Deleting a blocker removes the links to it; moving it to another list keeps them working; the
  next occurrence of a repeating task starts without blockers.

**Waiting for people**

- A task can wait for one or more people: `[waiting::[[Alice]], Bob] [since::2026-12-10]`, each a
  wikilink to the person's note or a plain name. A wikilink makes the task show up in the backlinks
  of the person's note.
- "Waiting for…" in the task menu and a "Waiting for" row in the drawer add people with a
  suggestion input (people already used, then notes) and set the since date to today.
- Waiting rows show an hourglass with the people and the days waited ("Alice · 9 d").
- A new sidebar section "Waiting for" under Tasks lists the waiting tasks in one card per person
  ("Alice · 3 tasks · oldest 9 days"), the longest waiting first. On phones the cards stack.
- "Follow up" (Today, Tomorrow, Next week) sets a date without touching the since date or the
  postponed count; "Answer received" ends the waiting.

**Actionable tasks**

- A task is actionable when it is open, not blocked and not waiting. A quick filter "Actionable" on
  the list boards and a toggle "Actionable" in the matrix filters hide the rest.
- The "My day" badge counts actionable tasks only. The board still shows blocked and waiting tasks
  with their marks.
- Auto-postpone leaves blocked and waiting tasks on their date, as it does with shelved tasks.
- Statistics and reports are unchanged: blocked and waiting tasks are open tasks.

**Settings**

- Three more names on the "Field names" page: blocked-by, waiting and since.

Not part of this change: the Tasks plugin's own dependency syntax (`🆔 abc123`, `⛔ abc123`) stays
part of the title as today and is not converted; a "Blocked and waiting" card in "My day"; picking
a task in an ordinary note as a blocker in the dialog (such a link is written by hand).

## Capabilities

### New Capabilities

- `task-dependencies`: the blocked-by links in a task line, which tasks are blocked and which are
  actionable, choosing blockers, the lock mark, the drawer rows, the unblocked notice, and what
  happens to links when blockers are deleted, moved or repeated.
- `waiting-for`: the waiting and since fields, people, marking a task as waiting, "Follow up" and
  "Answer received", the row mark, the drawer row and the "Waiting for" board.

### Modified Capabilities

- `task-operations`: auto-postpone also leaves blocked and waiting tasks alone.
- `task-rows`: the task menu gets "Blocked by…", "Waiting for…", "Follow up" and "Answer received".
- `list-boards`: the quick filter "Actionable".
- `matrix-board`: the filter toggle "Actionable".
- `sidebar`: the entry "Waiting for" with its count; "My day" counts actionable tasks.
- `main-view`: the section "Waiting for".

## Impact

- Requirements added: [[openspec:task-dependencies#Blocked-by links in a task line]],
  [[openspec:task-dependencies#Writing blocked-by links]],
  [[openspec:task-dependencies#Blocked-by field name]],
  [[openspec:task-dependencies#Blockers and blocked tasks]],
  [[openspec:task-dependencies#Actionable tasks]], [[openspec:task-dependencies#Choosing blockers]],
  [[openspec:task-dependencies#Blockers in the detail drawer]],
  [[openspec:task-dependencies#Lock mark on blocked rows]],
  [[openspec:task-dependencies#Notice when a task is unblocked]],
  [[openspec:task-dependencies#Blockers when tasks are deleted, moved or repeated]],
  [[openspec:waiting-for#Waiting fields in a task line]], [[openspec:waiting-for#Waiting field names]],
  [[openspec:waiting-for#People]], [[openspec:waiting-for#Marking a task as waiting]],
  [[openspec:waiting-for#Follow up and answer received]],
  [[openspec:waiting-for#Waiting in the detail drawer]], [[openspec:waiting-for#Waiting mark on rows]],
  [[openspec:waiting-for#Waiting for board]], [[openspec:waiting-for#Waiting for board on phones]],
  [[openspec:matrix-board#Actionable filter in the matrix]].
- Requirements modified: [[openspec:task-operations#Automatic postponing of overdue tasks]],
  [[openspec:task-rows#Task menu]], [[openspec:list-boards#Quick filters]],
  [[openspec:sidebar#Section entries and counts]], [[openspec:sidebar#Section counts]],
  [[openspec:main-view#Sections]].
- Requirements that stay as they are and that the new fields follow:
  [[openspec:task-file-format#Writing task lines]],
  [[openspec:task-file-format#Block ids at the end of task lines]],
  [[openspec:task-file-format#Configurable field names]],
  [[openspec:task-file-format#Field values and renaming]],
  [[openspec:settings#Markdown field settings]], [[openspec:settings#Initial field names]],
  [[openspec:task-operations#Next occurrence of repeating tasks]],
  [[openspec:task-operations#Deleting tasks]], [[openspec:task-operations#Undo]].
- Decisions and constraints that bind the area:
  - [[constraints#Tasks plugin task format]] (strength "should"): this change departs from it. The
    Tasks plugin writes dependencies as `🆔 id` and `⛔ id`; here `⛔` is followed by a link, which
    the Tasks plugin does not read. See the design.
  - [[constraints#Inline field syntax]]: the three new field names obey it.
  - [[decisions#Tasks plugin emoji syntax with inline fields]] and
    [[decisions#Read leniently, write canonically]]: both forms are read, one is written.
  - [[decisions#Task identity from content]]: it rejected an id in every task line. Here a block id
    is written only on a task the user picks as a blocker.
  - [[decisions#Configurable field names]] and
    [[decisions#Configured field names shadow built-in names]]: apply to the new names.
  - [[decisions#Auto-postpone overdue tasks]] and [[decisions#Shelving keeps the date]]: blocked
    and waiting tasks join the shelved ones as exceptions.
  - [[decisions#Undo by file snapshots]]: a dependency across lists is one undo step over two files.
  - [[decisions#Count top-level tasks in statistics]]: the "Waiting for" count includes subtasks, a
    deliberate exception explained in the design.
  - [[decisions#Cheap setup per task row]]: the blocked state comes from one index per change of
    the lists, not from a lookup per row.
  - [[decisions#Menu button for every context menu]]: the new menu entries are in the task menu,
    which already has its `⋯` button.
  - [[constraints#Vault files change outside the plugin]]: blockers in other notes change without
    the plugin; their state follows Obsidian's metadata cache.
- lat.md sections touched: [[data-model]] (new sections for blockers, waiting and actionable
  tasks, and the field names), [[task-lifecycle#Rescheduling#Auto-postpone]], [[view#Task row]],
  [[view#Sidebar]], [[view#Filters]], a new section for the "Waiting for" board in `view.md`,
  [[settings]], and new decisions in `decisions.md`.
- Code: `parseTaskLine` and `serializeTask` in `src/store.ts`, the field names in
  `src/settings.ts` and the settings page, a new module for the dependency index and the
  actionable check, `TaskStore` (complete, fail, delete, move, next occurrence, auto-postpone), the
  task menu, `TaskRow`, `TaskDetail`, a suggestion input for tasks and one for people, a new board
  component and section, the quick filters, the matrix filters, the sidebar counts, English and
  Chinese texts, styles.
- New settings: the field names `blockedBy`, `waiting` and `since`. List files change only where
  the user creates a dependency or marks a task as waiting.
- Related ideas worked out elsewhere: more statuses (a blocker counts as open in every status that
  is neither completed nor failed), "What now?" (should use "Actionable tasks"), opening tasks from
  links (the chips should use it).
