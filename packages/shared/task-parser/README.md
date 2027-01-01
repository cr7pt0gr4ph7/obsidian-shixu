# Task parser

Reads and writes tasks as Markdown, and reads what is typed into quick add. It needs no Obsidian.

```ts
import { parseTaskLine, serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import { parseSmartInput, setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";

const task = parseTaskLine("- [ ] Write report 📅 2026-12-24 ⏰ 09:30 #work")!; // task.due === "2026-12-24"
serializeTask({ ...task, status: "x" });

setQuickAddLanguages(["en"]);
parseSmartInput("Write report tomorrow 3pm #work"); // { title: "Write report", due: …, time: "15:00", tags: ["work"], … }
```

| Folder or module | Content |
| --- | --- |
| `model`, `tree`, `taskDates`, `taskLinks` | The task, its subtasks, the day it is planned for, and its links |
| `fieldNames` | Built-in and configured names of inline fields |
| `format/` | Task lines, list files, frontmatter and the clipboard; `format/options` sets how they are written |
| `text/` | Links, tags, placeholders and repeat rules inside a text |
| `quickAdd/` | Dates, times, priorities and fields in what is typed as a new task |

Which field names, emojis and languages are in use is set once with functions such as `setFieldNames` and applies to all callers. Tests reset these choices in `test/setup.ts`.

The YAML files in [`test/quick-add/`](test/quick-add/README.md) and [`test/task-syntax/`](test/task-syntax/README.md) are tests that can be written without code.
