## Context

Tasks move by drag and drop, by "Move to list" and by the batch action "Move to"
([[task-lifecycle#Moving and reordering]]). The keyboard selects, completes and undoes
([[view#Keyboard]]). A manual order exists in two forms: the order of the lines in a list file, and
`[order::n]` numbers within a day of "My day" and "My week"; both are only shown under the sort mode
"Manual", and a drop on a row switches to it. The clipboard is used for one thing so far: the reports
write Markdown to it.

Constraints the design must respect:

- [[constraints#Obsidian keymap runs first]] binds Alt+↑ and Alt+↓: Obsidian has no default hotkey
  on them, but many users bind them to "Move line up" and "Move line down", and Obsidian handles
  hotkeys on the window before the view. The view claims both through its scope, as it does for
  Ctrl/Cmd+Enter.
- [[constraints#Input method editors]] binds every new key.
- [[constraints#Touch devices and small screens]] binds the affordances: no keys, no dragging and no
  hover on phones, so every action is a menu entry there.
- [[constraints#Vault files change outside the plugin]] binds the pending cut: between cut and paste
  a list file can change, and task ids are only kept by content
  ([[decisions#Task identity from content]]).
- A new constraint, "System clipboard access": a web view may read the clipboard freely only inside
  a paste event. Reading it from a menu click uses the asynchronous clipboard API, which can be
  refused and, on iOS, asks the user when the text comes from another app. Source: the Clipboard API
  and the mobile web views. It binds [[openspec:task-clipboard#Clipboard failures]] and
  [[openspec:task-clipboard#Clipboard controls]].

## Goals / Non-Goals

**Goals:**

- Reorder a task and move it to the next day or list without the mouse, and on phones at all.
- Move and duplicate tasks between lists, days and quadrants with the keys every user knows.
- Make the clipboard a bridge to the rest of the vault: task lines out, task lines in.
- Nothing is lost by a cut that is never pasted.

**Non-Goals:**

- Commands and default hotkeys: the change for hotkey commands owns the command list. This change
  makes move up, move down, cut, copy and paste callable so that it can register them, and asks it
  not to give them default hotkeys (see "Clipboard events instead of key handlers").
- Turning plain text into tasks: the change for pasting many tasks adds the preview. Until then
  such text creates nothing.
- Tab and Shift+Tab for subtask depth, and a "Duplicate" menu entry.
- A manual order in "Matrix", "Recurring", "My month" and "Schedule".
- A "Paste" entry for the column headers of "Recurring".

## Decisions

### Keyboard moves do what a drop does

Alt+↑ and Alt+↓ give the result of dropping the task on the neighbouring row: the file order or the
day's `[order::n]` numbers change and the sort mode switches to "Manual", with a notice the first
time. Boards without a manual order answer with a notice, except "Matrix" (see "Alt+↑/↓ change the
quadrant in the matrix").

One rule for the mouse and the keyboard means one set of store operations, one set of specs
([[openspec:task-operations#Manual order within lists]],
[[openspec:task-operations#Manual order within a day]]) and no second meaning of "order" to learn.

<option outcome="rejected">

Refuse the move outside the sort mode "Manual" with a notice: safer, but the user then has to find
the sort button first, and a drop does not ask for that either.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}
- motivated_by:: [[decisions#Group headers follow the row order]]

### Alt+↑/↓ change the quadrant in the matrix

In "Matrix" Alt+↓ moves the selected task to the next quadrant in the order Ⅰ, Ⅱ, Ⅲ, Ⅳ and Alt+↑ to
the previous one, one quadrant per key press, as a drop on that quadrant would. The user decided
this on 2026-12-21.

The quadrants are the cards of this board, and moving a task to the neighbouring card is what the
keys do at a card's edge elsewhere. It gives the matrix a keyboard way to set the priority, which so
far needs the drawer or the mouse.

<option outcome="rejected">

A notice that tasks cannot be reordered here: the key would mean the same on every board, but do
nothing on this one.

</option>

<consequence kind="bad">

The same keys reorder on most boards and change an attribute on this one; the task menu therefore
offers no "Move up" and "Move down" in "Matrix".

</consequence>

- motivated_by:: [[view#Section#Matrix]] {weight: primary}

### Card edges are crossed on a fresh key press

At the edge of a day card or list section a new press of Alt+↑/↓ moves the task into the next card,
as a drop on that card would. A held key stops at the edge.

Moving to tomorrow or to the next list is the most common move after reordering, and the cards are
already laid out in that order. A held key must not carry a task through a week of days, each step
changing its date and its postponed counter.

<option outcome="rejected">

Stop at the edge always: nothing surprising, but moving a task to the next day would need cut and
paste or the menu.

</option>

- motivated_by:: [[constraints#Touch devices and small screens]]

### A run of keyboard moves is one undo step

Moves of the same task or selection that follow each other extend one undo step, whose snapshot is
the one taken before the first move.

The history holds 30 steps; moving a task ten places would use a third of it and need ten undos to
take back. With snapshots this needs no new mechanism: the step keeps its first snapshot and gains
the files later moves touch.

<option outcome="rejected">

One step per key press: simplest, and what a drag does, but a drag covers any distance in one step.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary}

### A cut changes nothing until it is pasted

Cut marks the rows and puts their text on the clipboard; the files change when the tasks are pasted,
as one move. Escape, another cut or copy, a changed clipboard or a vanished task ends the cut.

A cut that is forgotten loses nothing. The paste is a real move, so the block id, the postponed
counter, the note and the subtasks need no special care, and it is one undo step over both files.
It is the model of a file manager, which the batch selection already follows
([[task-lifecycle#Batch actions#Range selection]]).

<option outcome="rejected">

Remove the task at once, as an editor does: a cut pasted into a note then leaves no copy behind,
but a cut followed by any other copy loses the task except for undo, and the task would be created
anew on paste, without its block id.

</option>

<consequence kind="bad">

A task cut in the view and pasted into a note stays in its list; the user deletes it there.

</consequence>

<consequence kind="risk">

The cut holds in-memory ids. After an outside change a task may come back under a new id; the cut
then ends instead of guessing which task was meant.

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Task identity from content]]

### The clipboard holds Markdown task lines

The only thing the plugin puts on the clipboard is text: the tasks as lines of a list file. The
plugin knows a paste is its own cut or copy by comparing the clipboard's text with what it wrote.

Plain text is what a note, another app and a phone can take, and it is the format the user already
reads in the list files. Comparing the text makes "the clipboard changed elsewhere" need no
listener: a different text is simply somebody else's.

<option outcome="rejected">

A private clipboard format next to the text: exact, but it does not survive every platform's
clipboard and gives two things that can disagree.

</option>

<option outcome="rejected">

A clipboard inside the plugin only: no bridge to notes, and Ctrl+V would paste something else than
the system clipboard holds.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}

### A copy is a new task

A pasted copy keeps what describes the task (title, tags, dates, time, repeat rule, priority, note,
subtasks, completion) and drops what belongs to the original's history or identity: the block id,
the postponed counter, the manual order and the created date.

Links such as `[[List#^id]]` must keep pointing at one task, as for the next occurrence of a
repeating task. Completion is kept because the clipboard text is what gets pasted, also into a note,
and one text with two readings would be hard to explain.

<option id="copy-reset-to-open" outcome="deferred">

Paste copies as open tasks with open subtasks, as a next occurrence is: better for "do this again",
worse for moving finished work into a note. A later "Duplicate" entry can do this.

</option>

- motivated_by:: [[decisions#Next occurrence as a new copy]]

### Clipboard events instead of key handlers

Cut, copy and paste are handled in the view's `cut`, `copy` and `paste` events, not as key presses
and not as commands with default hotkeys. Text fields and a text selection keep the browser's
behavior.

The events fire for Ctrl/Cmd+X, C and V and for the system's Edit menu, give the clipboard without a
permission, and leave fields alone by themselves. A command with the default hotkey Ctrl+C would
compete with copying in every editor.

<option outcome="rejected">

Key handlers that call the asynchronous clipboard API: works, but can be refused and needs its own
rule for text fields and selections.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}

### Paste lands after the selected task

Pasted tasks go right after the selected task, in its card; with nothing selected, where "New task"
would add. The card sets what a drop on it sets. A paste never changes the sort mode.

"After the cursor" is what paste means everywhere, and it makes copy and paste in place a duplicate
right below the original. Taking the target from the selection needs no pointer, so it works from
the keyboard and from a phone's menu.

<consequence kind="bad">

A drop lands before the row it is dropped on and a paste after the selected row.

</consequence>

<option outcome="rejected">

Paste into the card under the pointer: no selection needed, but useless from a menu and on phones.

</option>

- motivated_by:: [[constraints#Touch devices and small screens]]

### Paste entries get menu buttons on day cards and quadrants

Day cards, the days of "My month" and matrix quadrants get "Paste" in their header menu and, with
it, a `⋯` button. "Schedule" takes a paste too: the shown day, and the hour of the slot the selected
task is in. The user decided both on 2026-12-21.

Without the entry an empty day or quadrant could only be pasted into from the keyboard, and not at
all on a phone. With "Paste" the menu holds an entry that is no visible button, so the rule of
[[decisions#Menu button for every context menu]] asks for the `⋯` button; the column headers of
"Recurring" keep going without one.

<option outcome="rejected">

"Paste" in the right-click menu only: no new button, but against the rule that a menu must be
visible.

</option>

<option outcome="rejected">

No "Paste" on these headers: nothing new in the headers, but no way to paste into an empty card
without the keyboard.

</option>

<consequence kind="bad">

Every day card and quadrant header gets one more button.

</consequence>

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

### Checkbox lines are pasted without a preview

Clipboard text in which every top-level line is a task line with a checkbox is added as it is. Any
other text creates nothing in this change and is left to the preview of the change for pasting many
tasks.

Lines with a checkbox are already tasks: the user wrote or copied them as such, and a paste is one
undo step. A list file also reads `- text` as a task, but in a note that is an ordinary bullet, so a
paste asks for the checkbox.

- motivated_by:: [[decisions#Read leniently, write canonically]]

### Cut and copy end batch mode, keyboard moves keep it

Cutting or copying a batch selection ends batch mode, as the batch actions do; moving it with
Alt+↑/↓ keeps batch mode and the selection.

After a cut or copy the next thing the user does is choose where to paste, and in batch mode a click
on a row selects it for the batch instead. A move is repeated until the block is in place.

- motivated_by:: [[task-lifecycle#Batch actions]]

## Risks / Trade-offs

- Alt+↑/↓ may be bound by the user to an editor command → the view's scope claims them while the
  view has focus; check in real Obsidian that the bound command does not also run.
- The first keyboard move under "Priority first" re-sorts the list boards to file order, so rows
  jump → the notice "Sort mode: Manual" says why; a drop does the same today.
- Reading the clipboard from a menu may be refused or ask the user on phones → a notice, nothing
  changes; needs a check on an iPhone and an Android device, which the Linux test setup cannot show.
- A paste into a day card under "Manual" renumbers the whole day → the same as a drop on a row.
- A cut subtask pasted at the top level becomes a top-level task, which drag and drop refuses
  ([[openspec:task-operations#Manual order of subtasks]]) → the same result as "Move to list" from
  the menu, and it needs two deliberate steps.
- One more button in every day card and quadrant header takes width in narrow columns of "My week"
  → check the header at the narrowest column width; the title already shortens with "…".
- Dimmed rows add a class per cut row only; no listener per row, in line with
  [[decisions#Cheap setup per task row]].

## Open Questions

None. Decided by the user on 2026-12-21: day cards and quadrants get a `⋯` button with "Paste";
"Schedule" takes a paste with the date and the hour; pasted lines keep a `➕` created date they
carry; Alt+↑/↓ move between quadrants in "Matrix".
