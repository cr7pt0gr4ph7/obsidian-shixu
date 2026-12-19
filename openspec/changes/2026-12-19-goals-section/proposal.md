## Why

With `2026-12-19-goals-storage-and-linking` tasks can name goals, but nothing shows what the links
add up to. The user cannot see how far a goal is, how much time is left, what to do next for it, or
which goals got no attention.

## What Changes

- A new section "Goals" under "Planning", after "My month". It shows each active goal as a card:
  name, period, time left, a progress bar, the counts and its next open tasks.

  ```
  Goals                                          [+ New goal]
  ┌ Ship version 2 ───────────────── Q1 2027 · 6 weeks left ┐
  │ ████████░░░░  14 of 22 tasks                            │
  │ ○ Write release notes            Tue · Work             │
  │ ○ Fix sync bug                   Fri · Plugin           │
  ├ Read 12 books ────────────────── 2027 · 11 months left ─┤
  │ █████░░░░░░░  5 / 12 books                              │
  │ ○ Finish "Dune"                                         │
  ├ Half marathon ──── ⚠ Nothing completed for 3 weeks ─────┤
  │ ░░░░░░░░░░░░  0 of 4 tasks                              │
  │ ↻ Long run (Weekly)                                     │
  └ Past goals (3) ▸                                        ┘
  ```

- Progress counts the tasks that name the goal, and the subtasks that name it themselves. A goal with
  a target ("12 books") shows completed linked tasks against the target instead.
- A goal with no open task, or with nothing completed for a number of days (setting, 14 by default),
  is marked as neglected.
- When a goal's period ends nothing changes in the vault; the card offers "Reached", "Dropped" and
  "Extend". Reached and dropped goals move to "Past goals".
- "New goal" opens a dialog for the name, the period (year, quarter, month or a custom range), a
  target and a unit. The goal menu offers "Open note", "New task", "Edit goal", "Rename goal", the
  state changes and "Delete goal".
- Changes of a goal's properties are written into the goal note's frontmatter, line by line, and can
  be undone.

## Capabilities

### New Capabilities

None (`goals` is introduced by `2026-12-19-goals-storage-and-linking`, which this change builds on).

### Modified Capabilities

- `goals`: new requirements for the section, the cards, progress, the target, time left, neglected
  goals, the end of a period, past goals, creating, editing, renaming and deleting goals, and phones.
- `main-view`: "Sections" lists "Goals" under Planning.
- `sidebar`: "Section entries and counts" lists "Goals" under Planning.
- `settings`: new requirement "Neglected goals setting".
- `task-operations`: new requirement "Undo of goal changes".

## Impact

- Users: a new sidebar entry. Goal notes are written only when the user changes a goal in the plugin.
- Code: a new board `src/view/boards/GoalBoard.svelte` with its logic module, `src/view/sections.ts`,
  `src/view/rail/`, a new modal in `src/view/modals/`, goal figures next to `src/stats.ts`,
  `src/store.ts` (writing goal properties with `setFrontmatterProps`, undo snapshots that include goal
  notes, rename and delete), `src/settings.ts`, `src/settings-view.ts`, both locale files.
- lat.md sections touched: [[view#Section]], [[view#Task row]], [[data-model#Task#Top-level task]],
  [[task-lifecycle#Creating a task#Context defaults]], [[settings#Settings and language]]; a new
  section for the Goals section in `lat.md/view.md`.
- Decisions and constraints that bind the area: [[decisions#One view with sections]],
  [[decisions#Count top-level tasks in statistics]] (this change makes an exception, see `design.md`),
  [[decisions#Undo by file snapshots]], [[decisions#List appearance in the frontmatter]] (in-place
  frontmatter edits), [[decisions#Ignore own writes when syncing]],
  [[decisions#Next occurrence as a new copy]], [[decisions#Menu button for every context menu]],
  [[decisions#Plain Markdown as the only data store]], [[constraints#Touch devices and small screens]],
  [[constraints#Trash follows Obsidian]], [[constraints#Portable file names]].
- Requirements added: [[openspec:goals#Goals section]], [[openspec:goals#Goal card]],
  [[openspec:goals#Work items of a goal]], [[openspec:goals#Goal progress]],
  [[openspec:goals#Goal target]], [[openspec:goals#Time left]], [[openspec:goals#Next tasks of a goal]],
  [[openspec:goals#Neglected goals]], [[openspec:goals#End of a goal's period]],
  [[openspec:goals#Past goals]], [[openspec:goals#New goal dialog]], [[openspec:goals#Goal menu]],
  [[openspec:goals#Writing goal properties]], [[openspec:goals#Renaming a goal]],
  [[openspec:goals#Deleting a goal]], [[openspec:goals#Goals section on phones]],
  [[openspec:settings#Neglected goals setting]], [[openspec:task-operations#Undo of goal changes]].
  Modified: [[openspec:main-view#Sections]], [[openspec:sidebar#Section entries and counts]].
