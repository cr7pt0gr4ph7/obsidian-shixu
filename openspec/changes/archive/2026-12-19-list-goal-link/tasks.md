## 1. Reading and counting

- [x] 1.1 Read the list goal property (a link, a name or a list of them) from list frontmatter and
      resolve it to goals. Verify: unit tests for every scenario of "Goals of a list".
- [x] 1.2 Count top-level tasks of linked lists as work items and include them in the goal filter.
      Verify: unit tests for every scenario of "Tasks of linked lists".
- [x] 1.3 Add the setting for the property name. Verify: unit tests for "List goal property name".
- [x] 1.4 Annotate with `@tg: implements::` for [[openspec:task-lists#Goals of a list]],
      [[openspec:goals#Tasks of linked lists]] and [[openspec:settings#List goal property name]], and
      each test with `@tg: verifies::` for its scenario.

## 2. Interface

- [x] 2.1 Add the "Goals" input to the list dialog and write the property in place as one undo step.
      Verify: file change fixtures and component tests for "Goals in the list dialog".
- [x] 2.2 Show the linked lists on the goal card. Verify: component tests for "Linked lists on the goal card".
- [x] 2.3 Add the English and Chinese texts to `src/locales/`.
- [x] 2.4 Annotate with `@tg: implements::` for [[openspec:task-lists#Goals in the list dialog]] and
      [[openspec:goals#Linked lists on the goal card]], and each test with `@tg: verifies::`.

## 3. Documentation and checks

- [x] 3.1 Record the decisions of `design.md` in `lat.md/decisions.md` as `Decision` sections with
      their edges, and update the sections named in the proposal.
- [x] 3.2 Run `npx vitest run` and `npm run build`. Both pass.
- [ ] 3.3 In Obsidian: link a list to a goal in its dialog, add a task to the list, rename the goal.
      Verify the goal card, the list file's frontmatter and the goal filter. Not run: the cloud session had no Obsidian; covered by UI tests in jsdom.
- [x] 3.4 Run `tg check`, `tg ontology check` and `tg trace task-lists --gaps`, and close every gap.
