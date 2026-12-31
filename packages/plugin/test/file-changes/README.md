# File change fixtures

Each `.yaml` file in [`fixtures/`](fixtures/) describes one test of how the plugin rewrites list files: the list files
before, the changes to perform, and the list files after. [`file-changes.test.ts`](file-changes.test.ts) runs every
fixture:

1. It writes each file's `before` text into a fake vault, under the task folder (`Projects/Tasks/` with the default
   settings).
2. It loads the vault into a real `TaskStore`, as the plugin does at startup.
3. It performs each change by calling the store's public methods (`addTask`, `update`, `toggle`, `remove` or
   `moveTask`), one after the other.
4. It compares each file with its `after` text, and checks that no other list file was created.
5. If the fixture has a `tasks:` block, it compares the tasks the store read before the changes, and the tasks a new
   store reads from the files after them, with that block.

```bash
pnpm -C packages/plugin test test/file-changes
```

## Example

```yaml
# @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Paragraph between tasks]]
description: Completing a task keeps a paragraph between tasks unchanged
changes:
  - type: complete
    text: "- [ ] b"
files:
  Home.md:
    before: |
      # Home

      - [ ] a

      Some remark
      - [ ] b
    after: |
      # Home

      - [ ] a

      Some remark
      - [x] b ✅ 2026-12-05
```

## Top-level keys

| Key | Required | Meaning |
| --- | --- | --- |
| `description` | no | One line, shown as the test's name after the file name. |
| `known_failure` | no | Why the fixture fails: it exposes a known bug, listed in `bugs-to-fix.md`. The test then passes as long as the fixture fails, like tests marked with `expectFailure`. Remove the key and the bug's entry once it passes. |
| `now` | no | Local date and time of "today": `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM`. Default `2026-12-05T10:00`, a Saturday. Only `Date` is faked; timers run normally. |
| `settings` | no | Plugin settings over the English defaults (`[important::yes]` field names, `📅` dates), e.g. `dayEmoji: "⏳"` or `emojiFields: { goal: true }`. `setCreatedDate` defaults to `false` here, so added tasks get no `➕` date unless a fixture turns it on, and `subtaskIndent` to `"2-spaces"`, so subtasks are written two spaces deeper per level. `emojiFields` is off for the priorities, `shelved`, goals, blockers and links, so these are written as fields. |
| `changes` | yes | The changes, performed in order. |
| `files` | yes | The list files, by path relative to the task folder (`Home.md`, `Work/Projects.md`). The list's name is the path without `.md`. |
| `tasks` | no, but every fixture has one | The tasks the plugin recognizes in each file before and after the changes. Put it last. |

Each entry under `files` has:

| Key | Required | Meaning |
| --- | --- | --- |
| `before` | yes | The file's text before the changes. |
| `after` | no | The file's exact text after all changes. Leave it out when the file must not change. |

Write both as YAML literal blocks (`|`). They keep the line breaks and end with exactly one newline, like the files
the plugin writes. Use `|+` to keep extra empty lines at the end of a `before` text.

## Recognized tasks

The `tasks:` block lists, for `before` and for `after`, every file of the fixture with its task tree. Use `[]` for a
file without tasks.

```yaml
tasks:
  before:
    Home.md:
      - title: a
        due: 2026-12-05
        note:
          - first note line
        subtasks:
          - title: a1
            status: x
            completedAt: 2026-12-04
  after:
    Home.md: []
```

A task is listed with its `title` and only the fields that differ from a new open task: `status` (`x` or `"-"`),
`createdAt`, `startDate`, `due`, `time`, `repeat`, `important`, `urgent`, `completedAt`, `postponed`, `order`, `tags`
`note`, `blockId` and `goals` (the text of each goal link), then its `subtasks`. The `before` side is what the store read from the `before` texts. The `after` side
is read by a new store from the files as the changes left them, so it also checks that the written files read back
as intended.

## Fuzz fixtures

Files named `fuzz-*.yaml` mix many Markdown features into one list file to find what the parser and the writer get
wrong: Obsidian's syntax (frontmatter, wikilinks and embeds, callouts, comments, highlights, math, footnotes, block
ids, tags), CommonMark and GFM blocks (tables, fenced and indented code, HTML blocks, setext headings, other kinds of
lists), icon shortcodes such as `:LiRocket:` and `:smile:`, other scripts and unusual task lines. Review their `after`
texts and `tasks:` lists line by line against the spec before adding one.

## Finding a task

Every change except `add` names the task it works on, and `move` also names where the task goes. A task is found by
one of these:

| Key | Meaning |
| --- | --- |
| `text` | Text contained in the task's line, e.g. part of its title, a tag or `- [ ] b`. Prefer this. It must match exactly one task line. A match in a note or in text outside tasks doesn't count. |
| `line` | The 1-based line number of the task line, counted in the file as the changes before this one left it. |
| `file` | The file to look in. Needed with `line` when the fixture has more than one file. With `text`, it narrows the search. |

A `text` that matches no task line or several task lines stops the test, and the error lists the matching lines.

## Changes

