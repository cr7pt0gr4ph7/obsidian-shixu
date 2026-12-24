# Task store

Keeps the task lists of a vault: reads the list files, makes every change to them, saves them, and can undo. It uses Obsidian's vault, but knows nothing about the view, the settings tab or the plugin.

```ts
import { TaskStore } from "@quiet-tasks/task-store/store";

const store = new TaskStore(app, () => settings, pluginDir);
await store.load();
store.on("update", render);
```

`settings` is a `TaskStoreSettings`. The store changes values in it, such as the order and colors of lists; saving them is up to the caller.

| Module | Content |
| --- | --- |
| `store` | The store with all operations. Its events: `update`, `writing`, `unblocked`, `undone`, `undo-failed`, `pinned`, `save-failed`, `log-failed`, `keep-failed` |
| `settings` | The settings the store reads, and their defaults |
| `tasks/` | Rules for changing single tasks, and the frontmatter of a file |
| `batchEdit` | Changing many tasks at once |
| `blockers/` | Which tasks wait for others |
| `goals` | Goal notes and their properties |
| `contexts` | Finds a context by its name |
| `lists/` | Names, folders, colors, defaults and figures of lists |
| `history/` | The deleted tasks file and the activity log |
| `focusLog` | The lines of the focus log |
| `writeActivity` | Tells when writes take long |

The tests here cover the modules around the store. The store itself is tested in the plugin (`packages/plugin/test`), with an in-memory vault.
