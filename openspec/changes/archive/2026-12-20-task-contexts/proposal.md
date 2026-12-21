## Why

Users keep tasks for different areas of their life in the same lists and tag them (`#work`,
`#home`, `#errands`). Finding "everything I can do at work" means setting the same tag filters
again and again, and the tag filter is cleared by the next click on a task row. A context names a
set of tags once, and choosing it narrows the whole view to that part of life until the user
switches back.

## What Changes

- A new collapsible group "My contexts" in the sidebar, between the sections and "My favorites".
  Its heading has a `+` button that opens the "New context" dialog.
- A context has a name, a color and an icon (the same choices as a list's "List appearance"), and
  a list of tags. Each tag has an "Include sub-tags" switch: on, the
  tag also covers the tags nested below it (`#work` covers `#work/meetings`).
- A task belongs to a context when it, or one of its subtasks, has one of the context's tags.
- Clicking a context in the sidebar chooses it; clicking it again, or the `×` in the group heading, clears it.
  Only one context is chosen at a time. The choice is saved and survives a restart.
- While a context is chosen, every board shows only the tasks in it, on top of the board's own
  filters, the search and "Matches in other views" included. The sidebar badges (sections, lists,
  tags, favorites) and the statistics count only those tasks. Memos are not affected.
- After the contexts, an entry "Unassigned" chooses the tasks that belong to no context, in the
  same way.
- The filter bar of "All" ends with a pill per context and "Unassigned", which choose them like the
  sidebar entries.
- Contexts are reordered by drag and drop in the sidebar, or sorted by name or task count with a
  toggle in the group heading.
- Each context entry shows its icon in its color, and the number of its open tasks and has a menu (right-click or `⋯`) with
  "Edit context" and "Delete context".
- Contexts are stored in the plugin's settings; task files do not change.

Not part of this change (a later step): assigning a task to a context. When it comes, assigning
adds the first tag of the context to the task unless the task already belongs to the context
through another tag; removing a task from a context will only be possible with "Undo". New tasks
created while a context is chosen get no tag from it yet, so a new task may disappear from the
board when it has none of the context's tags.

## Capabilities

### New Capabilities

- `contexts`: defining contexts (name, tags, "Include sub-tags"), the "My contexts" group, choosing
  a context, which tasks belong to one, and how the chosen context narrows the boards, counts and
  statistics.

### Modified Capabilities

None. The existing requirements of the boards, the sidebar counts and the statistics still hold for
the tasks a chosen context lets through; `contexts` states this once.

## Impact

- Requirements added: [[openspec:contexts#My contexts group]], [[openspec:contexts#Context dialog]],
  [[openspec:contexts#Context color and icon]], [[openspec:contexts#Unassigned tasks]], [[openspec:contexts#Context pills in All]], [[openspec:contexts#Reorder contexts]], [[openspec:contexts#Context sort order]],
  [[openspec:contexts#Tasks in a context]], [[openspec:contexts#Choosing a context]],
  [[openspec:contexts#Chosen context narrows every board]],
  [[openspec:contexts#Counts in a chosen context]], [[openspec:contexts#Context menu]].
- Requirements that stay as they are and that a chosen context narrows:
  [[openspec:sidebar#Section counts]], [[openspec:sidebar#My lists]],
  [[openspec:sidebar#Tags group]], [[openspec:main-view#Tag filter]],
  [[openspec:main-view#Matches in other views]], [[openspec:main-view#Removing all filters]]
  (does not clear the context).
- lat.md sections touched: [[view#Sidebar]], [[view#Filters]], [[settings]] and a new section for
  contexts in `view.md`; new decisions in `decisions.md`.
- Decisions that bind the area: [[decisions#Menu button for every context menu]] (context entries
  get a `⋯` button).
- Code: the color and icon picker of `ListAppearance.svelte` becomes a component shared with the
  context dialog; a new `src/contexts.ts` (types, matching, normalizing saved contexts), new sidebar
  components and a dialog under `src/view/rail/` and `src/view/modals/`, `matchesFilters` and
  `otherMatches`, the sidebar counts, `TaskStore.allTags` and `computeStats`, settings and their
  loading in `src/main.ts`, English and Chinese texts, styles.
- New settings: `contexts` and `activeContext`; "My contexts" joins the collapsible sidebar groups.
  No file format change.
