## Context

`QxPlugin` holds `store: TaskStore` and passes it to the view. `TaskStore` extends Obsidian's
`Events` and triggers `"update"` after changes; `main.ts` reloads it 250 ms after a file of the task
or memo folder changed outside the plugin. Tasks are `TaskNode` objects mutated in place, with
session ids (`qx_1`, ...) assigned when the files are parsed; after a re-read a task keeps its id
only if list, title, date and status are unchanged ([[decisions#Task identity from content]]). A
task line may end with an Obsidian block id (`^review`), which the plugin keeps
(`TaskNode.blockId`). The agent guide records that the view can end up with a different store and
settings object than the plugin instance.

## Goals / Non-Goals

**Goals:**

- Script authors can add, find, change and open tasks with a handful of calls, from QuickAdd,
  Templater, Dataview JS, the developer console and other plugins.
- What the README documents keeps working across versions.
- The API cannot bring the view and the files out of step.

**Non-Goals:**

- Access to memos, statistics, reports, settings or list management (create, rename, delete lists).
- Per-task events, or events for changes of the view's state (section, selection).
- A query language; `tasks()` takes one object of filters that are combined with "and".
- Synchronous calls. Every function except `on` returns a promise, also the reading ones: the
  lists may not be loaded yet when a script runs, and one rule is easier to remember than a list of
  which calls need `await`.

## Decisions

1. **A facade object, not the store.** `plugin.api` is an object with the documented functions only.
   It holds no state and calls the store.
   - *Alternative:* documenting `plugin.store`. It would freeze `TaskNode` and every public method.
     Rejected.
2. **Tasks are plain copies with public field names.** `status` is `"open" | "done" | "failed"`
   (not `" "`, `"x"`, `"-"`), the date is `date` (internally `due`), `note` is one string. A copy does
   not change when the task does; scripts ask again after a change event.
   - motivated_by: the store mutates tasks in place, and the internal names are not readable.
   - `status` is documented as a string that may gain values (the planned "in progress" and
     "waiting"); scripts must not assume the three values are all there will ever be.
3. **Three ways to refer to a task.** `id` is exact but only valid until the next change event.
   `ref` is a string for storing in a note, a link or a script: `<list>#^<block id>` when the task
   line has a block id, otherwise `<list>#<title>`. `{ list, title }` is the same as the title form,
   for list names that contain `#`. A `Task` object is accepted wherever a reference is (its `id` is
   used, then its `ref`).
   - motivated_by: [[decisions#Task identity from content]],
     [[constraints#Vault files change outside the plugin]].
   - A reference by title looks at the tasks and subtasks of the list with exactly that title. One
     match: that task. Several: the open ones are preferred; if exactly one is open, that task.
     Otherwise the reference is ambiguous: `get` and `open` use the first in file order, like "Open
     file" does for moved lines, and functions that change a task refuse (`ambiguous`), because
     completing or deleting the wrong task is worse than an error.
4. **`pin(ref)` writes a block id on request.** It gives the task a block id `qx-` plus six random
   lower-case letters and digits, unique in the file, written last on the line, and returns the task
   with its new `ref`. A task that has a block id keeps it. The user chose to have this.
   - refines: [[decisions#Task identity from content]]: the plugin never writes an id on its own;
     the rejected "id in every task line" stays rejected. An id appears only on the lines a script
     or the user asked for.
   - *Alternative:* title references only. Nothing is written, but a reference breaks on the first
     rename. Rejected by the user.
   - `pin` is an undo step. Undo restores file snapshots, so a pin that was not on the undo stack
     would vanish when an earlier step is undone.
5. **Adding.** `addTask(text, options)` runs the quick-add parser exactly like the "New task"
   dialog; `options` are `list`, `parent` (a reference; the new task becomes its subtask) and
   `defaults` (fields used where the text gives none; see task-operations "Adding a task": parsed
   values win). `addTask(fields)` takes the fields literally, without parsing `title`. Without a
   list: the list the last new task went to, otherwise the first list (main-view "Context defaults
   for new tasks": "Previous list otherwise"). An unknown list is an error, not created: a typo in a
   script should not create files.
6. **Query.** One object; all given filters must match. `status` defaults to `"open"`; `"any"`
   lifts it. `date` is `"today"`, `"tomorrow"`, a `YYYY-MM-DD` date or `{ from, to }`, and matches
   tasks whose date range covers a day of it, like the planning boards. `tag` matches a tag of the
   task itself, and `text` matches like the view's search but only in the task's own fields: the
   view's filters also match a task through its subtasks, which would make nested results list a
   task for its subtask's tag (see the scenario "Subtasks nested by default"). Results are top-level tasks in sidebar list
   order and file order, each with its `subtasks`; `subtasks: true` also returns matching subtasks
   as results of their own (with `parent`). The user chose nested results as the default.
   - motivated_by: [[decisions#Count top-level tasks in statistics]].
7. **Changing.** `complete`, `setStatus`, `update` and `remove` call the store operations the view
   uses, so repeating tasks spawn their next occurrence, the postponed counter follows its rules and
   each call is one undo step. `update` takes only the fields a script may set; `list` moves the
   task. The user chose to include `update` and `remove` in version 1.
8. **One coarse change event.** `on("change", cb)` fires after any change of tasks or lists: through
   the API, in the view, or after an outside edit was read. No payload. The user chose this over
   per-task events, which cannot be told reliably after outside edits.
   - motivated_by: [[constraints#Vault files change outside the plugin]].
   - Callbacks run after the files are written. An error thrown by a callback is logged and does
     not stop the other callbacks or the change.
9. **One store.** The API, the commands and the view use the same `TaskStore` and settings object.
   The implementation first reproduces the case the agent guide records (a view holding another
   store than the plugin, probably a view that outlives a plugin reload) and removes it, e.g. by
   letting the view take the store from the plugin instance each time instead of keeping its own
   reference. Until that is done the API cannot promise "Shared state with the view".
10. **Errors.** Functions that return a promise reject with an `Error` whose `code` is one of
    `not-found`, `ambiguous`, `unknown-list`, `invalid` (bad argument, e.g. an empty title or a
    malformed date). `get` resolves to `null` instead of rejecting for `not-found`. Messages are in
    English and not part of the promise; `code` is.
11. **Versioning.** `api.version` is `1`. Additions (functions, fields, query filters, status
    values, section names) do not change it. A change that breaks a documented call raises it, and
    the README says what changed.
12. **`open(target)`.** `{ section }` takes a section name of `rename-section-keys`; `{ list }` shows
    the list's section; `{ task }` shows the task's list section, selects the task and opens the
    detail drawer, expanding its parent if it is a subtask. All three make the view the active tab
    like the commands. This is the entry point the `obsidian://` links will share.

## Constraints

- Vault files change outside the plugin ([[constraints#Vault files change outside the plugin]]).
  Binds: "Task references" (ids are short-lived), "Change event" (no details).
- Obsidian block ids consist of letters, digits and `-` and must be unique in a file (Obsidian's
  link syntax). Binds: "Block ids written on request".
- Obsidian loads plugins in no fixed order, and the lists are read asynchronously. Binds: "API
  object" (`ready()`; scripts must not assume the lists are loaded when the plugin object exists).

## Risks / Trade-offs

- [A promised API limits later refactoring] → The facade is small, has its own tests per scenario,
  and promises only what the README documents.
- [A script completes the wrong task through a title reference] → Changing functions refuse
  ambiguous references; the README recommends `pin` for references that are stored.
- [Block ids clutter task lines] → Only on request, short, and always last on the line; rendered
  Markdown hides them.
- [A script's change lands on the view's undo stack and Ctrl+Z in the view undoes it] → Intended:
  the user can take back what a macro did. The undo label names the change as usual.
- [A change callback changes tasks and triggers itself] → Documented in the README; the event is
  delivered asynchronously, so a loop does not block Obsidian but must be avoided by the script.
- [Scripts run before the plugin is loaded] → `app.plugins.plugins["quiet-tasks"]` is undefined then; the
  recipes check for it and call `ready()`.
