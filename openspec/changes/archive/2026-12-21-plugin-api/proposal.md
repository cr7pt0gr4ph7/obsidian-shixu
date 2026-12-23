## Why

Other plugins and scripts have nothing to call in Quiet Tasks. A QuickAdd macro that should add a task, a
Templater template that should list today's tasks in the daily note, or a Dataview JS block that
should show the open tasks of a list can only reach into `plugin.store`, which is internal: its task
objects change in place, its ids change when the files are read again, and any refactoring breaks
the script. Users who automate their vault need a small, documented set of functions that stays the
same between versions.

## What Changes

- The plugin instance gets an `api` object: `app.plugins.plugins["quiet-tasks"].api`, with `version: 1`.
- Functions, all documented in the README:

  | Function | Does |
  | --- | --- |
  | `ready()` | resolves when the lists are loaded |
  | `lists()` | names of the lists, in sidebar order |
  | `addTask(text, options?)` | adds a task from quick-add text |
  | `addTask(fields)` | adds a task from fields |
  | `tasks(query?)` | tasks by list, tag, date, status, flags and text |
  | `get(ref)` | one task, or `null` |
  | `complete(ref, done?)` | completes or reopens a task |
  | `setStatus(ref, status)` | sets `"open"`, `"done"` or `"failed"` |
  | `update(ref, changes)` | changes title, list, dates, time, repeat rule, flags, tags, note |
  | `remove(ref)` | deletes a task with its subtasks |
  | `pin(ref)` | gives a task a block id, so its reference survives renaming |
  | `open(target)` | opens the view on a section, a list or a task |
  | `on("change", callback)` | calls back after tasks or lists changed; returns an unsubscribe function |

- Tasks are returned as plain copies with readable fields (`date`, `status: "open"`, ...), not as the
  store's objects.
- A task is referred to by its `id` (valid until the next change event), by its `ref` (a string that
  survives reloads: `Work#^abc123` with a block id, otherwise `Work#Call Anna`), or by
  `{ list, title }`.
- `pin(ref)` writes a block id (`^qx-…`) at the end of that one task line, only when a script asks.
  The plugin still never writes ids on its own.
- Changes made through the API show up in an open view at once, are undoable there like changes
  made in the view, and the view's changes fire the API's change event.
- The README gets an "API for scripts" section with the reference and recipes for QuickAdd and
  Templater.

## Capabilities

### New Capabilities

- `plugin-api`: the `api` object, its functions, task objects, task references, errors and what is
  promised as stable.

### Modified Capabilities

- `task-file-format`: new requirement "Block ids written on request" (the form and place of a block
  id written by `pin`). "Block ids at the end of task lines" is unchanged.

## Dependencies

- `rename-section-keys` must be implemented first: `open({ section })` uses its section names.
- Shared with the capture and links work (`obsidian://` links, capture from the editor): the task
  reference format, the "add from quick-add text plus defaults" entry point with its default-list
  rule, the "open a section, list or task" entry point and the section names. Whichever change is
  implemented first adds the shared functions; the other uses them.
- Independent of `more-commands`.

## Impact

- Code: a new `src/api.ts` (the facade), `src/main.ts` (creating it, one store for the view and the
  API), `src/store.ts` (resolving references, writing a block id, an event that also fires after
  outside edits), the view's "open a task" path (`src/view/context.svelte.ts`), and a type
  declaration file for script authors (`docs/api.d.ts` or exported from the build).
- Tests: unit tests of every function against an in-memory vault; file-change fixtures for `pin`,
  `update` and `remove`.
- Users' files: list files change through the same store operations as in the view; `pin` adds a
  block id to one task line.
- README: new section "API for scripts" (English and Chinese parts).
- lat.md sections: [[architecture#Architecture#Plugin entry]], [[data-model#Data model#Task]],
  [[view#The Quiet Tasks view#Quiet Tasks view]], a new section for the API.
- Decisions and constraints that bind the area: [[decisions#Task identity from content]] (its
  rejected option, writing an id into every task line, stays rejected; `pin` writes one only on
  request, see the design), [[decisions#Plain Markdown as the only data store]] (the API keeps no
  state of its own), [[constraints#Vault files change outside the plugin]] (why `id`s are short-lived
  and the change event carries no details), [[decisions#Read leniently, write canonically]] (API
  writes use the canonical form), [[decisions#Count top-level tasks in statistics]] (why `tasks()`
  returns top-level tasks by default).
- Requirements: adds `[[openspec:plugin-api#API object]]`, `[[openspec:plugin-api#Task objects]]`,
  `[[openspec:plugin-api#Task references]]`, `[[openspec:plugin-api#Adding tasks]]`,
  `[[openspec:plugin-api#Querying tasks]]`, `[[openspec:plugin-api#Changing tasks]]`,
  `[[openspec:plugin-api#Pinning a task]]`, `[[openspec:plugin-api#Opening the view from a script]]`,
  `[[openspec:plugin-api#Change event]]`, `[[openspec:plugin-api#Errors]]`,
  `[[openspec:plugin-api#Shared state with the view]]`, `[[openspec:plugin-api#Stability]]` and
  `[[openspec:task-file-format#Block ids written on request]]`. Unchanged and reused:
  `[[openspec:task-operations#Adding a task]]`,
  `[[openspec:task-operations#Completing, failing and reopening]]`,
  `[[openspec:task-operations#Postponed counter]]`, `[[openspec:task-operations#Undo]]`,
  `[[openspec:task-file-format#Block ids at the end of task lines]]`.
