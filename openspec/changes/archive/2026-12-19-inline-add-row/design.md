## Context

Tasks are created in the "New task" dialog, in a subtask input or by an import
([[task-lifecycle#Creating a task]]). An inline quick-add existed in the upstream code this
repository started from: `buildQuickAdd` (a field at the bottom of each list column) and
`buildAddBar` (the same with a list dropdown and the live preview). Both were already without
callers in the first import of upstream v5.1.0 and were removed as dead code in `cce95d3`; their
styles are parked in `src/styles/unused/_quick-add-bar.scss`. No reason for dropping them is
recorded, and no decision in `lat.md/` speaks against an inline row.

Constraints the design must respect:

- [[constraints#Input method editors]] binds every key the field handles: Enter and Escape of a
  composition belong to the input method.
- [[constraints#Obsidian keymap runs first]] binds Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter:
  Obsidian handles them on the window before the view, so the view claims them through its scope
  while the field has focus.
- [[constraints#Touch devices and small screens]] binds the phone behavior: no hover, no modifier
  keys, an on-screen keyboard over the lower half of the view.

## Goals / Non-Goals

**Goals:**

- Add a task to a list or a day without a dialog, and several in a row without a toggle.
- Boards with many cards stay calm and cheap to draw.
- One control that the planned today panel can reuse for its quick-add field.

**Non-Goals:**

- Replacing the dialog, `N` or the `+` buttons.
- Fields the line cannot express (note, subtasks, start date): they stay in the dialog.
- The row on matrix quadrants, "Unscheduled", recurring columns and "My month": recorded as the
  open change `inline-add-row-more-boards`.
- Creating several tasks from pasted lines: a separate idea; until then line breaks in pasted text
  become spaces, as in any single-line field.

## Decisions

### Inline add row after the open tasks

The "Add task" line sits after the open tasks and above the completed ones; in kanban list columns
it is pinned below the scrolling tasks.

A new task is appended to the end of its list ([[openspec:task-operations#Adding a task]]), so with
the sort mode "Manual" it appears directly above the field and the field does not have to move.
Kanban columns scroll on their own, so a line at the end of the tasks could be far out of view; the
pinned footer is also where the upstream quick-add sat.

<option outcome="rejected">

At the top of each card: always in view, but the new task appears at the other end of a long list,
and the first thing under every header would be an input.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}

### Add task line always shown, muted

At rest the line is muted text with a plus icon in every expanded card, on the desktop and on
phones. It becomes a field only when used, and only one field is open at a time.

A line that is always there can be found without knowing about it, and behaves the same with a
mouse, a keyboard and a finger. As plain text it adds one static element per card, in line with
[[decisions#Cheap setup per task row]].

<option id="add-line-on-hover" outcome="deferred">

Show the line only while the card is hovered or has the focus: calmer boards, but the line cannot
be found without moving the pointer over a card, and phones would need a different rule. Left to a
later decision.

</option>

<option id="add-line-in-focused-card" outcome="deferred">

Show the line only in the card of the selected task and in empty cards: the fewest lines, but which
card has it changes as the selection moves, and the other cards fall back to `+`. Left to a later
decision.

</option>

<option outcome="rejected">

A text field in every card: ten cards show ten inputs.

</option>

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary}
- motivated_by:: [[constraints#Touch devices and small screens]] {weight: secondary}

### Plus buttons and N keep opening the dialog

The `+` buttons of cards, columns, the header and the sidebar and the key `N` open the "New task"
dialog as before. The field is opened by clicking the line or with Shift+`N`.

The dialog stays one key away for tasks that need its other fields, existing habits and scenarios
keep working, and collapsed cards and the boards without a line still have a way to add. Day cards
keep relying on `+` as the visible "New task" of their menu
([[decisions#Menu button for every context menu]]).

<option outcome="rejected">

`+` opens the field and the dialog is reached from the field's expand button: one way to add per
card, but collapsed cards would have to expand first and about ten scenarios change.

</option>

<option outcome="rejected">

`N` opens the field and Shift+`N` the dialog: gives the faster way the known key, but changes what
a learned key does. A separate letter (`A`) was also considered; Shift+`N` keeps both ways on one
key.

</option>

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: secondary}
- motivated_by:: [[decisions#Shortcuts named in tooltips]] {weight: secondary, note: "the line's tooltip names Shift+N"}

### Keys of the add field

Enter and Ctrl/Cmd+Enter add the task; Shift+Enter and Ctrl/Cmd+Shift+Enter add it as done;
Alt+Enter opens the dialog with the text; Escape discards the text and closes the field.

Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter mean the same as in the dialog and the detail drawer, so a
user who learned them there is not surprised. Shift+Enter gives "as done" a key that needs no claim
from Obsidian's keymap and works when the claim fails.

<consequence kind="bad">

Shift+Enter differs from the dialog's title input, where it does nothing. The dialog can be aligned
in a later change.

</consequence>

<option outcome="rejected">

No "add as done" in the field, dialog only: simpler, but logging finished work is a typical use of
a quick line.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}
- motivated_by:: [[constraints#Input method editors]] {weight: primary}

### Text is never added without a key

When the focus leaves a field with text, the text stays in the field as a draft; it is dropped when
the board is left.

A click elsewhere is often a slip or a look at another task. Adding on blur would create tasks the
user did not confirm, each a file change and an undo step; discarding on blur would lose typed text.

<option outcome="rejected">

Add the task when the focus leaves the field.

</option>

### Changeable list chip on day cards

On day cards the field shows the target list as a chip that opens the list suggestions.

A day card gives a date but no list, and the task must go to one. Showing the list before Enter
avoids tasks in the wrong file; changing it in place avoids a trip to the dialog. The suggestions
are the ones of the dialog's list input, including "New list"
([[decisions#New lists from the list input right away]]).

<option outcome="rejected">

A read-only chip, or no chip with the last used list taken silently: the user learns the list only
from the notice, after the file was changed.

</option>

<option outcome="rejected">

The upstream `List: text` prefix: not part of quick-add parsing, invisible, and a title with a
colon could be taken for a list.

</option>

## Risks / Trade-offs

- A recognized date, or a quick filter the new task does not match, can make the task land outside
  the card it was typed in → the notice names the list, and the date when the date is the reason.
- With the sort modes "Smart" and "By time" the new task is not always next to the field → it is
  still in the same card; the field does not move.
- The on-screen keyboard of Obsidian mobile may cover the field, above all in pinned kanban
  footers → scroll the field into view when it opens and after each add; this cannot be checked in
  the Linux test setup and needs a check on a device.
- If Ctrl/Cmd+Enter cannot be claimed in some Obsidian version, Enter and Shift+Enter still work.
- Many list sections mean many lines → each is static text; measure "All" with 500 tasks against
  [[decisions#First paint before all rows]] before merging.

## Open Questions

- Should Shift+Enter in the dialog's title input also create the task as done, to match the field?
- Should the draft of a field survive switching boards?
