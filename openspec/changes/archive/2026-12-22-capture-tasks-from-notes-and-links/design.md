## Context

The "New task" dialog (`AddTaskModal`) takes `AddTaskOptions` for its initial values; "Quick add task"
opens it with none. Tasks already have links (`src/links.ts`), with one type, `link`, written as
`[link::…]` or `🔗…` and shown in the drawer and as a row icon per type. The plugin API (`src/api.ts`)
has `addTask(text, { list, defaults })`, `open({ section | list | task })`, task references
`List#^id` / `List#Title` and `pin`, which writes a block id on request. The plugin registers no
editor or file menu entries and no `obsidian://` handler.

## Goals / Non-Goals

**Goals:**

- Turn text of a note into a task, or several, in one step, keeping the way back to the note.
- Optionally leave a link to the task in the note in place of the text.
- Let anything that can open a URL open Quiet Tasks or add a task, without letting a web page write into the
  vault behind the user's back.

**Non-Goals:**

- Fixing quick add for dates inside wikilinks (separate change).
- Opening a task in the drawer by clicking `[[List#^id]]` in a note ("Open tasks from links").
- A preview for many tasks ("Paste many tasks at once").
- Callbacks such as `x-success` for links; a task's id is not handed back to the caller.

## Decisions

1. **The source link is a link type, not title text.** Type `source`, written `↪️[[Note#Heading]]`
   or `[source::[[Note#Heading]]]`, with the field name configurable like the link field and the
   built-in names `source` and `来源` always read. Its icon is Lucide's `redo-2` flipped vertically
   (an arrow that bends back down, like `↪`), its tooltip "Source".
   - Rejected: `↪️ [[Note]]` at the end of the title. It needed no format change, but the link would
     be in reports, search and the title used for task identity ([[decisions#Task identity from content]]),
     and renaming the note would change the title.
   - Rejected: a note line `From [[Note]]`. Notes don't render links.
   - motivated_by:: [[decisions#Links among the subtasks]] (links already have a place and a type)
   - motivated_by:: [[decisions#Plain Markdown as the only data store]] (an ordinary wikilink that
     Obsidian updates when the note is renamed)

2. **The source link points at the nearest heading above the selection.** `[[Note#Heading]]`, or
   `[[Note]]` when there is none or the heading can't be linked ([[constraints#Wikilink target syntax]]).
   The link text is the shortest one that is unambiguous from the list file, always as a wikilink,
   whatever Obsidian's "Use [[Wikilinks]]" setting says, because task links read Markdown links only
   to web addresses.
   - Rejected: a block id in the source note for an exact link. It would write into the user's note
     even when they didn't ask to change it.

3. **"Replace selection with link" writes a block id into the new task.** This is the second case of
   [[decisions#Block ids only on request]]: the user asked for something that links to the task. The
   replacement is `[[<list link>#^<id>|<title>]]`, the same `List#^id` form as API references
   ([[decisions#Task references by block id or title]]). A selected list item keeps its marker and
   indentation and loses its checkbox, so the task isn't counted twice by the Tasks plugin.
   - The note's change is made in the editor, so Ctrl+Z in the note undoes it; Quiet Tasks' undo step only
     covers the list file ([[decisions#Undo by file snapshots]]).

4. **Two or more list items are added at once after the list picker.** Each top-level item becomes a
   task, nested items its subtasks and note, as when task lines are pasted from outside. A preview is
   left to "Paste many tasks at once".
   - Rejected: one dialog per item (slow for long lists).

5. **Links show the dialog unless the user opts in, and the first adding link asks.** Any web page or
   app can open an `obsidian://` link and Obsidian does not say which one did. The confirmation shows
   the task's text; its answer sets "Add tasks from links without asking" and decides what happens to
   this task: "Add without asking" adds it, "Always ask" opens the dialog. The setting is per vault
   ([[constraints#Plugin settings sync as one file]]: it rarely changes, so syncing is harmless).
   - Rejected: always the dialog (phone shortcuts would need a second tap every time).
   - Rejected: silent by default, like Obsidian's own `new` action (a page could fill the vault).

6. **Link parameters mirror the API.** `section` (public names), `list` and `task` as in `open()`,
   plus `tag`; `add`, `list` and `note` as in `addTask()`, plus `link` for a web address. One code path
   serves the API, the commands and the link handler.

7. **One-time dialogs get their own settings page.** "Dialogs" opens a page like "Field names" listing
   each one-time dialog with its answer and a "Show again" toggle. Usage hints keep their own settings.

8. **Capture is not offered in list files.** Capturing a task line of a list file would duplicate a
   task the plugin already knows.

## Constraints

- **Obsidian URI**: any app or page can open `obsidian://<action>?…`; Obsidian picks the vault from
  `vault` (or the last one) and passes the other parameters, URL-decoded, to the handler. Binds
  [[openspec:obsidian-links#Link action]] and [[openspec:obsidian-links#Adding without asking]].
- **Obsidian notices** have no buttons ([[constraints#Obsidian notices are short-lived]]): an added
  task's notice can't offer Undo; Ctrl+Z in the view or "Undo last change" undo it.
- **Editor menu on phones**: whether Obsidian mobile shows plugin entries in the editor's long-press
  menu is to be checked on a device; the commands work either way, also from the mobile toolbar. Binds
  [[openspec:task-capture#Capture on phones]].
- **Block id syntax** ([[constraints#Block id syntax]]) and **wikilink target syntax**
  ([[constraints#Wikilink target syntax]]) bind the source link and the replacement link.

## Risks / Trade-offs

- A note renamed with "Automatically update internal links" off leaves dead source links. Same as
  any other link; nothing to add.
- The heading of a source link breaks when the heading is renamed. Obsidian updates heading links on
  rename only in some versions; the note part still opens.
- A selection in a note open on two devices: the replacement is an ordinary edit, synced like any.
