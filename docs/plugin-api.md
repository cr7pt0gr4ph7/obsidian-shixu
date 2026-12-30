# API for scripts

English | [简体中文](plugin-api.zh.md)

Other plugins and scripts (QuickAdd, Templater, Dataview JS, the developer console) can add, find, change and open
tasks through the plugin's `api` object. The [README](../README.md#-api-for-scripts) has a short introduction; this
page describes every function.

```js
const api = app.plugins.plugins["quiet-tasks"]?.api; // undefined while Quiet Tasks is disabled or not loaded yet
```

Every function except `on` returns a promise: use `await`.

## Functions

| Function | Does |
| --- | --- |
| `version` | `2`. Raised only when a documented call changes its behavior. Version 2 names statuses by their ID (`"completed"` instead of version 1's `"done"`). |
| `ready()` | Resolves once the lists are loaded. |
| `lists()` | The names of the lists, in the sidebar's order. |
| `addTask(text, options?)` | Adds a task from text typed like in "New task" (dates, times, repeat rules, `#tags` and priorities are recognized). `options`: `list` (otherwise the one chosen under **Settings → Adding & editing tasks → Default list for incoming tasks**), `parent` (a task reference: the new task becomes its last subtask) and `defaults` (fields used where the text gives none). Resolves to the new task. |
| `addTask(fields)` | Adds a task from fields: `title` (required, taken as it is), `list`, `parent`, `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `tags`, `note`, `subtasks` (titles) and the [deadline, times and links](#deadline-times-and-links) below. |
| `tasks(query?)` | The tasks matching every filter of `query` (see below). |
| `get(ref)` | One task, or `null`. |
| `complete(ref, done = true)` | Completes the task (a repeating task gets its next occurrence), or reopens it with `false`. |
| `setStatus(ref, status)` | Sets the status with that ID: `"open"`, `"in-progress"`, `"waiting"`, `"scheduled"`, `"unclear"`, `"completed"`, `"failed"` or one added in **Settings → Folders & files → Task statuses**. |
| `update(ref, changes)` | Changes `title`, `list` (moves the task to the end of that list), `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `shelved`, `tags`, `note` and the [times and links](#deadline-times-and-links) below. `null` removes a date, time or repeat rule. A later date counts as postponed, as in the view. |
| `remove(ref)` | Deletes the task with its subtasks and note. |
| `pin(ref)` | Gives the task a block id (`^qx-k3m9q2`), so that its `ref` survives renaming. The only other block ids Quiet Tasks writes are those of tasks you choose as blockers. |
| `open(target?)` | Opens the view on `{ section }`, `{ list }` or `{ task }` (the task's list, with the task in the detail drawer). Sections: `all`, `matrix`, `schedule`, `unscheduled`, `recurring`, `waiting`, `memos`, `day`, `week`, `month`, `goals`, `stats`. |
| `on("change", callback)` | Calls `callback` (without arguments) after tasks or lists changed: through the API, in the view, by undo or after a list file was edited elsewhere. One call per change step. Returns a function that removes the callback. |

Each change is one undo step. Asking for what is already the case (completing a completed task, pinning a pinned one) writes nothing.

## Tasks

A task is a plain copy that does not follow later changes; ask again after a change event. Fields: `id`, `ref`, `list`, `path` (the list file), `title`, `status` (the ID of its status, such as `"open"`, `"in-progress"`, `"completed"` or `"failed"`; `"unknown"` for a box no status defines), `statusType` (`"open"`, `"in-progress"`, `"waiting"`, `"completed"`, `"failed"`, `"other"` or `"unknown"`), `date`, `startDate`, `deadline`, `completedAt`, `createdAt` (`YYYY-MM-DD` or `null`), `time` (`HH:mm` or `null`), `repeat` (the rule as written, or `null`), `important`, `urgent`, `shelved`, `postponed` (days), `estimate` and `spent` (minutes, `0` for none), `goals` (names), `blockedBy` (the `ref` of each blocking task; a link for one outside the lists), `waitingFor` (people as written: `Bob` or `[[Alice]]`), `waitingSince` (a date or `null`), `links` (as written), `tags` (without `#`), `note` (one string), `blockId`, `parent` (the parent's `id`, or `null`) and `subtasks`.

## Deadline, times and links

`addTask` (as fields or in `defaults`) and `update` take these too. An array replaces the old values, an empty one removes them.

| Field | Values |
| --- | --- |
| `deadline` | `"YYYY-MM-DD"`, or `null` to remove it. |
| `estimate`, `spent` | Minutes (`90`) or a duration (`"1h30m"`); `0` or `null` removes it. |
| `goals` | Names of existing goals. |
| `blockedBy` | Task references (see below), or `"[[Note#^block]]"` for a task in a note outside the lists. A blocking task without a block id gets one. A task cannot be blocked by itself, its parent or a task that waits for it. |
| `waitingFor`, `waitingSince` | People, as a name or a link (`"[[Alice]]"`), and the day since when; today if you don't give it. |
| `links` | Links to notes (`"[[Note]]"`) and web pages (`"https://…"` or `"[Title](https://…)"`). |

```js
await api.update("Work#Review", { deadline: "2026-12-22", estimate: "1h30m", blockedBy: ["Work#Draft"], waitingFor: ["[[Alice]]"] });
```

## Referring to a task

Every function that takes a task accepts:

* its **`id`**: exact, but only valid until the next change event;
* its **`ref`**, to store in a note or a script: `Work#^qx-k3m9q2` for a task with a block id, otherwise `Work#Call Anna`, which breaks when the task is renamed (use `pin` for references you keep);
* **`{ list, title }`**, the same as the title form, for list names that contain `#`;
* a **task object** returned by the API.

A title can match several tasks of a list (subtasks included). Of several, the one open task is meant. If that does not decide it, `get` and `open` use the first in the file, and the functions that change a task refuse with `ambiguous`.

## Queries

`tasks()` returns the open top-level tasks of every list, each with its `subtasks`, in the sidebar's order and then file order. Filters, all combined:

| Filter | Matches |
| --- | --- |
| `list` | Tasks of that list. |
| `tag` | Tasks with that tag (with or without `#`, ignoring case). |
| `status` | A status ID, `"unknown"` or `"any"`. Without `status` and `statusType`: the tasks that count as open (to do, in progress, waiting, …). |
| `statusType` | Tasks whose status has that type (see `statusType` above). |
| `date` | `"today"`, `"tomorrow"`, `"YYYY-MM-DD"` or `{ from, to }`: tasks whose date, or range from start date to date, covers one of these days. A task with only a deadline counts by its deadline. |
| `unscheduled` | `true`: tasks with neither date, start date nor deadline. |
| `important`, `urgent`, `shelved` | Tasks with that flag set (`true`) or not set (`false`). |
| `text` | Tasks whose title, note, tags or list name contain the text, ignoring case. For the search box's query language, use `queries.queryTasks` (see [`docs/internals/search.md`](internals/search.md)). |
| `subtasks` | `true`: match subtasks too, and return them as results of their own (with `parent`). |

## Errors

A failing call rejects with an `Error` whose `code` is `not-found` (no task matches), `ambiguous`, `unknown-list` (lists are never created by the API) or `invalid` (a missing or malformed argument, e.g. an empty title, `date: "next week"` or an unknown field). A failed call changes no file. `get` resolves to `null` instead of failing with `not-found`. Messages are not part of the API; check `code`.

## What stays the same

The functions, arguments, task fields, reference forms, section names and error codes above keep working while `api.version` is `2`. Later versions may add functions, optional arguments, filters, task fields, `status` and `statusType` values and section names. The query language's functions are a separate object, `app.plugins.plugins["quiet-tasks"].queries` (`parseQuery`, `serializeQuery`, `problemsOf`, `queryTasks`; see [`docs/internals/search.md`](internals/search.md)). Nothing else on the plugin object (`store`, `settings`, …) is part of the API. TypeScript declarations (`QxApi`, `QxTask`, `QxTaskQuery`, …) are in [`packages/plugin/src/plugin-api/api.ts`](../packages/plugin/src/plugin-api/api.ts).

A change callback that changes tasks is called again by its own change: avoid such loops in your script.

## Recipes

**QuickAdd** user script (a macro step "User Script") that asks for a task and a list:

```js
module.exports = async ({ app, quickAddApi, obsidian }) => {
  const api = app.plugins.plugins["quiet-tasks"]?.api;
  if (!api) return new obsidian.Notice("Quiet Tasks is not enabled");
  const text = await quickAddApi.inputPrompt("New task");
  if (!text) return;
  const lists = await api.lists();
  const list = await quickAddApi.suggester(lists, lists);
  if (!list) return;
  const task = await api.addTask(text, { list });
  new obsidian.Notice(`Added "${task.title}" to ${task.list}`);
};
```

**Templater**: today's open tasks in the daily note:

```
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) {
  const tasks = await api.tasks({ date: "today" });
  tR += tasks.map((t) => `- ${t.title} (${t.list})`).join("\n");
}
%>
```

**Templater**: a task that links back to the current note:

```
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) await api.addTask({ title: `Follow up on [[${tp.file.title}]]`, list: "Inbox", date: tp.date.now("YYYY-MM-DD", 1) });
%>
```

**Dataview JS**: the open tasks of a list, redrawn after every change:

```js
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (!api) {
  dv.paragraph("Quiet Tasks is not enabled");
} else {
  const render = async () => {
    const tasks = await api.tasks({ list: "Work" });
    dv.container.empty();
    dv.list(tasks.map((t) => (t.important ? `⭐ ${t.title}` : t.title)));
  };
  await render();
  // Stop redrawing once the block is closed
  dv.component.register(api.on("change", () => void render()));
}
```
