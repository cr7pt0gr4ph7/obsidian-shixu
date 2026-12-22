## Why

A task often belongs to something else: the meeting notes it came from, a plan, a web page. Until now
such a reference had to be put into the title or the note, where it is hard to see and to open.

## What Changes

- A task can have links to notes and web pages. The detail drawer lists them among the subtasks, in the
  section now called "Subtasks & Links", with a badge for their number.
- The icon of the section's input switches between adding subtasks and adding links.
- "Convert to link" and "Convert to subtask" turn one into the other.
- Rows of tasks with links show a link icon that names them on hover.
- Links are stored as `[link::[[Note]], https://…]` or `🔗[[Note]]` on the task line, and as indented
  lines `- [link::[[Note]]]` when they stand between or after subtasks.
- The "New task" dialog does not show links.

Every link has a type. Only the type `link` exists; more are left to later changes, such as
`custom-link-types`. Writing links always as list items is left to `links-as-list-items`.

## Impact

- `src/links.ts` (new), `src/store.ts`, `src/settings.ts`, `src/settings-view.ts`, `src/view/task/`,
  `src/view/suggest/link.ts` (new), styles, locales
- Specs: task-links (new), task-detail, task-rows
