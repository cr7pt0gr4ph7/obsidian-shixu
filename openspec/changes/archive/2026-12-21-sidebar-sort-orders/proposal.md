## Why

"My contexts" can be sorted manually, by name or by task count, but "My lists" only has its manual
order and "Tags" is always sorted by task count. Long sidebars are easier to scan when every group
can be ordered the same ways.

## What Changes

- "My lists" gets the sort button of "My contexts" in its heading, after the tree display button:
  manual → alphabetically → task count. Lists can only be dragged in the manual order; tasks can
  still be dropped on them. The manual order stays the one "All" uses.
- "Tags" gets a sort button that switches between alphabetically and task count; task count stays
  the initial order.
- In tree display folders and tag groups are sorted too: by their own name, or by the open tasks at
  or below them. A task with several tags below one group counts once for that group.
- Both orders are saved in the settings (`listSort`, `tagSort`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `sidebar`: new requirement "List and tag sort order"; "My lists", "List tree display", "Tags
  group" and "Tag tree display" refer to it.

## Impact

- Requirements: the new [[openspec:sidebar#List and tag sort order]]; modified
  [[openspec:sidebar#My lists]], [[openspec:sidebar#List tree display]],
  [[openspec:sidebar#Tags group]] and [[openspec:sidebar#Tag tree display]].
- Code: `src/sidebarSort.ts` (shared by "My contexts"), `RailSortButton.svelte`, `Rail.svelte`,
  `RailLists.svelte`, `RailListItem.svelte`, `RailTags.svelte`, `TaskStore.openTasksByTag`; the
  settings `listSort` and `tagSort`.
- lat.md: [[lat.md/view#The Quiet Tasks view#Sidebar]] and [[lat.md/settings#Settings and language#Settings]].
- Tests: UI tests in `test/ui/sidebar.test.ts`, unit tests in `test/sidebarSort.test.ts`.
