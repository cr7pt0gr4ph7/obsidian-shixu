## Why

Obsidian recognizes a block id (`^id`) only at the very end of a line, and links such as
`[[Home#^review]]` point to it. The plugin reads a block id at the end of a task line as part of the
title and writes the task's attributes after the title. Saving `- [ ] Review 📅 2026-12-05 ^review`
gives `- [ ] Review ^review 📅 2026-12-05`, and every link to the task stops working.

## What Changes

- A block id at the end of a task's text, after its attributes are removed, is read into its own
  field and is no longer part of the title. It doesn't matter whether the attributes came before or
  after it.
- The plugin writes the block id last on the task line, after the completion date.
- A line written by earlier versions, with the block id in front of the attributes, is repaired the
  next time the plugin saves the list.
- The next occurrence of a repeating task gets no block id, so block ids stay unique.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: new requirement "Block ids at the end of task lines".

## Impact

- Code: `parseTaskLine` and `serializeTask` in `src/store.ts`, and an optional `blockId` on `TaskNode`.
  The next occurrence of a repeating task is built from `blankNode()` and gets no block id.
- Tests: `test/store.test.ts`, `test/ui/task-file-format.test.ts` and the file change fixture
  `fuzz-block-ids.yaml`, which no longer fails.
- Users' files: block ids that earlier saves moved in front of the attributes move back to the end of
  the line on the next save, so links to them work again.
