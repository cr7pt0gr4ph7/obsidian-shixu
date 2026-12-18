## Why

Saving a list drops every line of its task section that is neither a task line nor a `>` note line,
and every empty line between tasks. Users who write notes under a task as plain indented text or
as a nested bullet list, or put a remark, a heading, a code block or a horizontal rule between
tasks, silently lose that text the next time the plugin saves the list, e.g. after ticking off any
task in it. A task manager that keeps its data in the user's own Markdown files must never delete
what the user wrote.

## What Changes

- A task's note is what a CommonMark parser puts into the task's list item: lines indented to the
  item's content, lazy continuation lines of the task line, and nested list items that are not
  tasks. These lines are shown in the detail drawer like any other note and written back as `>`
  note lines.
- Every other line of the task section belongs to no task and is written back unchanged: a
  paragraph, a heading, a blockquote, a code block or a horizontal rule after the end of a task's
  list item, and the empty lines between tasks. Moving a task within the list does not move this
  text; it stays where it was among the other tasks. Deleting a task or moving it to another list
  keeps the text in the file.
- When the plugin saves a list, each run of empty lines outside a code block is collapsed into
  one empty line.
- Lines in fenced code blocks are never read as tasks.
- Text before the first task stays in the preamble, as it does today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`:
  - "Subtasks and notes" is replaced by "Subtasks and note lines", which reads a task's note
    by the CommonMark rules for list items. OpenSpec cannot drop a scenario from a modified
    requirement, so the old one is removed and re-added under a new name.
  - New requirement "Text outside tasks is kept" keeps every other line of the task section in
    place.
  - New requirement "Repeated empty lines are collapsed".
  - "List file layout" writes the text outside tasks between the tasks.
  - "Task lines" no longer reads lines in fenced code blocks as tasks.

## Impact

- Code: `parseMarkdown` and `splitListFile` in `src/store.ts`, a new task section writer used when a
  list file is formatted, and a new `texts` field on `ListInfo`. `serializeTask` writes an empty
  note line as `  >`.
- Tests: `test/store.test.ts` and `test/ui/task-file-format.test.ts`.
- Users' files: the first save after the update rewrites lines that belong to a task as `  > ` note
  lines of that task. Everything else stays as it was, except that runs of empty lines are
  collapsed. Unindented `>` lines directly below a task line are no longer read as that task's
  note (Markdown ends the list item there), but they are kept in place.
- Docs: the note format in `README.md` ("Pure Markdown Syntax"), `lat.md/data-model.md` (Note,
  Task section), `lat.md/decisions.md` (Read leniently, write canonically).
