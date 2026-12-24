# Task views

Decides which tasks a view shows, in which order and with which figures. The main view, the Today panel, the status bar, the plugin API and the interface for apps outside Obsidian share it, so they agree. It needs neither Obsidian nor Svelte.

```ts
import { contextFilter, dayProgress, rowsOnDay, sortForDay, sortModeOf } from "@quiet-tasks/task-views/today";

const inContext = contextFilter(settings);
const rows = rowsOnDay(lists, "2026-12-24", true).filter((r) => inContext(r.task));
const shown = sortForDay(rows, sortModeOf(settings));
```

`settings` is a `TaskViewSettings`, which the plugin's settings extend.

| Module | Content |
| --- | --- |
| `settings` | The settings the views read |
| `store` | What the figures read from the task store |
| `order` | The sort modes and the manual order of a day |
| `sidebarSort` | The orders of contexts, lists and tags in the sidebar |
| `contexts` | Contexts: which tasks they hold, and changing the saved ones |
| `grouping` | Group headers between task rows |
| `today` | The tasks of a day, its progress, and the text of the status bar |
| `whatNow` | "What now?": the suggested tasks, their order and the reasons |
| `goalStats` | The figures of goals |
| `stats` | The figures of the statistics board, and the Markdown reports |
| `dateLabels` | Dates and repeat rules in the interface language |

The tests here cover the modules alone. How the views use them is tested in the plugin (`packages/plugin/test/ui`).
