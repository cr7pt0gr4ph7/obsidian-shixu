## Context

All data lives in Markdown files ([[decisions#Plain Markdown as the only data store]]). Tasks are
lines in list files; memos are a second kind of file with their own folder. A goal needs a name, a
period, a state and optionally a target, and tasks from any list must be able to point at it.

Today an unknown inline field stays part of the title: `- [ ] a [goal::[[Ship v2]]]` is read and
written back unchanged, with the field shown as raw text in the row. So existing lines are safe; the
work is to recognize the field.

## Goals / Non-Goals

**Goals:** a goal the user can open and write in; links that Obsidian itself understands; no new
syntax beyond what Dataview users know; every name in a file configurable.

**Non-Goals:** progress, the "Goals" section, filtering, list-level links (later changes); a quick-add
token for goals (lists have none either); dragging a task onto a goal.

## Decisions

### A goal is a note in a goal folder

Every Markdown file in the goal folder is a goal; the file name is the goal's name, and the period,
state, target and unit are frontmatter properties.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[data-model#Memo]] (the model of a second kind of file with its own folder)

Rejected: a tag convention (`#goal/ship-v2`) has nowhere to keep the period and target, mixes with
the "Tags" group, and a rename means editing every task. Rejected: one "Goals" file with a line per
goal gives no backlinks, no room to write, and renaming a goal breaks its links.

### Goal links are wikilinks in an inline field

A task names a goal as `[goal::[[Ship v2]]]`. Obsidian sees a normal link: backlinks, the graph and
link updates on rename work without the plugin. The "Blocked tasks and waiting for people" idea uses
the same shape (`[waiting::[[Alice]]]`), so one reader serves both.

- motivated_by:: [[constraints#Inline field syntax]]
- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]

Rejected: a plain-text value (`[goal::Ship v2]`) is shorter but is no link, so a rename would need
the plugin to rewrite list files. It is still read ([[decisions#Read leniently, write canonically]])
and written back as a wikilink.

### `🏁[[Name]]` is the emoji shorthand of the goal field

With "Use emoji shorthands" on, each goal link is written as `🏁[[Ship v2]]`; both forms are always
read, like `⏫` and `[important::yes]`. Chosen by the user. One field with several comma-separated
links (`[goal::[[A]], [[B]]]`, a Dataview list value) is read as well; the plugin writes one field
per goal.

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Read leniently, write canonically]]

Consequence (risk): the Tasks plugin uses `🏁` for its "on completion" action (`🏁 delete`, `🏁 keep`).
Shixu reads `🏁` as a goal only when a wikilink follows, and leaves `🏁 delete` in the title as
today. How the Tasks plugin treats a line with `🏁[[Name]]` must be checked in Obsidian before the
shorthand ships (task 3.4).

### A task can name several goals

The field may appear several times in a line; each is one link. Chosen by the user over "one goal per
task". Consequence (bad): lines get longer, and a task counts once for every goal it names.

### Subtasks can name goals

A subtask line can carry the field as well and then shows its own chip. How such a subtask is
counted is decided in `2026-12-19-goals-section`.

### The link text is kept as read

The plugin writes the wikilink as it read it (with a path or alias, if any) and only generates link
text for links it adds, using the text Obsidian generates for the note. So saving a list never
rewrites links the user or Obsidian wrote.

- motivated_by:: [[constraints#Vault files change outside the plugin]]

### Every name in a goal note is a setting, including the state words

The goal field, the six property names and the three state words (`active`, `reached`, `dropped`) are
settings with English and Chinese built-ins that are always read, like the task field names and the
word for "yes". Their initial values follow the same built-in set as the saved field names and are
saved at once.

- motivated_by:: [[decisions#Configurable field names]] {weight: primary}
- motivated_by:: [[decisions#Freeze defaults on first launch]]

Rejected: date properties (`reached: 2027-03-28`) instead of state words, and fixed English words.
Chosen by the user.

### "New goal" creates the note right away

Like "New list" in the list input, also in the "New task" dialog.

- motivated_by:: [[decisions#New lists from the list input right away]]

## Constraints

- [[constraints#Inline field syntax]] binds the goal field name: no `[`, `]`, `::` or line break.
- [[constraints#Portable file names]] binds goal names. Wikilink syntax adds `#`, `^`, `[` and `]`,
  which would cut or break the link. This is a new constraint to record: "Wikilink target syntax"
  (source: Obsidian internal links), constraining [[openspec:goals#Goal names]].
- [[constraints#Tasks plugin task format]]: `🏁` already has a meaning there ("on completion"); see
  the decision above. The constraint section should name it when this change is recorded.
- [[constraints#Obsidian tag syntax]]: a `#word` after a space inside a wikilink would be read as a
  tag; goal fields and shorthands are taken out of the line before tags are read, and goal names cannot contain `#`.

## Risks / Trade-offs

- A property name typed in a goal note under a previous custom name is no longer read after the
  setting changes, as with task fields. → The built-in names are always read.
- With Obsidian's "Automatically update internal links" off, renaming a goal note in the file
  explorer leaves the task links pointing at the old name; they then show as unknown goals. →
  "Rename goal" in the Goals section (next change) updates them itself.
- Without Dataview, the field shows as raw `[goal::Ship v2]` text in Obsidian's own editor and
  reading view. Accepted, as for the other inline fields.

## Open Questions

- Subtask goals can only be set in the Markdown file in this change; the task menu of
  `2026-12-19-goal-filter-and-batch` adds a way in the interface.
