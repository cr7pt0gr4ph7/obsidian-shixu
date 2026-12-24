## 1. Layout and grouping

- [x] 1.1 Implement `task-statuses` first; this change builds on its status types.
- [x] 1.2 One layout button in the header for sections with several layouts, showing the current layout; "List", "Board" and "Matrix" for "All" and for single lists, cycled by a click.
- [x] 1.3 The grouping button ("By status", "By list") in the List and Board layouts and the mobile "⋯" menu; a grouping per layout.
- [x] 1.4 Hold menus (half a second, long press, right-click) on the layout, grouping and sort buttons.
- [x] 1.5 Save the layout and the groupings for "All" and per list in the settings; follow list renames.
- [x] 1.6 Read and write `layout`, `list-group-by` and `board-group-by` in the frontmatter while "Store list appearance in frontmatter" is on; the property names in the settings; the new description of the toggle.

## 2. Boards

- [x] 2.1 A board grouped by status: columns on the Board, collapsible sections in the List layout.
- [x] 2.2 Status groups: one per type, "Other" only with tasks, "Done" with "Load more"; no "Hide completed" control.
- [x] 2.3 The Matrix layout of "All" and of a list, with the matrix filters.
- [x] 2.4 Drop targets: set the list or the status; reorder within the same list; drop area hints.
- [x] 2.5 `+` in a group presets its value in "New task".
- [x] 2.6 The single list in the Board layout, by status or with its own column only; stacked columns on phones.

## 3. Specs, docs and tests

- [x] 3.1 Annotate the code that implements each requirement with `// @tg: implements:: [[openspec:<capability>#<Requirement>]]` (list-boards "Grouping choice", "Status groups", "Matrix layout", "Storing layout and grouping", "Layout switch", "Kanban layout", "Single list"; main-view "Hide completed tasks", "Header mode menus"; task-lists "Layout and grouping in the frontmatter"; settings "Layout property names", "Storing the list appearance").
- [x] 3.2 A test per scenario, annotated with `// @tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test call.
- [ ] 3.3 Check dragging between groups and the phone layout in Obsidian.
- [x] 3.4 Record the decisions in `lat.md/decisions.md` as typed sections: one layout control, groups per status type, a grouping per layout, layout in the frontmatter written when switched (amends "List appearance in the frontmatter"), "Done" ignores "Hide completed", hold menus on mode buttons; with `motivated_by` and `constrains` edges.
- [x] 3.5 Update `lat.md/view.md` (list boards, header, phone layout), `settings.md` (view preferences) and `data-model.md` (list appearance).
- [x] 3.6 Update the README.
- [x] 3.7 Run `tg check`, `tg ontology check` and `tg trace list-boards --gaps` and close every gap they report.
