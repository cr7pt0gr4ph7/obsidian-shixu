## Context

Goals are notes and tasks link to them (`2026-12-19-goals-storage-and-linking`). This change adds
the section that shows them. The view is one tab with sections ([[decisions#One view with sections]]);
"Statistics" and "Memos" are sections that are not task boards, and "Goals" is a third.

## Goals / Non-Goals

**Goals:** see every active goal's progress, time left and next step at a glance; notice goals that
got no attention; close a goal with one click.

**Non-Goals:** filtering the boards by goal and the sidebar badge (`2026-12-19-goal-filter-and-batch`);
lists linked to a goal (`2026-12-19-list-goal-link`); a number the user updates by hand
(`2026-12-19-goal-measure-by-hand`); goal history, charts and the weekly review.

## Decisions

### Goals and projects are different things in the interface

A project ("Project header for a list") is one list the user finishes by emptying it; its deadline
and bar sit at the top of that list. A goal is an outcome across lists; it is shown only in "Goals"
and as chips. A goal has no tasks of its own and a project has no period.

### Linked subtasks count toward goals

A subtask that names a goal itself is a work item of that goal. A subtask without a goal link stays a
step of its parent and is not counted. If a task and its subtask name the same goal, both count.

- -contradicts:: [[decisions#Count top-level tasks in statistics]] (an exception for goal progress
  only; sidebar counts, statistics and list progress still count top-level tasks)

Chosen by the user. Rejected: ignoring the field on subtasks; counting the parent once for a subtask's
goal.

### Open repeating tasks stay out of the bar

Each completed occurrence of a repeating task counts as done, but the open next copy is not counted
as open, because it would keep the bar below 100% forever. It is shown as a `↻` line on the card.

- motivated_by:: [[decisions#Next occurrence as a new copy]]

### The target counts completed tasks

A goal with `target: 12` shows the number of completed work items against 12. No number is stored in
the note. Chosen by the user; a number updated by hand is proposed separately in
`2026-12-19-goal-measure-by-hand`.

### Nothing is written when a period ends

The plugin never changes a goal note on its own; an ended goal stays active until the user marks it.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]
- motivated_by:: [[decisions#Settings never rewrite list files]] (the same caution: no file changes
  without a user action)

### Goal properties are edited in place and undone by snapshots

A changed property replaces its line in the frontmatter; a missing one is appended; other lines stay
byte for byte, written through the store so it counts as the plugin's own write. Undo snapshots
include the goal note.

- motivated_by:: [[decisions#List appearance in the frontmatter]]
- motivated_by:: [[decisions#Undo by file snapshots]]

### "Rename goal" makes sure the links follow

The note is renamed through Obsidian, which updates links when the user allows it. If links in list
files still point at the old name afterwards, the plugin rewrites the goal fields of those lines.
Rename and delete are not undo steps, like renaming and deleting lists.

### Neglect is measured from the last completion

A goal is neglected if it has no open work item, or if its last completed work item is older than the
configured number of days. A goal that never had a completion is measured from the start of its
period, or from the note's creation time if it has none.

## Constraints

- [[constraints#Touch devices and small screens]] binds the cards: one column, no hover-only controls.
- [[constraints#Trash follows Obsidian]] binds "Delete goal".
- [[constraints#Portable file names]] and "Wikilink target syntax" bind "Rename goal".

## Risks / Trade-offs

- A note's creation time can change when a vault is synced or copied. → It is only the last fallback
  for the neglected mark.
- "N of M tasks" counts a subtask and its parent as two items when both name the goal. Accepted with
  the decision above.
- The section name "Goals" (目标) sits next to "Daily goals" (每日目标) of another feature idea. The
  daily goal is a ring in "My day" and "Statistics"; it never appears in this section. If users mix
  them up, 长期目标 is the fallback name for this section in Chinese.

## Open Questions

None.
