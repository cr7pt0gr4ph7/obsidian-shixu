## Context

The view already narrows tasks in several ways: the search, tag and list filters (`ctx.filters`,
checked by `matchesFilters`), the quick filters of the list boards and the matrix filter bar. All
boards go through `matchesQuery` → `matchesFilters`. Tag filters are per session and are replaced
by the next click on a tag in a task row. Grouping rules (`src/grouping.ts`) already match a tag
together with the tags nested below it, case-insensitively.

## Goals / Non-Goals

**Goals:** name sets of tags once, choose one of them in the sidebar, and have every board, count
and statistic follow it until the user chooses another or none.

**Non-Goals:** assigning tasks to a context (a later step), contexts defined by lists or other
properties, several contexts at once, reordering contexts by dragging.

## Decisions

### A chosen context is a separate, saved filter, not a tag filter

The chosen context is kept in the settings (`activeContext`, by name) and checked before the
filters in `matchesFilters`, so it applies wherever the tag and list filters apply. It is not an
entry of `ctx.filters`: those are per session, replaced by a click on a tag in a row and removed by
"Remove all filters", while a context is a mode the user works in for hours or days.

- Rejected: adding the context's tags as tag filters. Tag filters need *every* tag, a context needs
  *one*; and the first click on a row tag would silently drop the context.
- Rejected: keeping the choice per session. Reopening Obsidian at work should still show work.

### A task belongs to a context through its own tags or a subtask's

A task is in a context when it or one of its subtasks has one of the context's tags, as with the
tag filter (a project with one `#work` step shows up at work). Tags are compared without case, as
Obsidian does and as grouping rules do. With "Include sub-tags" a tag also covers the tags nested
below it; without, only the exact tag. A context without tags contains no task.

### Counts and statistics follow the chosen context

Sidebar badges, list and tag counts and the statistics count only the tasks in the chosen
context, so a badge never promises tasks the board then hides. The memo count stays, since memos
have no tags here. The context entries themselves always count their own tasks, independent of the
chosen one, so the user sees where the work is before switching.

### Editing in a dialog, stored in the settings

Contexts live in `data.json` (`contexts: { name, color, icon, tags: { tag, includeSubtags }[] }[]`), next to
grouping rules, not in the vault: they describe how the user wants to look at tasks, not the tasks.
They are created and edited in a dialog opened from the sidebar, with tag suggestions that include
parent paths (as in the grouping rules). Names are unique without case; renaming the chosen context
keeps it chosen, deleting it clears the choice.

### Color and icon like a list's

A context has a color and an icon from the same choices as a list, picked in the context dialog
with the picker of "List appearance", which becomes a shared component. A new context takes the
first theme color no other context has, as a new list does, and the `layers` icon. Clicking the
icon of an entry opens "Edit context", as clicking a list's icon opens "List appearance".

### "Unassigned" as a choice of its own

"Unassigned" (the tasks in no context) is chosen like a context, so the saved choice is either a
context by name or "unassigned" rather than a bare name; a context may then be called
"Unassigned" without clashing. It is only listed while contexts exist, since without contexts it
would show every task, and it has no menu, since there is nothing to edit or delete.

### Assigning (later step)

Assigning a task to a context will add the context's first tag to the task, unless the task already
belongs to the context through another tag. There will be no "remove from context" (it would have
to pick which tags to remove); "Undo" reverses an assignment.

## Risks / Trade-offs

- A task created while a context is chosen disappears from the board when it has none of the
  context's tags, until assigning lands. → Mentioned in the proposal; the "created" notice still
  confirms the task.
- On phones the sidebar is a drawer, so the chosen context is not visible while the board is.
  → The context's entry is marked in the drawer; an indicator in the header can follow if needed.
