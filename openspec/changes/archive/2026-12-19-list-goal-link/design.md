## Context

Tasks name goals with a field in their line. A list file already has frontmatter that the plugin
reads and edits in place (color and icon, [[decisions#List appearance in the frontmatter]]).

## Goals / Non-Goals

**Goals:** link a list to goals once; new tasks of the list count without any step.

**Non-Goals:** the project flag, deadline and bar of a list ("Project header for a list"); writing
computed figures into files ("Project metadata in frontmatter").

## Decisions

### A list names its goals in its frontmatter

`goal: "[[Ship v2]]"`, or a YAML list of such links. Obsidian treats a quoted wikilink in a property
as a link, so backlinks and renames work as for task lines.

- motivated_by:: [[decisions#One file per list]]
- motivated_by:: [[decisions#Plain Markdown as the only data store]]

Rejected: storing the link in the settings like the list appearance. A rename of the goal would not
reach it, and the list would lose its goal when the file moves to another vault. So this property is
read and written whether or not "Store list appearance in frontmatter" is on.

### A task counts for its list's goals and its own

Chosen by the user over "own goals replace the list's". A task that names a goal its list also names
counts once.

### Only top-level tasks inherit

Subtasks of a linked list are steps of their tasks and do not count for the list's goal, unless they
name it themselves.

- motivated_by:: [[decisions#Count top-level tasks in statistics]]

### No chip for an inherited goal

Rows show chips only for the goals in their own line. In the list's own board every row would carry
the same chip; elsewhere the list name is already shown.

### The property name defaults to `goal` in every language

Like `icon` and `color` (settings "List property names"), and it is configurable.

## Constraints

- [[constraints#Vault files change outside the plugin]]: the property can be typed by hand, as a
  plain name, a link or a list; all are read.

## Risks / Trade-offs

- A list named for a goal with many old completed tasks raises the goal's done count at once. →
  Accepted; the user linked the list.
- The property is written even while "Store list appearance in frontmatter" is off, which could
  surprise users who chose to keep the plugin out of their frontmatter. → It is written only when the
  user links a list in the dialog.

## Open Questions

- Whether to place the "Goals" input in "Icon & color" now or wait for the "Details" dialog of the
  project header. This change adds it to whichever dialog exists.
