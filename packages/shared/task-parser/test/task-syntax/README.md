# Task syntax fixtures

Each `.yaml` file in [`fixtures/`](fixtures/) lists task lines as they stand in a list file, and what the plugin must
read from them. [`task-syntax.test.ts`](task-syntax.test.ts) runs every line through `parseTaskLine` as its own test,
named `<file>: <description> > <group> > "<input>"`, with the English field names. The syntax is that of the
[quick-add fixtures](../quick-add/README.md).

```bash
pnpm -C packages/shared/task-parser test test/task-syntax
```

## Example

```yaml
description: Dates, times and flags written with emojis

groups:
  # @tg: verifies:: [[openspec:task-file-format#Date attributes in a task line]]
  - name: Dates and times
    cases:
      - input: ["- [ ] a 📅 2026-12-03", "- [ ] a ⏳ 2026-12-03"]
        expect: { title: a, due: 2026-12-03 }
      - input: "- [x] a ⏰ 9:30 ✅ 2026-12-05"
        expect: { title: a, status: done, time: "09:30", completedAt: 2026-12-05 }

  - name: Left alone
    cases:
      - input: "- [ ] a 📅 tomorrow"
        expect: {}
      - input: "* [ ] star"
        task: false
```

## Keys

The file holds `description`, `date_emoji` and `groups`. Each group holds `name`, `description`, `date_emoji` and
`cases`. Each case holds `input`, `date_emoji`, `task`, `expect` and `known_failure`. Unknown keys are rejected.

| Key | Where | Meaning |
| --- | --- | --- |
| `description` | file, group | One line; the file's is shown in the test names. |
| `date_emoji` | file, group, case | The "Date emoji" setting, `📅` (default) or `⏳`. A group's or case's value replaces the one above it. Test names show it when it differs from the file's. |
| `name` | group | Shown in the test names. |
| `input` | case | The whole line with its dash and status box, or a list of lines that must all give the same result (one test each). Always quote it; use single quotes for lines with `"`. |
| `task` | case | `false` for a line that is not a task. It then has no `expect`. |
| `expect` | case | The expected result, see below. `{}` or no `expect` means nothing is recognized. |
| `known_failure` | case | Why the case fails: it exposes a known bug, listed in `bugs-to-fix.md`. The test then passes as long as the case fails. |

## `expect` is strict

`expect` is compared with the whole result. A field it leaves out must come out empty:

| Field | Default |
| --- | --- |
| `title` | the line without its dash and status box, trimmed (nothing was removed) |
| `status` | `open`; otherwise `done` or `failed` |
| `createdAt`, `startDate`, `due`, `deadline`, `since`, `completedAt` | none; otherwise `YYYY-MM-DD` |
| `time` | none; otherwise `"HH:MM"` (quote it) |
| `repeat` | none; otherwise the rule, e.g. `every 2 weeks` |
| `important`, `urgent`, `shelved`, `proposed` | `false` |
| `postponed` | `0` |
| `order` | none; otherwise the number |
| `estimate`, `spent` | `0`; otherwise the minutes |
| `tags` | `[]` |
| `goals`, `blockedBy` | `[]`; otherwise the links without brackets |
| `waiting` | `[]`; otherwise names and wikilinks as written (quote the links) |
| `links`, `sources` | `[]`; otherwise the links as written (quote them) |
| `blockId` | none; otherwise the id without `^` |
| `placeholders` | `{}`; otherwise the placeholder per attribute, e.g. `{ time: "{{time}}" }` |

## Syntax inside other syntax

The `inside-*.yaml` files put every kind of syntax inside a wikilink, a Markdown link, an inline field and a template
placeholder, one line per kind, and some of it inside an address, where none of it may be read. When a task line gets a new attribute, add it to each of
these files as well as to the file for its own kind.

## Linking cases to the spec

`# @tg: verifies::` comments work as in the [quick-add fixtures](../quick-add/README.md#linking-cases-to-the-spec).
