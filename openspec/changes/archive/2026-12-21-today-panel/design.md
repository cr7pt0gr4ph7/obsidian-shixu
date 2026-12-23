## Context

The plugin's interface is one Obsidian view, [[view#Quiet Tasks view]], whose components all receive one
reactive context object ([[architecture#View]]). That object holds about sixty fields: the section,
the search and filters, the selection, batch mode, per-board state. A task row and its helpers read
about fifteen of them: the store, the revision counter, the selected task, the expanded subtasks,
batch mode and its selection, the section (for the list name and "Move to shelf"), the filters (for
clicks on tags), the dragged task and "open the task's file".

The plugin class already loads the lists at startup, runs automatic postponing and announces a new
day with the store's `day-change` event ([[decisions#Day rollover in the plugin]]). The header and
the sidebar of the view already follow the view's width through classes set by a size observer
([[decisions#Header and sidebar switch separately]]); the remaining phone rules (about 140 blocks)
follow the window width through a media query. Task rows follow their own width.

## Goals / Non-Goals

**Goals**

- Today's tasks visible and usable beside a note, without opening the main view.
- Panel, main view and status bar item never disagree about what is on today.
- Task rows written once and used by both views (and later by lists embedded in notes).
- A main view placed in a narrow pane is usable.

**Non-Goals**

- A second full main view, or boards side by side.
- A popover above the status bar item (deferred change `status-bar-today-popover`).
- Dragging tasks, batch mode and filters in the panel.
- The focus timer; it adds its own status bar item.
- A public API. The "open My day", "open the panel" and "show this task" entry points are plain
  methods of the plugin class, so the commands and API changes can expose them.

## Decisions

### Today panel as a second view type

The Today panel is its own Obsidian view type, registered beside the Quiet Tasks view, with its own small
root component. It is not a second instance of the Quiet Tasks view and not a section of it.

[[decisions#One view with sections]] rejected one view per board because the sidebar, filters, sort
mode, undo and the detail drawer would be duplicated. The panel duplicates none of them: it has no
sidebar, search or filters, the sort mode is a shared setting, undo belongs to the store, and
details open in a dialog. "Only one Quiet Tasks view" stays true; the decision is amended to name the
panel as the one other view.

<option outcome="rejected">

The Quiet Tasks view dragged into a sidebar: it is the whole application in 300 pixels (header, section
drawer, every board), and since only one exists it would leave the main tab.

</option>

<option outcome="rejected">

A second Quiet Tasks view locked to "My day": two contexts with their own filters, selection and Escape
handling, which is what [[decisions#One view with sections]] avoids.

</option>

- motivated_by:: [[decisions#One view with sections]] {weight: primary}
- motivated_by:: [[view#Quiet Tasks view]]

### Row host instead of the view context

Task rows, the day rows, the task menu and the detail component take a narrow "row host" instead of
the whole view context: the store, the revision counter, the expanded-subtask sets, and a few
answers and actions (is this task selected, select it, is batch mode on, should the list name be
shown, may tags be clicked as filters, may rows be dragged, is the shelf offered, open the task's
file). The view context implements the host as it behaves today; the panel implements it with batch
mode, dragging and tag filters off and "select" opening the details dialog.

Rows then cannot reach state they should not depend on, and a third host (lists embedded in notes)
needs no change to the rows.

<option outcome="rejected">

Giving the panel a full view context with most fields unused: rows would keep reading the section
and filters of a view that is not there, and every new field of the main view would leak into the
panel.

</option>

<option outcome="rejected">

A separate, simpler row component for the panel: two rows to keep alike in content, meta
information, menus and touch behavior.

</option>

- motivated_by:: [[decisions#Svelte components for the view]] {weight: primary}
- motivated_by:: [[decisions#Cheap setup per task row]] {note: "the host is passed by reference; no per-row setup is added"}

### The panel shows the day cards of My day

A card of the panel is computed by the same functions as the card of that day in "My day": tasks on
a day, overdue tasks on today, shelved tasks left out, the day order, group headers, the progress
bar. The panel narrows by the chosen context, since that is a saved mode
([[decisions#Chosen context as a saved filter]]), and not by the search and filters, which belong
to a session of the main view.

Two places that show "today" and differ would make the user check both. The count in the status bar
uses the same functions for the same reason.

The panel always hides completed tasks in its cards and keeps them behind the progress line: at 300
pixels the open tasks are what the panel is for. Its day span and the state of its done list are its
own, so looking ahead in the panel does not rearrange "My day".

<option outcome="rejected">

A plain flat list of today's tasks with its own sorting: simpler to draw, but a second definition
of "today".

</option>

- motivated_by:: [[decisions#Counts follow the chosen context]]
- motivated_by:: [[decisions#Chosen context as a saved filter]]

### Details open in a dialog from the panel

A click on a row of the panel opens the detail component in an Obsidian modal, not in the main view
and not inside the panel.

The point of the panel is to stay in the note; bringing the main view to the front for every edit
would undo that. A drawer inside a 300 pixel panel has no room for dates, subtasks and tags. The
detail component is mounted by the existing modal wrapper for Svelte components; the modal's scope
claims Escape and Ctrl/Cmd+Enter as the view's scope does for the drawer
([[constraints#Obsidian keymap runs first]]). Closing the modal runs the same "save pending edits"
step as closing the drawer.

<option outcome="rejected">

Opening the task in the main view: one click away from the note, and it changes the main view's
section and selection.

</option>

<option outcome="rejected">

No click action, editing only through rename and the menu: dates, notes and subtasks would need the
main view after all.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]]
- motivated_by:: [[view#Detail drawer]]

### Status bar item with a chosen click action

The plugin class owns one status bar item with the day's count, the next timed task and the overdue
count. It redraws on the store's `update` and `day-change` events and on a minute timer (for the
next timed task). A dropdown setting chooses whether a click opens the Today panel or "My day"; the
panel is the default because it keeps the user in the note.

The focus timer gets a second item of its own beside this one: the count is always there, the timer
only while it runs, and each has its own click.

<option outcome="rejected">

One shared item for count and timer: tidier, but one click target for two things.

</option>

<option outcome="rejected">

A popover on click: recorded as the deferred change `status-bar-today-popover`.

</option>

- motivated_by:: [[decisions#Day rollover in the plugin]] {note: "the lists are loaded and the day is tracked without a view"}

### Phone rules follow a class on the view

The phone rules of boards, task groups and the detail drawer apply on phone windows (the media
query, as before) or when the view's root has the class the size observer sets for a view at most
760 pixels wide. The class is the one that already turns the sidebar into a drawer, set by width
alone for these rules. The detail drawer is positioned against the view, so in a narrow pane it
covers the view and nothing else. Dialogs are not inside the view and keep the window's width.

<option outcome="rejected">

A CSS size container on the view's root with container queries: no script, but size containment
changes how fixed and absolutely positioned children (drawers, backdrops, popups) are placed, and
the header and sidebar already use observer classes.

</option>

- motivated_by:: [[decisions#Header and sidebar switch separately]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

## Constraints

- [[constraints#Touch devices and small screens]]: phones have no status bar and Obsidian's sidebars
  are drawers there; the panel must work at under 400 pixels and without dragging. Binds
  [[openspec:today-panel#Today panel on phones]] and
  [[openspec:status-bar#Today's progress in the status bar]].
- [[constraints#Obsidian keymap runs first]]: Escape and Ctrl/Cmd+Enter in the details dialog need
  the modal's scope. Binds [[openspec:task-detail#Details dialog]].
- [[constraints#Vault files change outside the plugin]]: the panel and the status bar item redraw
  from the store after a file changed. Binds [[openspec:today-panel#Today panel stays up to date]]
  and [[openspec:status-bar#Status bar item stays up to date]].
- Obsidian's workspace owns where a view sits and restores it; the plugin only chooses the first
  place (the right sidebar) and must detach nothing on unload that the workspace should restore.
  Binds [[openspec:today-panel#Opening the Today panel]].

## Risks / Trade-offs

- **The row host split touches every board.** It changes the type every row consumer receives. →
  Done first, as a refactoring with no visible change, checked by the existing component tests.
- **Phone rules on a class.** About 140 blocks change their selector; a missed one leaves a desktop
  board in a narrow view. → Done through the mixins of `_breakpoints.scss`, checked in real Obsidian
  at 320 pixels on every section.
- **Two details for one task** (drawer and dialog) can be open at once. → Both read the store and
  save field by field; the dialog's tests cover editing the same task in both.
- **Status bar width.** A long title pushes other items. → The title is cut to 24 characters.
- **Overdue part with automatic postponing on** is rarely seen. → Kept: it is the only hint when
  postponing is off.

## Open Questions

- Whether the Today panel should also offer the "Shelved tasks" card (left out here).
- Whether dragging within the panel (reordering today, moving to another card) should follow in a
  later change.
