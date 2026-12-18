## Context

`parseMarkdown` in `src/store.ts` reads the task section line by line. A task line starts a task.
A `>` line is added to the note of the most recently read task, but only until an empty line.
Every other line, including every empty line, is dropped. The model keeps no raw text, so
`serializeTasks` cannot write such a line back, and each save loses it.

## Goals / Non-Goals

**Goals:**

- A task's note holds exactly the lines a Markdown parser would put into that task's list item.
- No line of the task section that belongs to no task is changed or lost by a save, apart from
  collapsing runs of empty lines.

**Non-Goals:**

- Reproducing a task's own lines byte for byte. Lines that belong to a task may be rewritten as `>`
  note lines, and its note lines are written before its subtasks.
- Keeping text next to a task that is moved: the text keeps its place in the file instead.
- Changing how the preamble (text before the first task) is read, apart from fenced code blocks.

## Decisions

1. **The CommonMark list item decides what belongs to a task.** A line belongs to the deepest open
   task whose content column (the column after `- `, so 2 for `- [ ] a`) it is indented to. A
   lazy continuation line directly below the task's paragraph belongs to it too, and so do empty
   lines followed by such a line. Any other line ends all open tasks: it and the lines up to the
   next task line belong to no task. Task lines remain tasks wherever they are, except inside a
   fenced code block.
   - *Alternative:* every non-task line belongs to the task above it, as in the first version of
     this change. Rejected: it pulls headings, rules and paragraphs that Markdown renders outside
     the list into a task's note, and rewrites them as quotes.
2. **Lines that belong to a task become note lines.** They go into the task's `note` relative to
   its content column and are written back as `  > ` lines, as notes are today. A nested list item
   that is not a task (`* item`, `1. item`) keeps its relative indentation inside the note. Empty
   lines inside a note are kept as one empty note line and dropped at its ends. An empty note line is
   written as an empty line (as `  >` inside code), and a callout after other note text gets an empty line
   before it, so the note's blocks and callouts render as they did before the save.
   This reuses the existing note model, editor and writer, and the text shows up in the detail
   drawer where the user can see and edit it.
   - *Alternative:* store the item's lines raw and write them back unchanged. More faithful in
     other Markdown viewers, but a second, invisible kind of content that cannot be edited in the
     plugin and has to survive moving, copying and deleting tasks. Rejected for now.
3. **Text outside tasks is kept as text blocks anchored by position.** Each run of lines that
   belongs to no task is stored on the list (`ListInfo.texts`) with the number of top-level tasks
   before it, and written back before the top-level task with that index; text after the last task
   stays at the end. Reordering, deleting or moving a task away therefore leaves the text where it
   was among the tasks.
   - *Alternative:* attach the text to the task above or below it. The text would then travel with
     a moved task to another list, or need a fallback when that task is deleted. Rejected.
4. **Runs of empty lines are collapsed on save**, in the preamble, between tasks and in notes,
   except inside fenced code blocks and between lines of an indented code block. Their number has
   no meaning in rendered Markdown, and collapsing them keeps files from growing blank gaps as
   tasks are moved around.
5. **Fenced code blocks are opaque.** A task line inside a fenced code block, at the top level or
   in a task's note, is not a task, and its empty lines are not collapsed.

## Risks / Trade-offs

- [The first save rewrites a task's plain lines as `>` notes] → The text is kept. The README explains
  the note format, so a user can see why the file changed.
- [Unindented `>` lines directly under a task were its note until now] → They are kept in place
  as text, but no longer shown as the task's note. The plugin itself always writes notes indented.
- [Moving a task leaves the text that described it behind] → Accepted for now: the text is not lost
  and can be moved by hand.
- [Task row signatures used to keep ids across reloads include no notes] → Not affected: ids keep
  matching on list, title, date and status.
