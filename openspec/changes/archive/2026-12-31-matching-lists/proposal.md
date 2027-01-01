## Why

A search lists the tasks the board does not show under "Matches in other views", but not the lists it finds. Someone who
types a list's name wants to open that list as often as to see its tasks, and had to look for it in the sidebar.

## What Changes

- "Matching lists" below "Matches in other views", in the same style: the lists whose name contains the searched text, or
  that `list:`, `file:` and `path:` find. Other operators are ignored.
- A click opens the list without the search and the filters, a right-click its menu.
- The header searches "My lists" in the sidebar for the same text. For that, the sidebar's list search also understands
  a search query.

## Impact

- Requirements added: [[openspec:main-view#Matching lists]]. Modified: [[openspec:sidebar#Sidebar search]].
- Code: `packages/shared/task-query/src/match.ts`, `packages/plugin/src/view/MatchingLists.svelte`, `MatchSection.svelte`,
  `MatchesElsewhere.svelte`, `rail/rail.ts`, locales.
- Docs: [[lat.md/decisions#Decisions#Matching lists ignore task operators]], `docs/search-syntax.md`.
- Vault files: no change to their format.
