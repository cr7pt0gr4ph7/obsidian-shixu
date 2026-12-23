## Context

A task line is read by `parseTaskLine`, which takes known attributes out of the text and leaves the
rest as the title; `serializeTask` writes them back in a fixed order with the block id last. Today
neither dependencies nor "waiting" are known: the Tasks plugin's `🆔 abc123` / `⛔ abc123` and a
hand-written `[waiting::[[Alice]]]` stay in the title. Block ids at the end of a task line are
already read, kept and left off the next occurrence of a repeating task. Tasks have no stored id of
their own ([[decisions#Task identity from content]]).

The Tasks plugin's dependency feature (checked against its documentation in December 2026): ids of
letters, digits, `_` and `-`, several separated by commas; a task is blocked while a task it
directly depends on is not done; done and cancelled blockers unblock; the next recurrence loses
both `🆔` and `⛔`; circular dependencies are "do not".

## Goals / Non-Goals

**Goals:** say that a task waits for another task or for a person, see it on every row, hide such
tasks on demand, be told when a task becomes doable, and see who has kept the user waiting longest.

**Non-Goals:** reading or converting the Tasks plugin's `🆔`/`⛔` ids; a graph of dependencies;
"waiting" as a status; a "Blocked and waiting" card in "My day"; choosing a blocker in an ordinary
note from the dialog; dates computed from blockers.

## Decisions

### Blockers are Obsidian block links, not Tasks plugin ids

A blocker is addressed by its block id and the blocked task holds a link to it
(`[[Work#^inv1]]`). The link is a real Obsidian link: it can be clicked in the editor, Obsidian
rewrites it when the file is renamed, it appears in the backlinks, and it names the file, so the
blocker is found without an index of all ids in the vault. No second kind of id is needed, since
block ids are already kept on task lines.

- Rejected: the Tasks plugin's `🆔 id` on the blocker and `⛔ id` on the dependent. It keeps the
  Tasks plugin's `is blocked` queries working, but adds an id next to the block id, is not a link,
  and needs a vault-wide search to find a blocker outside the lists.
- Rejected: writing both. Two markers per line that can drift apart.
- -contradicts:: [[constraints#Tasks plugin task format]]: `⛔` is the Tasks plugin's emoji, but
  followed by a link it is not its syntax, and the Tasks plugin will not see these dependencies.
  The constraint has the strength "should"; the user chose links knowingly.
- motivated_by:: [[decisions#Plain Markdown as the only data store]]
- motivated_by:: [[constraints#Vault files change outside the plugin]] (a rename must not break a
  dependency)

### Two written forms, chosen by "Use emoji shorthands"

Both `[blockedBy::[[a]], [[b]]]` and `⛔[[a]] ⛔[[b]]` are read; the setting "Use emoji shorthands"
decides which is written, as it does for important, urgent and shelved. The field form is one field
with all links; the emoji form repeats `⛔` per link, without a space, as the user specified. A `⛔`
without a link is left in the title, so a line written for the Tasks plugin is not half-read.
Links are stored as written (path and alias included); only links the plugin creates are generated,
with the shortest link text Obsidian resolves.

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Read leniently, write canonically]]

### A block id only where the user makes a blocker

A block id is written when a task without one is picked as a blocker: `^` and six lowercase letters
or digits, unique in the file. No other line changes.

- motivated_by:: [[decisions#Task identity from content]] {note: "refines it: ids in every line stay rejected as clutter; in-memory identity stays as it is"}

### "Blocked" is derived, never stored

A task is blocked while at least one direct blocker is open. Nothing about the state is written, so
a blocker completed in the editor, by another plugin or on another device unblocks without any
write. The links stay on the line after the blocker is done: reopening it blocks again, and the
drawer shows the history struck through.

- Completed **and failed** blockers unblock, as in the Tasks plugin: a failed blocker will never be
  done, and a task that stays locked forever helps nobody. The notice is the same for both.
- An unknown blocker (no block id in the link, missing file or block, a block that is not a task)
  does not block. Rejected: keeping the task locked until the link is removed; stale links would
  lock tasks silently. The drawer names it "Not found" so it can be removed.
- Circular blockers cannot be created in the dialog; written by hand they block each other and the
  drawer says "Circular".

### Blockers outside the lists come from Obsidian's metadata cache

For a link into a list, the blocker is the task with that block id in the plugin's own model. For
a link into any other note, the plugin asks Obsidian's metadata cache: the file the link resolves
to, its block with that id, and the list item at that position with its task character. The
plugin does not read or index other notes itself, and it follows the cache's change events to
update locks.

- Open while the task character is not `x`, `X` or `-`, the same rule as in the lists. When more
  statuses arrive, "open" means every status that is neither completed nor failed, in both places.
- No "now unblocked" notice for changes outside the plugin: the notice answers an action the user
  just took in Quiet Tasks.
- To verify during implementation: that the cache reports the task character and the block id for
  a nested task line, and how it spells block ids (case).
- motivated_by:: [[constraints#Vault files change outside the plugin]]

### Only top-level tasks are offered as blockers

The dialog offers open top-level tasks; subtasks can be blocked but are not offered as blockers. A
link to a subtask's block id written by hand is still honoured, like a link to any task line in
another note: reading stays lenient and one rule covers lists and notes.

### One rule for "actionable"

Actionable = open, not blocked, not waiting. The quick filter, the matrix toggle and the "My day"
count use the same function, and so should "What now?" when it is built. The blocked state of all
tasks is computed once per change of the lists or of a linked note and read by the rows.

- motivated_by:: [[decisions#Cheap setup per task row]]

### Blocked and waiting tasks are left out of auto-postpone

They keep their date, like shelved tasks, and are shown as overdue on today. A task that could not
be done does not collect "postponed" days for it.

- Consequence (bad): once such a task is unblocked or answered while its date is in the past, the
  next auto-postpone adds all those days to its counter at once, as it does for a task taken off
  the shelf.
- Rejected: moving the date without counting. A third behavior next to "postponed" and "left
  alone", for little gain.
- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {note: "refines it with two more exceptions"}
- motivated_by:: [[decisions#Shelving keeps the date]]

### "Waiting" is a field, not a status

Waiting carries who and since when, which a status box cannot hold, and it is independent of the
status: a task can be in progress and waiting. So it is the fields `[waiting::…]` and `[since::…]`.
Two fields keep both values typed for Dataview (links and a date). They are always fields: there is
no Tasks plugin emoji for them.

- Several people in one field, separated by commas; the task stops waiting when the last is removed.
- "Since" is set once, when the first person is added, and "Follow up" does not reset it: the age
  on the board is the time since the first request.
- A completed task keeps the fields as a record but is not waiting.
- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Configurable field names]]

### A person is a note or a name

Entries are the same person when their links resolve to the same note or their names match without
case, so `[[Alice]]`, `[[People/Alice|Al]]` and `alice` share a card. Nothing about people is
stored outside the task lines. A person's note shows their tasks through Obsidian's backlinks
without any work here.

### "Follow up" sets a date and nothing else

"Follow up" gives the task a date so it shows up on that day; it keeps the people and the since
date and does not add to the postponed count, which is what sets it apart from "Move to tomorrow".
"Answer received" removes both fields.

### "Waiting for" is a section, and its count includes subtasks

The board is a section under Tasks with one card per person, ordered by the oldest task. Waiting
subtasks are listed and counted too: "ask Bob for the numbers" is typically a step of a larger
task, and it is the step that someone owes.

- -contradicts:: [[decisions#Count top-level tasks in statistics]] in the sidebar count of this one
  section only. Statistics and reports still count top-level tasks.
- Rejected: a quick filter "Waiting" on the list boards. It could not group by person.

## Risks / Trade-offs

- The Tasks plugin does not understand the dependencies → documented in the decision above; the
  Tasks plugin's own ids stay untouched in the title for users who use both.
- `since` is a common word and might already be used as a Dataview field on task lines → it is only
  read next to a `waiting` field that names a person; alone it stays in the title, untouched. Its
  name is configurable.
- A dependency across lists writes two files → one undo step that restores both, as moving a task
  between lists does.
- Obsidian rewrites links on rename only when the user's "Automatically update internal links"
  setting allows it → otherwise the blocker becomes "Not found" and stops blocking, visibly in the
  drawer.
- Moving a blocker to another list breaks links to it from ordinary notes, as moving any block
  does; links from the lists are rewritten.

## Open Questions

- Should a waiting task whose date is today or earlier count as actionable ("follow-up is due")? As
  specified it does not: it is shown on "My day" with its mark but not counted in the badge.
- Should "My day" collect blocked and waiting tasks in a collapsed card of their own, like the
  shelved tasks?
- The Chinese built-in names `受阻于`, `等待` and `始于` need a native speaker's review.
- Should the auto-postpone exception later become a ready-made automation rule instead?
