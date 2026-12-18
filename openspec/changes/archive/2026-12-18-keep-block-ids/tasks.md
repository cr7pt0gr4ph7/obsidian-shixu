## 1. Block ids

- [x] 1.1 In `parseTaskLine` (`src/store.ts`), read a trailing `^id` into `TaskNode.blockId` once the
      attributes are removed, and drop it from the title. In `serializeTask`, write it last. Annotate
      both with `@tg: implements:: [[openspec:task-file-format#Block ids at the end of task lines]]`.
- [x] 1.2 Tests for every scenario in `test/ui/task-file-format.test.ts`, annotated with
      `@tg: verifies::`, unit tests in `test/store.test.ts`, and the fixture `fuzz-block-ids.yaml`
      without its `known_failure` mark.
- [x] 1.3 Remove the bug's entry from `bugs-to-fix.md`, describe block ids in `lat.md/data-model.md`,
      and run `tg check`, `tg ontology check` and `tg trace task-file-format --gaps`.
