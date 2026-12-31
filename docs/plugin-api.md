# Plugin API

Other plugins and scripts (QuickAdd, Templater, Dataview JS, the developer console) can add, find, change and open
tasks through the plugin's `api` object.

This page is also available in Chinese: [简体中文](plugin-api.zh.md).

```js
// undefined while Quiet Tasks is disabled or not loaded yet
const api = app.plugins.plugins["quiet-tasks"]?.api;
```

Every function except `on` returns a promise: use `await`.

## Functions

```ts
namespace QuietTasks {
  interface Api {
    readonly version: 2;
    ready(): Promise<void>;
    lists(): Promise<string[]>;

    addTask(text: string, options?: AddOptions): Promise<Task>;
    addTask(fields: NewTask): Promise<Task>;
    tasks(query?: TaskQuery): Promise<Task[]>;
    get(ref: TaskRef): Promise<Task | null>;

    complete(ref: TaskRef, done?: boolean): Promise<Task>;
    setStatus(ref: TaskRef, status: TaskStatus): Promise<Task>;
    update(ref: TaskRef, changes: TaskChanges): Promise<Task>;
    remove(ref: TaskRef): Promise<void>;
    pin(ref: TaskRef): Promise<Task>;

    open(target?: OpenTarget): Promise<void>;
    on(event: "change", callback: () => void): () => void;
  }

  type TaskRef = string | { list: string; title: string } | Task;

  type OpenTarget =
    | { section: string }
    | { list: string }
    | { task: TaskRef };
}
```

