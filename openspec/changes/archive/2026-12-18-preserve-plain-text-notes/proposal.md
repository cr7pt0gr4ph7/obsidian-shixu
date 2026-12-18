## Why

Saving a list drops every line of its task section that is neither a task line nor a `>` note
line. Users who write notes under a task as plain indented text, or put a remark or a horizontal
rule between tasks, silently lose that text the next time the plugin saves the list, e.g. after
ticking off any task in it. A task manager that keeps its data in the user's own Markdown files
must never delete what the user wrote.

## What Changes

- Indented plain text below a task is read as part of that task's note, shown in the detail drawer
  like any other note, and written back as a `>` note line.
- Any other non-empty line of the task section that is neither a task line nor a note line is kept
  as a note line of the task above it: unindented paragraphs, `>` lines after an empty line,
  headings and horizontal rules between tasks.
- Saving a list keeps every non-empty line of its task section. Lines may be rewritten as note lines,
  but their text stays.
- Text before the first task stays in the preamble, as it does today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: "Subtasks and notes" is replaced by "Subtasks and note lines", which reads
  indented plain text as note lines (OpenSpec cannot drop a scenario from a modified requirement,
  so the old one is removed and re-added under a new name). The new
  requirement "No text is lost on save" keeps every other line of the task section.

## Impact

- Code: `parseMarkdown` in `src/store.ts`. `serializeTask` already writes notes as `  > ` lines and
  needs no change.
- Tests: `test/store.test.ts`, mainly "parseMarkdown / serializeTasks" and "horizontal rules are
  not tasks".
- Users' files: the first save after the update rewrites such lines as `  > ` note lines of the task
  above. This changes how other Markdown viewers render them, but the text is no longer lost.
- Docs: the note format in `README.md` ("Pure Markdown Syntax"; the Chinese section has no format
  description).
