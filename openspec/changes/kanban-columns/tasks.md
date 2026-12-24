## 1. Layout and columns

- [ ] 1.1 Implement `task-statuses` first; this change builds on its status types.
- [ ] 1.2 One "Layout" control in the header for sections with several layouts; "Board" / "List" for "All" and for single lists.
- [ ] 1.3 The "Columns" control ("List", "Status", "Quadrant") in the header and the mobile "⋯" menu.
- [ ] 1.4 Save layout and columns for "All" and per list in the settings; follow list renames.
- [ ] 1.5 Read and write `layout` and `columns` in the frontmatter while "Store list appearance in frontmatter" is on; the two property names in the settings; the new description of the toggle.

## 2. Boards

- [ ] 2.1 A column board that takes its columns from the choice; "List" keeps today's board.
- [ ] 2.2 Status columns: one per type, "Other" only with tasks, "Done" with "Load more"; no "Hide completed" control.
- [ ] 2.3 Quadrant columns.
- [ ] 2.4 Drop targets: set the status or the flags; reorder within the same list; drop area hints.
- [ ] 2.5 `+` in a column presets its value in "New task".
- [ ] 2.6 The single list in the kanban layout; stacked columns on phones.

## 3. Specs, docs and tests

- [ ] 3.1 Annotate the code that implements each requirement with `// @tg: implements:: [[openspec:<capability>#<Requirement>]]` (list-boards "Columns choice", "Status columns", "Quadrant columns", "Storing layout and columns", "Layout switch", "Kanban layout", "Single list"; main-view "Hide completed tasks"; task-lists "Layout and columns in the frontmatter"; settings "Layout property names", "Storing the list appearance").
- [ ] 3.2 A test per scenario, annotated with `// @tg: verifies:: [[openspec:<capability>#<Requirement>#<Scenario>]]` directly above the test call.
- [ ] 3.3 Check dragging between columns and the phone layout in Obsidian.
- [ ] 3.4 Record the decisions in `lat.md/decisions.md` as typed sections: one layout control, columns per status type, layout in the frontmatter written when switched (amends "List appearance in the frontmatter"), "Done" ignores "Hide completed"; with `motivated_by` and `constrains` edges.
- [ ] 3.5 Update `lat.md/view.md` (list boards, header, phone layout), `settings.md` (view preferences) and `data-model.md` (list appearance).
- [ ] 3.6 Update the README.
- [ ] 3.7 Run `tg check`, `tg ontology check` and `tg trace list-boards --gaps` and close every gap they report.
