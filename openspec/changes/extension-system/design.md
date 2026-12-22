## Context

The interfaces are in [`interfaces.ts`](interfaces.ts), and [`examples.ts`](examples.ts) has a small plugin
that uses five of the eight extension points. This file explains the choices. What the code does today
limits them:

- `TaskNode.repeat` is the rule as text. `nextOccurrence`, `humanRepeat` and `canonicalRepeat` each match the
  same regular expression again; any other text means "next day".
- `parseTaskLine` takes known attributes out of the line one by one. What nothing recognizes stays in the
  title and is written back, so unknown fields already survive a save.
- The codec's settings (field names, emoji) are module state set from the settings; a change re-reads the lists.
- Sections are a fixed list with `switch` statements in the body, the counts and the board classes.
- Rows are optimized: hundreds are drawn at once, and listeners or DOM work per row were removed on purpose.

Checked by running the current code:

| Line read | What the next save writes |
| --- | --- |
| `- [ ] Water plants 🔁 every week on Monday 📅 2026-12-21` | `- [ ] Water plants on Monday 📅 2026-12-21 🔁 every week` |
| `- [ ] Buy [effort::3] milk #home 📅 2026-12-21` | the same line |

Fields are safe without their extension. Repeat rules that start like a standard rule are not.

## Goals / Non-Goals

**Goals:** one registry for other plugins and for Shixu's own modules; no lost text when an extension is
missing or fails; independence from the order in which plugins load.

**Non-Goals:** a sandbox (Obsidian plugins can do anything anyway), a stable version 1 right away, replacing
built-in behavior from outside.

## Overview

```
other plugins ──► plugin.extensions.register(point, extension)
built-in modules ─► (same, through ModuleHost)      │
                                                    ▼
                                           ExtensionRegistry
        repeat-rule, task-field ──► list file codec, next occurrence   (lists are re-read)
        section, sidebar-item ────► sidebar, body, commands
        task-line, task-action ───► rows and task menu
        quick-add, task-editor ───► add field, "New task", detail drawer
```

## Decisions

### One registry with a typed map of extension points

`register(key, extension)` looks its type up in `ExtensionMap`, as proposed. The map is an interface instead
of a type alias, so a module can add a point of its own by declaration merging. `register` returns a
`Registration` with `unregister()` and `refresh()`: Shixu must hear when an extension's own data changes.

- Rejected: one function per point (`registerRepeatRule`, ...). Every new point would need new functions for
  registering, removing and listing.
- Ids are `<plugin id>.<name>` and unique per point; a taken id throws. Extensions are sorted by `order`, then
  id, never by load order, so two devices behave alike.

### A third object, `plugin.extensions`

