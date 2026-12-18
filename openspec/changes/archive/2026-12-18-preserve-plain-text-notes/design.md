## Context

`parseMarkdown` in `src/store.ts` reads the task section line by line. A task line starts a task.
A `>` line is added to the note of the most recently read task, but only until an empty line.
Every other line resets that task and is dropped. The model (`TaskNode`) keeps no raw text, so
`serializeTasks` cannot write such a line back, and each save loses it.

## Goals / Non-Goals

**Goals:**

- No non-empty line of the task section is lost by a save.
- Indented plain text under a task behaves like the note the user meant it to be.

**Non-Goals:**

- Reproducing the file byte for byte. Unknown lines may be rewritten as `>` note lines.
- Changing how the preamble (text before the first task) is read or written.
- Keeping empty lines between tasks.

## Decisions

1. **Unknown lines become note lines of the task above.** Every non-empty line that is neither a
   task line nor a `>` line goes into the `note` of the most recently read task, with its leading
   whitespace removed. The same happens to a `>` line after an empty line, which is dropped today.
   This reuses the existing note model, editor and writer, and the text shows up in the detail
   drawer where the user can see and edit it.
   - *Alternative:* store unknown lines raw on the task (e.g. `TaskNode.extraLines`) and write them
     back unchanged. This is more faithful in other Markdown viewers, but it adds a second,
     invisible kind of content that cannot be edited in the plugin and has to survive moving,
     reordering, copying and deleting tasks. Rejected for now.
2. **Horizontal rules and headings are kept as notes too.** They still never become tasks (as
   specified in "Task lines"), but `---` between two tasks becomes the note `---` of the task above
   and is written as `  > ---`. Keeping them is consistent with the no-loss rule. In a blockquote
   they still render as a rule or a heading.
3. **Indentation decides the parent for indented text only.** Indented text is a note of the most
   recently read task, whatever its depth. There is always a task above, because the task section
   starts at the first task line.

## Risks / Trade-offs

- [The first save rewrites the user's lines as `>` notes] → The text is kept. The README explains
  the note format, so a user can see why the file changed.
- [Notes can grow unexpectedly, e.g. a long free-form section between tasks becomes one large
  note] → It is visible in the detail drawer and can be moved or deleted there.
- [Task row signatures used to keep ids across reloads include no notes] → Not affected: ids keep
  matching on list, title, date and status.
