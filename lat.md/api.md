---
type: Concept
openspec: [plugin-api]
---
# Plugin API

The functions other plugins and scripts call through `app.plugins.plugins["quiet-tasks"].api`, and the terms they share. `docs/plugin-api.md` is the user-facing reference, `docs/plugin-api.zh.md` its Chinese version.

## API object

A facade over the [[architecture#Task store]] with the documented functions only and `version: 2`. It keeps no state of its own and returns promises from every function except `on`.

The functions: `ready`, `lists`, `addTask`, `tasks`, `get`, `complete`, `setStatus`, `update`, `remove`, `pin`, `open` and `on`.

The types are in the namespace `QuietTasks`: `QuietTasks.Api` is the type of the API object, and `Task`, `TaskRef`, `NewTask`, `TaskQuery`, `ApiError` and the others are what its functions take, return and throw.

Every change goes through a store operation the view also uses, so an API call writes the file canonically, follows the postponed counter and repeat rules, and is one undo step on the view's stack. See [[decisions#API as a facade of plain copies]] and [[decisions#Every API function returns a promise]].

- defines:: [[openspec:plugin-api#API object]]
- defines:: [[openspec:plugin-api#Adding tasks]]
- defines:: [[openspec:plugin-api#Querying tasks]]
- defines:: [[openspec:plugin-api#Changing tasks]]
- defines:: [[openspec:plugin-api#Deadline, times and links from a script]]
- defines:: [[openspec:plugin-api#Errors]]
- defines:: [[openspec:plugin-api#Stability]]

Code: [[packages/plugin/src/plugin-api/api.ts#createApi]], the plugin creates it in [[packages/plugin/src/main.ts#QxPlugin#onload]].

## API task

A plain copy of a [[data-model#Task]] with public field names: `status` is the ID of its status (`"open"`, `"in-progress"`, `"completed"`, …, or `"unknown"`) instead of the box ([[decisions#Status ID in the plugin API]]), `statusType` its type, the date is `date`, the note one string.

It does not follow later changes; scripts ask again after a change event.

Times are whole minutes, goals are names, blockers are task references, people and links are as written; `addTask` and `update` take the same forms ([[decisions#Scripts name goals, blockers and people like the interface]]). [[packages/plugin/src/plugin-api/fields.ts]] reads and checks them.

- defines:: [[openspec:plugin-api#Task objects]]
- defines:: [[openspec:plugin-api#Version 2]]

Code: [[packages/plugin/src/plugin-api/api.ts#toApiTask]].

## Task reference

How a script names a task: its `id` (valid until the next change event), its `ref` string, `{ list, title }` or a task object.

The `ref` is `<list>#^<block id>` for a task with a block id and `<list>#<title>` otherwise, so it survives restarts while the block id, or the list and title, stay the same.

A title that several tasks of the list carry means the one open task among them; otherwise the reference is ambiguous, and functions that change a task refuse it. See [[decisions#Task references by block id or title]].

- defines:: [[openspec:plugin-api#Task references]]
- defines:: [[openspec:plugin-api#Pinning a task]]

Code: [[packages/plugin/src/entry.ts#resolveTaskRef]] and [[packages/plugin/src/entry.ts#taskRef]], in the module of entry points that `obsidian://` links will share.

## Change event

`on("change")` calls back without details after any change of the tasks or lists: through the API, in the view, by undo, by auto-postpone, or after an outside edit was read.

The store counts such changes in its `revision`; the API delivers one call per step, after the files are written, and only when the revision moved, so redraws and held completions do not count. See [[decisions#One coarse change event]].

- defines:: [[openspec:plugin-api#Change event]]

## Opening from a script

`open` shows a section by its name (`all`, `matrix`, ...), the section of a list, or a task in the detail drawer with its parent expanded. The names are those of [[packages/plugin/src/view/sections.ts#SECTION_NAMES]], see [[decisions#Readable section names]]; the old names are not accepted.

- defines:: [[openspec:plugin-api#Opening the view from a script]]
- defines:: [[openspec:plugin-api#Shared state with the view]]

Code: [[packages/plugin/src/main.ts#QxPlugin#showInView]], [[packages/plugin/src/view/context.svelte.ts#QxViewContext#showTask]]. The view, the commands and the API share one store: see [[decisions#One store for the view and the API]].
