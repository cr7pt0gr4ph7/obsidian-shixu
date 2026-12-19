## Why

Often a whole list serves a goal: the list "Website relaunch" is a project, and the goal "Ship
version 2" spans it and two other lists. Linking every task of the list by hand is tedious and easy
to forget for new tasks. This change lets a list name its goals once. It is the bridge between goals
and the "Project header for a list" idea, and builds on `2026-12-19-goals-storage-and-linking`,
`2026-12-19-goals-section` and `2026-12-19-goal-filter-and-batch`.

## What Changes

- A list file can name goals in its frontmatter, `goal: "[[Ship v2]]"` or a list of links. Every
  top-level task of the list then counts for those goals, in addition to the goals the task names
  itself.
- The list's dialog ("Icon & color" today; the "Details" dialog once the project header exists) gets
  a "Goals" input like the drawer's.
- A goal card names its linked lists; clicking one opens the list.
- The goal filter includes the tasks of linked lists. Their rows show no chip for the list's goal.
- Settings: the name of the list goal property under "Markdown fields".

How goals and projects differ for the user: a project is one list, finished by emptying it, with its
deadline and bar at the top of the list. A goal is an outcome across lists with a period, shown in
"Goals". A project list linked to a goal contributes its tasks to the goal; the goal never changes
the list.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-lists`: new requirements "Goals of a list" and "Goals in the list dialog".
- `goals`: new requirements "Tasks of linked lists" and "Linked lists on the goal card".
- `settings`: new requirement "List goal property name".

## Impact

- Users: list files get a `goal` property only when the user links a list in the dialog.
- Code: `src/store.ts` (list frontmatter, `setFrontmatterProps`), the goal figures module,
  `src/view/filters.ts`, `src/view/modals/ListAppearance.svelte`, `src/view/boards/GoalBoard.svelte`,
  `src/settings.ts`, `src/settings-view.ts`, both locale files.
- Depends on: the three earlier goal changes. Fits with, but does not need, the "Project header for a
  list" change, which renames the dialog.
- lat.md sections touched: [[data-model#List#List file]], [[data-model#List]], the goal sections
  added by the earlier changes, [[settings#Settings and language]].
- Decisions and constraints that bind the area: [[decisions#One file per list]] (the list file can
  be a normal note with frontmatter), [[decisions#List appearance in the frontmatter]],
  [[decisions#Plain Markdown as the only data store]], [[decisions#Count top-level tasks in statistics]],
  [[decisions#Undo by file snapshots]], [[constraints#Vault files change outside the plugin]].
- Requirements added: [[openspec:task-lists#Goals of a list]],
  [[openspec:task-lists#Goals in the list dialog]], [[openspec:goals#Tasks of linked lists]],
  [[openspec:goals#Linked lists on the goal card]], [[openspec:settings#List goal property name]].
