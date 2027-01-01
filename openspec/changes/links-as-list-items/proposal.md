---
status: deferred
---
> **Deferred.** Recorded while links of tasks (`2026-12-22-task-links`) were designed, on 2026-12-22. Not
> scheduled; do not implement before the user picks it up.

## Why

Links that stand before a task's subtasks, or that belong to a task without subtasks, are written on the
task line: `- [ ] Call Anna [link::[[Meeting notes]], [[Plan]]]`. Several links make that line long and
hard to read in the editor. Links between subtasks are already written as list items below the task.

## What Changes

- A setting "Write links as list items" (off by default). While it is on, every link is written as an
  indented line below its task, also when no link stands after a subtask:

  ```markdown
  - [ ] Call Anna 📅 2026-12-24
  	- [link::[[Meeting notes]]]
  	- [link::[[Plan#Budget|Budget]]]
  ```

- With "Use emoji shorthands" on, the lines are `- 🔗[[Meeting notes]]`.
- Both forms are always read. Switching rewrites no file: a list takes the new form when it is next saved.

## Capabilities

### Modified Capabilities

- `task-links`: "Links in a task line", "Links among subtasks".
- `settings`: "Markdown format settings".

## Impact

- Code: `serializeTask` in `packages/shared/task-store/src/store.ts` (the condition that decides between the two forms), one setting.
- Users' files: only the form of links in lists saved while the setting is on.
