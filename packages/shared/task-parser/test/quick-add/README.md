# Quick-add fixtures

Each `.yaml` file in [`fixtures/`](fixtures/) lists texts typed as a new task's title, and what quick add must
recognize in them for a given set of quick-add languages and a given "today". [`quick-add.test.ts`](quick-add.test.ts)
runs every input through `parseSmartInput` as its own test, named `<file>: <description> > <group> > "<input>"`.

```bash
pnpm -C packages/shared/task-parser test test/quick-add
```

## Example

```yaml
# @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats]]
description: German keywords, times and dates
today: 2026-12-05        # Saturday
languages: [de]

groups:
  - name: Keywords
    cases:
      # @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#German sentence]]
      - input: "Bericht morgen um 15 Uhr wichtig #arbeit"
        expect: { title: Bericht, due: 2026-12-06, time: "15:00", important: true, tags: [arbeit] }

  # @tg: verifies:: [[openspec:quick-add-parsing#German keywords and formats#Spelling without umlauts]]
  - name: Spelling without umlauts
    cases:
      - input: [uebermorgen, übermorgen]
        expect: { due: 2026-12-07 }

  - name: Left alone
    cases:
      - input: [x 30.2., Morgenrunde]
        expect: {}
      - input: Bericht morgen
        languages: [zh, en]
        expect: {}
```

## Keys

The file holds `description`, `today`, `languages` and `groups`. Each group holds `name`, `description`, `today`,
`languages` and `cases`. Each case holds `input`, `today`, `languages`, `expect` and `known_failure`. Unknown keys
are rejected.

| Key | Where | Meaning |
| --- | --- | --- |
| `description` | file, group | One line; the file's is shown in the test names. |
| `today` | file, group, case | The date the input is parsed on, `YYYY-MM-DD`. Default `2026-12-05`, a Saturday. A group's or case's value replaces the one above it. |
| `languages` | file, group, case | The enabled quick-add languages (`zh`, `en`, `de`); `[]` for none. Required on one of the three levels. Test names show the languages and date of a case whose values differ from the file's. |
| `name` | group | Shown in the test names. |
| `input` | case | The typed text, or a list of texts that must all give the same result (one test each). Quote texts containing ` #`, `: ` or starting with `#`, `!` or a space. |
| `expect` | case | The expected result, see below. `{}` or no `expect` means nothing is recognized. |
| `known_failure` | case | Why the case fails: it exposes a known bug. The test then passes as long as the case fails, like tests marked with `expectFailure`. |

## `expect` is strict

`expect` is compared with the whole result. A field it leaves out must come out empty:

| Field | Default |
| --- | --- |
| `title` | the input, trimmed (nothing was removed, or only keywords were typed) |
| `due` | none; otherwise `YYYY-MM-DD` |
| `deadline` | none; otherwise `YYYY-MM-DD` |
| `time` | none; otherwise `"HH:MM"` (quote it) |
| `repeat` | none; otherwise the rule, e.g. `every 2 weeks` |
| `important`, `urgent` | `false` |
| `tags` | `[]` |
| `estimate` | `0`; otherwise the minutes |
| `waiting` | `[]`; otherwise names and wikilinks as written (quote the links) |
| `since` | none; otherwise `YYYY-MM-DD` |
| `blockedBy` | `[]`; otherwise the links without brackets |
| `links` | `[]`; otherwise the links as written (quote them) |

## Linking cases to the spec

`# @tg: verifies::` comments link fixtures to the requirements and scenarios they prove; `tg trace` reads them like
those in test code. Put a comment directly above the case or group that matches a scenario one to one (same inputs,
same results), and a requirement's comment above the group that covers it. Put it at the top of the file only when
it applies to the whole file.
