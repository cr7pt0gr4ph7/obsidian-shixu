## 1. Filters and search

- [x] 1.1 One rule for overdue tasks (`isOverdue`), "Today" without them and the filter "Overdue" in
      the lists and the matrix.
- [x] 1.2 Keep the chosen quick filter highlighted beside tag, list and goal filters.
- [x] 1.3 Match words against the list's name on every board.
- [x] 1.4 A search text of its own for "Goals", cleared by Escape there.

## 2. Query language

- [x] 2.1 Nodes, reading, writing and matching for the new operators, with the facts from the store.
- [x] 2.2 `date:` on the days of the filter "Today"; `scheduled:` and `due:` as other names.
- [x] 2.3 Operator list, problem texts, both languages, the user and the internal documentation.
- [x] 2.4 Update the specification, proposal and design of `search-query-language`.

## 3. Script API and list figures

- [x] 3.1 Read the new fields into task objects.
- [x] 3.2 Set them with `addTask` and `update`, in one undo step.
- [x] 3.3 Count the deadline of deadline-only tasks in `tasks-next-due`.

## 4. Records and checks

- [x] 4.1 Decisions and concept pages in `lat.md/`.
- [x] 4.2 A test per new or changed scenario; `npm test`, `npm run build`, `tg check` and
      `tg ontology check`.
- [x] 4.3 Try the filters, the search box and the API in real Obsidian.
