# Task templates

Makes tasks and lists from the templates of a vault, and templates from tasks and lists. A template is a file in the format of a list, whose dates and texts can hold placeholders (`📅 {{date+3d}}`, `{{title}}`).

```ts
import { matchTemplates, taskFromTemplate, taskTemplates } from "@quiet-tasks/task-templates/templates";

const [template] = matchTemplates(await taskTemplates(store), ["trip"]);
const task = taskFromTemplate(template.task, "2026-12-24", { list: "Private", created: null, weekStartsOn: "monday" });
```

| Module | Content |
| --- | --- |
| `templates` | Reading the templates, using them for a task or a list, and saving a task or a list as one |
| `placeholders` | Filling in placeholders, and the template's day that gives a date |
| `expressions` | The value of a placeholder's expression, read by [`@quiet-tasks/expression-parser`](../expression-parser/README.md), with dates in the formats of Obsidian's Moment.js |

It needs Obsidian for reading files, as [`@quiet-tasks/task-store`](../task-store/README.md) does, and for Moment.js. The dialogs and suggestions are in the plugin.

The tests here cover placeholders and expressions. Templates in a vault are tested in the plugin (`packages/plugin/test/ui/templates.test.ts`).
