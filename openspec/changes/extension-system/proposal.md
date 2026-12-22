> **Draft.** The interfaces for discussion: [`interfaces.ts`](interfaces.ts), with example extensions in
> [`examples.ts`](examples.ts) and the reasons in [`design.md`](design.md). Specs and tasks follow once the
> questions at the end of the design are answered.

## Why

Shixu grows by features that not everyone needs (goals, focus timer, statistics), and each one is wired into
the store, the task line parser, the sidebar and the rows by hand. Wishes such as richer repeat rules or a
field of one's own can only be met by adding more to the core. The plugin API lets scripts change tasks, but
not teach Shixu a new rule, field or view.

## What Changes

- Other plugins can extend Shixu through a registry, `app.plugins.plugins.shixu.extensions`, with one
  function, `register(point, extension)`. It is a third object next to `api` and `queries`.
- Extension points, first those that were asked for:
  - `repeat-rule`: read, write and name repeat rules and compute their dates.
  - `task-field`: additional `[name::value]` attributes of a task line.
  - `section` and `sidebar-item`: additional boards and sidebar entries.
  - `task-line`: additional items in a task row, after the title or right-aligned.
- Recommended with them, because rules and fields could otherwise only be typed into the file:
  `quick-add`, `task-editor` and `task-action`.
- Parts of Shixu can become built-in modules that use the same registry and can be switched off in the
  settings. They still ship in the one `main.js`.
- Files stay safe without an extension: what it would have read is kept as written.
- A standard repeat rule followed by more words (`🔁 every week on Monday`) is kept whole. Today it is cut
  to `every week`, and "on Monday" moves into the title with the next save.

**Not part of this change**

- Moving existing features into modules. The design names candidates; each move is a change of its own.
- Installing extensions from within Shixu. They are normal Obsidian plugins.
- Replacing or removing built-in rules, fields and sections from outside.

## Capabilities

### New Capabilities

- `extensions`: the registry, the lifetime of extensions, the extension points, and what happens when an
  extension fails or is missing.

### Modified Capabilities

- `recurrence`: [[openspec:recurrence#Standard repeat rules]], [[openspec:recurrence#Next occurrence date]],
  [[openspec:recurrence#Human-readable rule names]] cover rules of extensions and rules that have ended.
- `task-file-format`: [[openspec:task-file-format#Repeat rule syntax]] (words after a standard rule),
  [[openspec:task-file-format#Writing task lines]] (place of extension fields),
  [[openspec:task-file-format#Configurable field names]] (clashes with extension fields).
- `task-operations`: [[openspec:task-operations#Next occurrence of repeating tasks]].
- `main-view`, `sidebar`: [[openspec:main-view#Sections]], [[openspec:sidebar#Section entries and counts]].
- `task-rows`: [[openspec:task-rows#Row content]], [[openspec:task-rows#Task menu]].
- `recurring-board`, `quick-add-parsing`, `task-detail`, `new-task-dialog`, `commands`, `settings`.
- `plugin-api`: tasks get `fields`, `update` and `addTask` accept it. Additions only, so `version` stays 1
  ([[openspec:plugin-api#Stability]]).

## Impact

- Code: a new `src/extensions/`; `src/parser/dates.ts` (repeat rules), `src/store.ts` (reading and writing
  lines, copies, next occurrence), `src/view/sections.ts` (sections are a fixed list today), `Body.svelte`,
  the sidebar, `TaskRow.svelte`, `src/main.ts`, `src/api.ts`.
- lat.md: [[lat.md/architecture#Architecture#Plugin entry]],
  [[lat.md/architecture#Architecture#Task store#List file codec]],
  [[lat.md/data-model#Data model#Repeat rule]], [[lat.md/data-model#Data model#Field names]],
  [[lat.md/view#The Shixu view#Sidebar]], [[lat.md/api#Plugin API]].
- Constraints: [[lat.md/constraints#Constraints#Inline field syntax]],
  [[lat.md/constraints#Constraints#Tasks plugin task format]],
  [[lat.md/constraints#Constraints#Plugin settings sync as one file]] (a device may have the settings but not
  the extension).
- Deferred changes in the same area: `custom-link-types` would fit a later `link-type` point. It stays deferred.
