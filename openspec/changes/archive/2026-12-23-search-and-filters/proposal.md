## Why

The same search and the same filter gave different answers depending on where they were used. A word
found tasks by their list's name on "All", but not on "My day", "Matrix" or "Schedule". The filter
"Today" of the matrix included overdue tasks, that of the lists did not, and there was no filter for
overdue tasks alone. A search for tasks stayed in the box of "Goals" and hid every goal there.

The query language and the script API did not know the fields that were added since: deadline,
estimate, goals, people waited for, blockers and links. "Due" was not available in queries, because it
was kept free for the deadline. The list figure for the next date skipped tasks with only a deadline.

## What Changes

- The filters "Today" of the lists and of the matrix show the tasks planned for today, without
  overdue ones. Both get a new filter "Overdue": open tasks whose date or deadline has passed. The
  boards of a day keep showing overdue tasks on today.
- A quick filter stays highlighted when a tag, list or goal filter is added to it.
- Plain search words match the names of lists on every board.
- "Goals" has a search text of its own.
- New query operators: `deadline:` (or `due:`), `scheduled:` as another name for `date:`, `goal:`,
  `waiting:`, `link:`, `estimate:`, `is:waiting`, `is:blocked`, `is:actionable`, and `has:deadline`,
  `has:goal`, `has:link`, `has:estimate`. `is:overdue` includes passed deadlines.
- `date:` finds the same tasks as the filter "Today": it also counts tasks with only a start date or
  only a deadline. `date:none` finds the unscheduled tasks.
- The script API reads and sets the deadline, estimate, time spent, goals, blockers, people waited
  for and links of a task.
- `tasks-next-due` counts a task with neither date nor start date by its deadline.

**Behavior that changes for existing searches**

- `due:`, `deadline:`, `scheduled:`, `goal:`, `waiting:`, `link:` and `estimate:` were plain words. To
  search for them as text, they are quoted.

## Capabilities

### New Capabilities

None. The query language is specified in the change `search-query-language`, which is implemented but
not archived; its `search-query` specification, proposal and design are updated in place there.

### Modified Capabilities

- `list-boards`: "Quick filters" ("Today" without overdue tasks, "Overdue", the highlight).
- `matrix-board`: "Matrix filters" (the same two, and the search by list name).
- `main-view`: "Search" (list names on every board) and "Escape key" (the search of "Goals").
- `goals`: "Goals section" (a search text of its own).
- `list-figures`: "List figures" (deadlines in `tasks-next-due`).
- `task-operations`: "Overdue by deadline" names the new filters.
- `plugin-api`: "Task objects", "Adding tasks" and "Changing tasks" take the new fields; new
  requirement "Deadline, times and links from a script".

## Impact

- Code: the query module (`packages/plugin/src/query/`) with `queryFacts.ts` for what only the task
  store knows; `view/filters.ts`, the two filter bars and the boards that left out list names;
  `api.ts` with the new `apiFields.ts`; `store.ts` (list figures, blockers in the same undo step).
- Docs: `docs/search-syntax.md`, `docs/internals/search.md`, `README.md`.
- Users' files: `tasks-next-due` of a list may change the next time the list is saved.
- Stored queries: none exist yet, so no migration.
