# Task query

The search query language of Quiet Tasks: reads a query, writes it back, and finds the tasks it matches. It needs no Obsidian.

```ts
import { compileQuery, matches, parseQuery, serializeQuery } from "@quiet-tasks/task-query";

const query = parseQuery("#work is:important date:<=today -waiting:Alice");
serializeQuery(query); // the query in its canonical form
```

| Module | Content |
| --- | --- |
| `types` | The tree of a query |
| `parse` | Reads a query and names its problems. The core syntax comes from [`@quiet-tasks/query-parser`](../query-parser/README.md) |
| `serialize` | Writes a tree as text |
| `dateValue` | Dates in queries, such as `today`, `next week` or `>=2026-12-01` |
| `match` | Compiles a tree and matches tasks |
| `contextTags` | Which tasks belong to a context |
| `api` | The query functions other plugins can call |

What depends on other notes (goals, people, blockers) is asked of the caller through `QueryFacts`.
