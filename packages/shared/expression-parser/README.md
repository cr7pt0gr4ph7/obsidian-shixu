# Expression parser

Reads and evaluates template expressions, the text inside `{{…}}`: calculations with numbers, dates, times and durations.

```ts
import { createFields, evaluateExpression, parseExpression, Temporal } from "@quiet-tasks/expression-parser";

const fields = createFields([
  ["due date", Temporal.PlainDate.from("2026-12-24")],
  ["start", Temporal.PlainTime.from("09:30")],
]);

evaluateExpression(parseExpression("due_date ~ start - 1h30m"), { fields }); // PlainDateTime 2026-12-24T08:00
evaluateExpression(parseExpression("endofweek(due_date)"), { fields }, { weekStartsOn: "sunday" }); // PlainDate 2026-12-26
```

| Folder | Content |
| --- | --- |
| `src/nodes/` | The syntax tree, and the names of functions and units |
| `src/parser/` | Lexer and parser: `parseExpression(text)` |
| `src/eval/` | Evaluator: `evaluateExpression(node, context, options)` |

## Values

| Type | In an expression | Value |
| --- | --- | --- |
| Number | `1000`, `1_000_000`, `0x10`, `1.05`, `1e-10` | `number` |
| Duration | `90m`, `1h30m`, `1.5 hours`, `1y 2M` | `Temporal.Duration` |
| Text | `"text"`, `'text'` | `string` |
| Boolean | `true`, `false` | `boolean` |
| Date | from fields only | `Temporal.PlainDate`, `PlainDateTime` or `ZonedDateTime` |
| Time | from fields only | `Temporal.PlainTime` |

`M` is a month and `m` a minute. `Temporal` is the engine's own or, where it has none, a polyfill.

## Operators

From the weakest to the strongest: comparisons (`=` `==` `!=` `<>` `<` `>` `<=` `>=`), `+` `-`, `*` `/`, `-` and `!` before a
value, `**`, `~`. The last one replaces the time of a date: `date ~ time`. The combinations of types that each operator accepts
are in the [specification](../../../openspec/specs/template-expressions/spec.md).

## Functions

- `round(value, [precision])`, `floor(…)`, `ceil(…)`: to a multiple of `precision`, which has the type of `value`:
  `round(3.14159, 0.01)` is 3.14 and `round(100m, 1h)` is 2 hours. Durations need a precision.
- `startofweek(date)`, `endofweek(date)`, and the same for `month` and `year`: a day, or for a date with a time the first or
  last moment of that day.

## Formats

An expression can end with `:` and a format for its date or time: `due_date - 1d:D MMM`. The value is then a text. The format is
everything after the first `:` outside of a quoted text. `options.formatDate(date, format)` writes it, so the kind of format is up
to the caller; the plugin uses Moment.js.

## Fields

`context.fields.get(name)` is all that an expression sees of its surroundings. It is asked for each name in the expression and
returns the value, or `undefined` when there is no such field. `createFields` makes it from names and values, with
characters that expressions use otherwise replaced by `_` (`toFieldName`). There is no `now` or `today` unless a field has that
name, so the value of an expression depends only on what it is given.

## Errors

Both functions throw an `ExpressionError` whose `message` is a sentence for the author of the expression, with `start` and `end`,
the part of the text it is about, and the `kind` `"syntax"` or `"evaluation"`.

The package is consumed as TypeScript source inside the workspace; it has no build output.