- motivated_by: [[lat.md/decisions#Decisions#Plugin API and query functions as two objects]]. Registering is
  synchronous and takes callbacks; the API returns promises of plain data and is stable. `extensions` starts
  with `version: 0` and becomes 1 when at least one built-in module and one outside plugin use it.
- Extensions get tasks as the API's plain copies plus `fields`, and change them through `api`.
  motivated_by: [[lat.md/decisions#Decisions#API as a facade of plain copies]]. Copies are made on demand and
  cached until the task changes, because rows ask for them often.

### Extensions connect by an event, in any load order

Shixu sets `plugin.extensions` and in the same step triggers `shixu:extensions-ready` on the workspace. A
plugin connects at once if the object exists and otherwise on the event (`withShixu` in the examples). The
event also covers switching Shixu off and on, which empties the registry.

Registering or removing a `repeat-rule` or `task-field` re-reads the lists, as changed field names do.
`TaskStore.load` already writes queued saves first. Changes within one tick cause one re-read, and none
before the first load.

### The rule text stays the truth

`TaskNode.repeat` remains a string. `RepeatRules.parse` turns it into a rule object when one is needed, cached
by text. Files, undo, search (`repeat:`), the API and the clipboard need no change, and `serialize` is only
called for rules made in an editor or by quick add. Reading a rule never rewrites it.

- Rejected: a `RepeatRule` object in the task. Every copy, comparison and undo step would have to handle
  objects of code that may be gone.
- **Every text gives a rule.** The order is known rules, extensions, then `UnknownRepeatRule`. The third kind is
  an addition to the sketched `KnownRepeatRule` and `CustomRepeatRule`: it stands for text whose extension is
  missing, and `kind` tells the three apart. Extensions cannot redefine `every week`.
- **`occurrences()` is a generator with a context.** An iterable that ends expresses "until" rules, `completedOn`
  expresses "when done", and an `Occurrence` with its own `rule` expresses "5 more times". Shixu applies the
  one rule that matters to it, the first date after today, and moves the deadline along. It stops asking after
  a fixed number of dates, so an endless rule cannot hang Obsidian.

### Words after a standard rule belong to the rule

All text after `🔁` up to the next attribute or tag is offered to the parsers. If it only starts with a
standard rule, it becomes an `UnknownRepeatRule` that is kept whole and uses the standard rule for its dates.
`every week on Monday` then still repeats weekly without its extension.

- motivated_by: [[lat.md/constraints#Constraints#Tasks plugin task format]], whose rules look like this.
- Consequence: a title typed after the rule (`🔁 every week Water plants`) is read as part of the rule. That
  is already so for other custom rules, and Shixu itself never writes a title there. See question 1.

### Shixu owns the field syntax, the extension owns the value

A `task-field` gives a name, `parse` and `serialize` for the value. Finding, removing and writing
`[name::value]` stays in the codec, so an extension cannot break a line.

- motivated_by: [[lat.md/decisions#Decisions#Tasks plugin emoji syntax with inline fields]].
- Rejected: `parse(line)` and `serialize(task)` on the whole line. The result would depend on the order of the
  extensions, and one careless expression could eat another attribute.
- Fields are read before the tags and the repeat rule, and written after the links and before the completion
  date, sorted by id. The text read is written back unless the value was changed (`StoredField`).
- A name in use by a built-in or configured field wins over the extension
  ([[lat.md/decisions#Decisions#Configured field names shadow built-in names]]). The extension field is then
  inactive and the settings say why. It does not throw, because the user can cause the clash later.

### Sections draw into a plain element, rows only describe

A section gets an element and draws with any framework; Svelte components cannot be shared between separately
built plugins. `renderTasks` offers Shixu's own rows, so an extension board gets the menu, drag and drop and
batch mode without copying them.

A `task-line` item is data (text, icon, tooltip, tone). Shixu draws it, caches it, and keeps control over the
cost per row and the look on phones.

- Rejected: `mount(el)` per row. It would bring back the per-row work that was removed.

An unknown section saved as "Default view" shows "All", but the setting is kept: the extension may be missing
only on this device. `Section` gets the form `` `ext:${id}` `` for this.

### Failures fall back to what Shixu does without the extension

Every callback runs through `guard`. Errors are logged once per extension and callback and listed in the
settings; tasks and files are not touched.

| Fails | Result |
| --- | --- |
| `parse` of a rule or field | as if it was not recognized: rule kept as text, field stays in the title |
| `serialize` of a field | the text last read is written; a new value is refused |
| `occurrences` | the task is completed without a next occurrence, with a notice |
| `render`, `count`, `match`, `available` | nothing is shown or matched |
| `mount` | the section or editor shows a short error text |

### Built-in modules ship in `main.js`

Obsidian installs one `main.js` per plugin, so parts of Shixu that should be there by default cannot be files
of their own. A `ShixuModule` is a folder in `src/modules/` that attaches through the registry and can be
switched off, like Obsidian's core plugins. A module nobody needs by default can later move to a separate
plugin, because it already uses the same interfaces.

| Candidate | Fit |
| --- | --- |
| Tasks plugin rules (`on Monday`, `when done`) | Best first module: new, small, uses `repeat-rule` and `quick-add` |
| Memos | Good: little contact with tasks. Needs `section`; the memo folder is excluded from the lists in the store |
| Statistics, Activity | Good: mostly read. Need `section`; the activity log also needs change details that `on("change")` lacks |
| Waiting for | Possible: field, section, row item, action. "Actionable" is used by several boards |
| Goals | Later: used by the store, quick filters, dialogs and lists |
| Focus timer | Later: the store calls it on completing and deleting |
| Priority, dates, tags, subtasks, blockers | Stay in the core: sorting and boards depend on them |

## Further extension points

Not drafted. In the order I would add them:

1. `query-field`: `[effort:>3]` in the search. Without it, fields cannot be searched by value.
2. `task-event`: "completed", "moved", "deleted" with the tasks before and after, as notifications without a
   veto. Needed by the activity log and the focus timer.
3. `sort-mode` and `group-by`: sort and group boards by an extension's field.
4. `day-item`: read-only entries on the planning boards, e.g. calendar events or holidays.
5. `stats-card`: a card in "Statistics".
6. `link-type`: icon and field per kind of link; covers the deferred `custom-link-types`.
7. `importer`: more sources for the import.

Commands, settings tabs and status bar items need no point: Obsidian already lets every plugin add them.

## Order of work

1. Registry, `repeat-rule` with the known rules behind `RepeatRules`, and the fix for words after a rule.
2. `task-field`, `task-line`, `task-editor`, `quick-add` and `fields` in the API.
3. `section`, `sidebar-item`, `task-action`.
4. The first module (Tasks plugin rules), then "Memos" or "Statistics" as the test for sections.

## Open questions

1. May words after a standard rule always count as part of the rule? The alternative is to do so only before
   known words such as `on` and `when`, which protects titles typed after the rule but no other rules.
   Recommended: always.
2. Do the names of extension fields have to be configurable like the built-in ones? Recommended: not at first;
   `aliases` cover translations.
3. An action on a batch makes one undo step per task, as the API has no batch update. Add
   `api.updateMany(...)` with this change? Recommended: yes, with `task-action`.
4. Should the interfaces be published as an npm package with types? Recommended: when `version` becomes 1; until
   then authors copy the file.
