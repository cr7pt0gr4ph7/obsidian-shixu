## Why

Quick add reads dates, times, priorities and tags inside links. `Call [[Plan 12/9 review|plan]]` becomes
the task `Call [[Plan review|plan]]` dated December 9: the link now names another note, and the task has
a date nobody gave it.

## What Changes

- Quick add leaves wikilinks, Markdown links and addresses as they are and parses only the text around them.
- Reading a task line does not take tags out of links either. Otherwise a link such as `[[Note #Heading]]`
  would survive quick add and break when the file is read again.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: new requirement "Links in the text".
- `task-file-format`: "Tag recognition" excludes links.

## Impact

- Requirements: [[openspec:quick-add-parsing#Links in the text]] (added),
  [[openspec:task-file-format#Tag recognition]] (modified).
- Code: `maskLinks` in `src/links.ts`, used by `src/parser/quickAdd.ts` and `src/tags.ts`.
- Tests: `test/quick-add/fixtures/links.yaml` and `test/store.test.ts`.
