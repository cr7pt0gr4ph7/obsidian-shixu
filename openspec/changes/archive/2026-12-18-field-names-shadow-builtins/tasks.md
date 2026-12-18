## 1. Shadow built-in names with configured names

- [x] 1.1 In `buildFieldRegexes` (`src/store.ts`), build each field's recognized names from its
      configured name and built-in names, leaving out names configured for another field (compared
      case-insensitively). Verify: new tests in `test/store.test.ts` ("configurable Markdown field
      names") for the scenarios "A configured name shadows another field's built-in name" and
      "Written lines read back the same"; the existing tests still pass.
- [x] 1.2 Add a round-trip test: for the important and urgent fields named after each other's
      built-in names (`urgent` / `important`), `parseMarkdown(serializeTasks(tasks))` keeps every
      combination of the two flags.
- [x] 1.3 Run `npx vitest run` and `npm run build`. Both pass.

## 2. Check in Obsidian and document

- [x] 2.1 In a test vault, set the urgent field name to `重要`, mark a task urgent in the plugin and
      reload the window. Verify: the file contains `[重要::是]` and the task is still shown as urgent
      and not important.
      Done in the UI test harness (`test/ui/task-file-format.test.ts`, "Written lines read back the
      same"), which restarts the plugin on the same vault; not checked in the real Obsidian app.
- [x] 2.2 Update the sentence in `README.md` ("The configured names and the built-in English and
      Chinese names are recognized when reading.") to say that a configured name is only recognized
      for its own field, even if it is another field's built-in name. Verify: the README and the
      spec say the same.
