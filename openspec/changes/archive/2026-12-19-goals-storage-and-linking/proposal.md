## Why

The plugin organizes tasks by list, tag, day and priority. None of these says what the tasks add up
to: a user with a goal for the quarter ("Ship version 2", "Read 12 books") has no place for it and
cannot mark which tasks serve it. This change gives a goal a place in the vault and lets tasks link
to it. It is the first of five changes; the "Goals" section, the goal filter, lists linked to a goal
and a measure updated by hand follow in their own changes.

## What Changes

- A goal is a note: every Markdown file in a new "Goal folder" (`Projects/Goals`, or `Quiet Tasks/目标`) is a
  goal named like the file. Its frontmatter can hold a period (`period: 2027-Q1`, or `start:` /
  `end:` dates), a state (`state: reached`), a target number and a unit. The rest of the note is the
  user's.
- A task or subtask links to a goal with a wikilink in an inline field,
  `- [ ] Write release notes [goal::[[Ship v2]]]`. A line can name several goals. The link is a real
  Obsidian link, so the goal note lists its tasks under "Backlinks".
- With "Use emoji shorthands" on, goal links are written as `🎯[[Ship v2]]`, one per goal. Both
  forms are always read, and one field may list several links, `[goal::[[Ship v2]], [[Learn Rust]]]`.
- Task rows show a chip per goal (`◎ Ship v2`) after the tags.
- The detail drawer and the "New task" dialog get a "Goals" input with suggestions and "New goal",
  which creates the goal note at once.
- The next occurrence of a repeating task keeps its goals.
- Settings: "Goal folder" under "General"; under "Markdown fields" the name of the goal field, the
  names of the goal properties and, directly under the state property, the three state words.
- Goal notes are neither memos nor lists when the folders are nested.

Not in this change: the "Goals" section and all progress figures (`2026-12-19-goals-section`),
filtering by goal and setting goals from the task menu or in batch mode
(`2026-12-19-goal-filter-and-batch`), linking a whole list (`2026-12-19-list-goal-link`).

## Capabilities

### New Capabilities

- `goals`: what a goal is in the vault, how its properties are read, how tasks link to goals and how
  the links are shown and edited.

### Modified Capabilities

- `task-file-format`: new requirements "Goal field" for `[goal::[[Name]]]` and "Goal emoji shorthand"
  for `🎯[[Name]]` in task lines.
- `settings`: new requirements "Goal folder setting", "Goal field and property name settings" and
  "Initial goal settings".
- `memos`: new requirement "Goal notes are not memos".
- `task-lists`: new requirement "Goal notes are not lists".
- `task-operations`: new requirement "Next occurrence keeps goals".

## Impact

- Users: a new folder appears in the vault once the first goal is created. Lines that already
  contain a hand-typed `[goal::[[Name]]]` or `🎯[[Name]]` lose it from the title and show a chip; the field moves to
  its fixed place in the line the next time the list is saved.
- Code: `src/store.ts` (`parseTaskLine`, `serializeTask`, the field name patterns, a goal index read
  from the goal folder next to the memo index), `src/settings.ts`, `src/settings-compat.ts`,
  `src/settings-view.ts`, `src/view/task/TaskRow.svelte`, `src/view/task/TaskDetail.svelte`,
  `src/view/modals/AddTask.svelte`, a new suggester in `src/view/suggest/`, both locale files.
- lat.md sections touched: [[data-model#Field names]], [[data-model#Task]], [[data-model#Memo]],
  [[view#Task row]], [[task-lifecycle#Creating a task]], [[task-lifecycle#Editing a task]],
  [[settings#Settings and language]]; new sections for the goal and the goal link in
  `lat.md/data-model.md`.
- Decisions and constraints that bind the area: [[decisions#Plain Markdown as the only data store]],
  [[decisions#Configurable field names]], [[decisions#Configured field names shadow built-in names]],
  [[decisions#Read leniently, write canonically]], [[decisions#Settings never rewrite list files]],
  [[decisions#Freeze defaults on first launch]], [[decisions#New lists from the list input right away]],
  [[decisions#Next occurrence as a new copy]], [[decisions#Task identity from content]],
  [[constraints#Inline field syntax]], [[constraints#Tasks plugin task format]],
  [[constraints#Obsidian tag syntax]],
  [[constraints#Portable file names]], [[constraints#Vault files change outside the plugin]].
- Requirements added: [[openspec:goals#Goal notes]], [[openspec:goals#Goal properties]],
  [[openspec:goals#Goal period]], [[openspec:goals#Goal state]], [[openspec:goals#Goal names]],
  [[openspec:goals#Goal links of a task]], [[openspec:goals#Goal chips on task rows]],
  [[openspec:goals#Goals in the drawer]], [[openspec:goals#Goal suggestions]],
  [[openspec:goals#Goals in the new task dialog]], [[openspec:goals#Goal notes change outside the plugin]],
  [[openspec:task-file-format#Goal field]], [[openspec:task-file-format#Goal emoji shorthand]],
  [[openspec:settings#Goal folder setting]],
  [[openspec:settings#Goal field and property name settings]], [[openspec:settings#Initial goal settings]],
  [[openspec:memos#Goal notes are not memos]], [[openspec:task-lists#Goal notes are not lists]],
  [[openspec:task-operations#Next occurrence keeps goals]].
