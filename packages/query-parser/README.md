# Query parser

Reads the core syntax of a search query into a syntax tree: words, phrases, regular expressions, groups, `OR`, `-`,
square brackets and operators. It does not know what an operator means or which ones exist; the caller passes the
operators it has. Reading never fails.

```ts
import { createQueryParser } from "@quiet-tasks/query-parser";

const parse = createQueryParser([
  { name: "title", acceptsSubexpressions: true, acceptsValues: true },
  { name: "tag", acceptsSubexpressions: false, acceptsValues: true },
]);

parse('title:(bank OR "tax office") -tag:#later');
```

| Syntax | Node |
| --- | --- |
| `word`, `two\ words` | `word` |
| `"a string with spaces"` | `phrase` |
| `/v\d+/` | `regex` |
| `(a b)` | `group` |
| `a b` | `and` |
| `a OR b` | `or` |
| `-a` | `not` |
| `[name]`, `[name:value]`, `[name::value]` | `bracket` |
| `name:word`, `name:"a string"`, `name:/regex/`, `name:(a query)` | `operator`, when `name` is in the list |

- **Operator definitions.** `acceptsSubexpressions` allows `name:(…)`, `acceptsValues` allows a word, phrase or regular
  expression. A form that the operator does not accept is still read, and the node's `problem` says so. Parentheses
  around a single value are the value: `tag:(x)` counts as `tag:x`.
- **Names** ignore case. A name that is not in the list is text, so `https://example.com`, `10:30` and `foo:bar` are
  words. Names must not contain colons, spaces, tabs or other whitespace, quotes, parentheses or backslashes, nor start
  with `-`, `/` or `[`; `createQueryParser` throws for such a name.
- **Positions.** Every node has its `start` and `end` in the text, and its `text` with the closing characters added that
  the end of the query left out.

The package is consumed as TypeScript source inside the workspace; it has no build output and no dependencies.