| `type` | Other keys | Store call |
| --- | --- | --- |
| `add` | `data` (with `title`), optional `file`, optional `parent` | `addTask(list, data.title, parent?, defaults)` |
| `update` | a task, `data` | `update(id, data)` |
| `complete` | a task (must be open) | `toggle(id)` |
| `fail` | a task (must be open) | `toggle(id, true)` |
| `reopen` | a task (must be completed or failed) | `toggle(id)` |
| `delete` | a task | `remove(id)` |
| `move` | a task, and one of `before`, `after` or `to` | `moveTask(id, list, beforeId, toEnd)` |
| `reorder` | a task, and one of `before` or `after` | `reorderSibling(id, targetId, after)` |
| `move-block` | `tasks` (a list of tasks), optional `before`, `after` or `to`, optional `keyboard` | `moveBlock(ids, list, ref)`; with `keyboard: true` inside `groupUndo`, as keyboard moves are |
| `paste` | `cut` (a list of tasks) or `lines` (clipboard text), optional `after`, `to` and `data` | `pasteTasks(spec)` |
| `pin` | a task, optional `random` | `pin(id)`: gives the task a block id. Its six characters come from `random` (default `k3m9q2`), repeated if the store draws more, e.g. after a clash with a block id in the file. |
| `edit` | a task, `data`, optional `to` | `edit(id, data, list?)`: changes several fields and moves the task to the end of the list `to` names, as one undo step (the plugin API's `update`) |
| `undo` | none | `undo()`. It takes back the newest change that is not undone yet; there must be one. |

`data` holds task fields, as in `TaskNode`: `title`, `status`, `createdAt`, `startDate`, `due`, `time`, `repeat`,
`important`, `urgent`, `completedAt`, `postponed`, `order`, `tags` (without `#`), `note` (a list of lines), `blockId`
(without `^`) and `goals` (link texts, e.g. `Ship v2`). Dates
are `YYYY-MM-DD` and times `HH:MM`.

### `add`

```yaml
- type: add
  file: Work.md            # which list; not needed when the fixture has one file, or with parent:
  parent: { text: report } # optional: add as the last subtask of this task
  data:
    title: call the bank   # typed text: quick add reads dates, tags and priorities in it
    due: 2026-12-07
    tags: [errands]
```

The store appends the task to the end of the list, or to the end of the parent's subtasks. `data.title` goes through
quick add, as if the user typed it in the "New task" dialog. Fields that `addTask` takes as defaults (`startDate`,
`due`, `time`, `repeat`, `important`, `urgent`, `tags`, `note`, `status`, `completedAt`) are passed to it. Other
fields (`order`, `postponed`, `createdAt`) are set by an `update` right after the task is added.

### `update`

```yaml
- type: update
  text: Parent
  data: { title: Renamed parent, due: 2026-12-06 }
```

This is the store's `update`, so its side effects apply. For example, moving `due` to a later date adds to
`[postponed::N]`.

### `move`

```yaml
- type: move
  text: report
  before: { text: retro, file: Work.md }   # right above this top-level task, in its list
# or
  after: { line: 5 }                       # right below this top-level task, and its subtasks
# or
  to: { file: Work.md }                    # to the end of this list
```

The task is moved with its note and subtasks. The store can only place a task among top-level tasks, so `before` and
`after` must name a top-level task. Naming a subtask stops the test with an error. The task being moved can be a
subtask: it leaves its parent and becomes a top-level task at the new place, with its own note and subtasks.

### `reorder`

```yaml
- type: reorder
  text: paint wall
  before: { text: buy paint }   # right above this sibling
# or
  after: { text: buy paint }    # right below this sibling, and its subtasks
```

Moves a task among its siblings, e.g. a subtask among the other subtasks of its parent, with its note and subtasks, as
reordering in the detail drawer does. Naming a task that isn't a sibling, or a place that doesn't change the order,
stops the test with an error.

### `move-block`

```yaml
- type: move-block
  keyboard: true             # optional: one undo step with the next keyboard move of the same tasks
  tasks:                     # top-level tasks, moved together in this order
    - text: "- [ ] b"
    - text: "- [ ] d"
  before: { text: "- [ ] a" } # right above this top-level task, in its list
# or
  after: { text: "- [ ] c" }  # right below this top-level task
# or
  to: { file: Work.md }       # to the end of this list
```

Without `before`, `after` or `to`, the tasks go to the end of the first task's list. A move that changes nothing stops
the test with an error.

### `paste`

```yaml
- type: paste
  cut:                       # the tasks of a pending cut, moved to the paste target
    - text: Plan
# or
  lines: |                   # clipboard text: task lines pasted as new tasks
    - [ ] x
  after: { text: "- [ ] a" } # optional: right after this task (as a sibling of a subtask)
  to: { file: Home.md }      # optional: a list target
  data: { due: 2026-12-06 }  # optional: what the target sets: due (a day), time (an hour slot), important and urgent (a quadrant)
```

New tasks without a list target go to the list of `after`, else to the first file of the fixture.

### `undo`

```yaml
- type: complete
  text: "- [ ] a"
- type: undo
```

Each `undo` takes back one change, newest first, and the store reloads the files it restored. A fixture whose files
end as they started can leave out every `after`.

## Linking a fixture to the spec

A fixture that proves a spec scenario says so in a comment at its top, as a test does in code:

```yaml
# @tg: verifies:: [[openspec:task-file-format#Text outside tasks is kept#Paragraph between tasks]]
```

`tg trace` lists the fixture next to the other tests of that scenario.