| Function | Does |
| --- | --- |
| `version` | `2`. Raised only when a documented call changes its behavior. Version 2 names statuses by their ID (`"completed"` instead of version 1's `"done"`). |
| `ready()` | Resolves once the lists are loaded. |
| `lists()` | The names of the lists, in the sidebar's order. |
| `addTask(text, options?)` | Adds a task from text typed like in "New task" (dates, times, repeat rules, `#tags` and priorities are recognized). `options`: `list` (otherwise the one chosen under **Settings → Quiet Tasks → Adding & editing tasks → Default list for incoming tasks**), `parent` (a task reference: the new task becomes its last subtask) and `defaults` (fields used where the text gives none). Resolves to the new task. |
| `addTask(fields)` | Adds a task from fields: `title` (required, taken as it is), `list`, `parent`, `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `tags`, `note`, `subtasks` (titles) and the [deadline, times and links](#deadline-times-and-links) below. |
| `tasks(query?)` | The tasks matching every filter of `query` (see below). |
| `get(ref)` | One task, or `null`. |
| `complete(ref, done = true)` | Completes the task (a repeating task gets its next occurrence), or reopens it with `false`. |
| `setStatus(ref, status)` | Sets the status with that ID: `"open"`, `"in-progress"`, `"waiting"`, `"scheduled"`, `"unclear"`, `"completed"`, `"failed"` or one added in **Settings → Quiet Tasks → Folders & files → Task statuses**. |
| `update(ref, changes)` | Changes `title`, `list` (moves the task to the end of that list), `date`, `startDate`, `deadline`, `time`, `repeat`, `important`, `urgent`, `shelved`, `tags`, `note` and the [times and links](#deadline-times-and-links) below. `null` removes a date, time or repeat rule. A later date counts as postponed, as in the view. |
| `remove(ref)` | Deletes the task with its subtasks and note. |
| `pin(ref)` | Gives the task a block id (`^qx-k3m9q2`), so that its `ref` survives renaming. The only other block ids Quiet Tasks writes are those of tasks you choose as blockers. |
| `open(target?)` | Opens the view on `{ section }`, `{ list }` or `{ task }` (the task's list, with the task in the detail drawer). Sections: `all`, `matrix`, `schedule`, `unscheduled`, `recurring`, `waiting`, `memos`, `day`, `week`, `month`, `goals`, `stats`. |
| `on("change", callback)` | Calls `callback` (without arguments) after tasks or lists changed: through the API, in the view, by undo or after a list file was edited elsewhere. One call per change step. Returns a function that removes the callback. |

Each change is one undo step. Asking for what is already the case (completing a completed task, pinning a pinned one) writes nothing.

These are the types of the arguments:

```ts
namespace QuietTasks {
  interface PlanFields {
    deadline?: string | null;
    estimate?: number | string | null;
    spent?: number | string | null;
    goals?: string[];
    blockedBy?: TaskRef[];
    waitingFor?: string[];
    waitingSince?: string | null;
    links?: string[];
  }

  interface NewTask extends PlanFields {
    title: string;
    list?: string;
    parent?: TaskRef;
    date?: string | null;
    startDate?: string | null;
    time?: string | null;
    repeat?: string | null;
    important?: boolean;
    urgent?: boolean;
    tags?: string[];
    note?: string;
    subtasks?: string[];
  }

  interface AddOptions {
    list?: string;
    parent?: TaskRef;
    defaults?: Omit<
      NewTask,
      "title" | "list" | "parent" | "subtasks"
    >;
  }

  interface TaskChanges extends PlanFields {
    title?: string;
    list?: string;
    date?: string | null;
    startDate?: string | null;
    time?: string | null;
    repeat?: string | null;
    important?: boolean;
    urgent?: boolean;
    shelved?: boolean;
    tags?: string[];
    note?: string;
  }

  interface TaskQuery {
    list?: string;
    tag?: string;
    status?: TaskStatus | "any";
    statusType?: TaskStatusType;
    date?:
      | "today" | "tomorrow" | string
      | { from: string; to: string };
    unscheduled?: boolean;
    important?: boolean;
    urgent?: boolean;
    shelved?: boolean;
    text?: string;
    subtasks?: boolean;
  }

  type ErrorCode =
    | "not-found" | "ambiguous"
    | "unknown-list" | "invalid";

  class ApiError extends Error {
    readonly code: ErrorCode;
  }
}
```

## Tasks

A task is a plain copy that does not follow later changes; ask again after a change event.

```ts
namespace QuietTasks {
  interface Task {
    // Identity
    id: string;
    ref: string;
    blockId: string | null;
    list: string;
    path: string;

    // Content
    title: string;
    note: string;
    tags: string[];
    links: string[];

    // Status
    status: TaskStatus;
    statusType: TaskStatusType;
    shelved: boolean;

    // Priority
    important: boolean;
    urgent: boolean;

    // Dates and times
    date: string | null;
    startDate: string | null;
    deadline: string | null;
    time: string | null;
    repeat: string | null;
    postponed: number;
    createdAt: string | null;
    completedAt: string | null;

    // Durations, in minutes
    estimate: number;
    spent: number;

    // Goals, blockers and people
    goals: string[];
    blockedBy: string[];
    waitingFor: string[];
    waitingSince: string | null;

    // Subtasks
    parent: string | null;
    subtasks: Task[];
  }

  // The ID of a status, also of one you added in the settings
  type TaskStatus =
    | "open" | "in-progress" | "waiting" | "scheduled"
    | "unclear" | "completed" | "failed" | "unknown"
    | (string & {});

  type TaskStatusType =
    | "open" | "in-progress" | "waiting" | "completed"
    | "failed" | "other" | "unknown";
}
```

Fields: `id`, `ref`, `list`, `path` (the list file), `title`, `status` (the ID of its status, such as `"open"`, `"in-progress"`, `"completed"` or `"failed"`; `"unknown"` for a box no status defines), `statusType` (`"open"`, `"in-progress"`, `"waiting"`, `"completed"`, `"failed"`, `"other"` or `"unknown"`), `date`, `startDate`, `deadline`, `completedAt`, `createdAt` (`YYYY-MM-DD` or `null`), `time` (`HH:mm` or `null`), `repeat` (the rule as written, or `null`), `important`, `urgent`, `shelved`, `postponed` (days), `estimate` and `spent` (minutes, `0` for none), `goals` (names), `blockedBy` (the `ref` of each blocking task; a link for one outside the lists), `waitingFor` (people as written: `Bob` or `[[Alice]]`), `waitingSince` (a date or `null`), `links` (as written), `tags` (without `#`), `note` (one string), `blockId`, `parent` (the parent's `id`, or `null`) and `subtasks`.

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
| `text` | Tasks whose title, note, tags or list name contain the text, ignoring case. For the search box's query language, use `queries.queryTasks` ([search syntax](search-syntax.md)). |
| `subtasks` | `true`: match subtasks too, and return them as results of their own (with `parent`). |

```js
// Every open task
await api.tasks();

// Open tasks of one list, or with a tag
await api.tasks({ list: "Work" });
await api.tasks({ tag: "email" });

// By day
await api.tasks({ date: "today" });
await api.tasks({ date: { from: "2026-12-14", to: "2026-12-20" } });
await api.tasks({ unscheduled: true });

// By priority: important, but not urgent
await api.tasks({ important: true, urgent: false });

// By status
await api.tasks({ statusType: "waiting" });
await api.tasks({ status: "completed", list: "Work" });

// Subtasks too, and tasks of every status
await api.tasks({ text: "invoice", subtasks: true, status: "any" });
```

## Errors

A failing call rejects with an `Error` whose `code` is `not-found` (no task matches), `ambiguous`, `unknown-list` (lists are never created by the API) or `invalid` (a missing or malformed argument, e.g. an empty title, `date: "next week"` or an unknown field). A failed call changes no file. `get` resolves to `null` instead of failing with `not-found`. Messages are not part of the API; check `code`.

## What stays the same

The functions, arguments, task fields, reference forms, section names and error codes above keep working while `api.version` is `2`. Later versions may add functions, optional arguments, filters, task fields, `status` and `statusType` values and section names. The query language's functions are a separate object, `app.plugins.plugins["quiet-tasks"].queries` (`parseQuery`, `serializeQuery`, `problemsOf`, `queryTasks`; see [how search works inside](internals/search.md)). Nothing else on the plugin object (`store`, `settings`, …) is part of the API. TypeScript declarations (`QuietTasks.Api`, `QuietTasks.Task`, `QuietTasks.TaskQuery`, …) are in [`packages/plugin/src/plugin-api/api.ts`](../packages/plugin/src/plugin-api/api.ts).

A change callback that changes tasks is called again by its own change: avoid such loops in your script.

## Recipes

### QuickAdd

[GitHub](https://github.com/chhoumann/quickadd) · [Docs](https://quickadd.obsidian.guide/) · [Obsidian Community](https://community.obsidian.md/plugins/quickadd)

A user script (a macro step "User Script") that asks for a task and a list:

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

### Templater

[GitHub](https://github.com/SilentVoid13/Templater) · [Docs](https://silentvoid13.github.io/Templater/) · [Obsidian Community](https://community.obsidian.md/plugins/templater-obsidian)

Today's open tasks in the daily note:

```js
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) {
  const tasks = await api.tasks({ date: "today" });
  tR += tasks.map((t) => `- ${t.title} (${t.list})`).join("\n");
}
%>
```

A task that links back to the current note:

```js
<%*
const api = app.plugins.plugins["quiet-tasks"]?.api;
if (api) await api.addTask({ title: `Follow up on [[${tp.file.title}]]`, list: "Inbox", date: tp.date.now("YYYY-MM-DD", 1) });
%>
```

### Dataview

[GitHub](https://github.com/blacksmithgu/obsidian-dataview) · [Docs](https://blacksmithgu.github.io/obsidian-dataview/) · [Obsidian Community](https://community.obsidian.md/plugins/dataview)

A `dataviewjs` block with the open tasks of a list, redrawn after every change:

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
