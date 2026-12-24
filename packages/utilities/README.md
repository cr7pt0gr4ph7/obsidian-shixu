# Utilities

Small helpers without anything specific to tasks or Obsidian, shared by the other packages.

```ts
import { addMonthsClamped, fmtDate, parseDate } from "@quiet-tasks/utilities/dates";

fmtDate(addMonthsClamped(parseDate("2026-01-31")!, 1)); // "2026-02-28"
```

| Module | Content |
| --- | --- |
| `collections` | Moving and toggling members of lists and sets |
| `dates` | Reading, writing and calculating with calendar dates (`2026-12-24`) |
| `duration` | Durations such as `1h30m`, and the clock of a running timer |
| `paths` | The parts of a vault path |
| `text` | Escaping text for regular expressions |

Each module is imported by its name; there is no index.
