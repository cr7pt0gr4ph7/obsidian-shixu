---
status: deferred
---
## Why

With "Write list figures to frontmatter" on (change `list-figures-in-frontmatter`), the plugin
updates a list's `tasks-…` properties only when it saves that list itself. After the user edits
tasks by hand in the Markdown editor, or another tool changes the file, the figures are outdated
until the list's next change in the plugin or until the user runs "Update list figures". A Bases
dashboard of a user who mostly works in the editor is therefore often wrong.

This change is recorded as a deferred proposal. It is not scheduled; it needs the first change and a
decision on the risks below.

## What Changes

- While the setting is on, after a list file was changed outside the plugin and its figures no
  longer match its tasks, the plugin writes the five figure lines of that file, and nothing else in
  it, once the file has been left alone for a while.
- The write waits until the file has not changed for some seconds (to be decided; 5 to 10 seconds)
  and the file is not being edited in the active editor. A file open in the editor is refreshed
  when the user leaves it.
- The plugin still writes nothing on load alone, at midnight or when a setting changes, and nothing
  when the figures already match.
- Possibly a second option next to the toggle ("Also update after edits outside Quiet Tasks"), so that
  users who sync with Git or have had conflicts can keep the first change's behavior.

## Why it is not part of the first change

- The plugin would write a file with no action in the plugin. This needs an exception to "no file
  changes without a user action" in [[lat.md/decisions#Decisions#List appearance in the frontmatter]].
- A change arriving by sync is also a change from outside. The receiving device writes only if the
  sender did not write matching figures (toggle off there, an older version, a hand edit), and the
  result is a fixed point, because the figures depend only on the tasks. But two devices can then
  write the same file at almost the same time, which sync tools may report as a conflict.
- Writing a file that is open in the editor replaces the editor's text; keystrokes made at that
  moment can be lost or merged wrongly. The delay and the "not in the active editor" rule reduce
  this but must be checked in a real Obsidian on desktop and mobile.
- The refresh must change only the figure lines of the file as it is, not rewrite hand-written task
  lines ([[lat.md/decisions#Decisions#Read leniently, write canonically]]).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `list-figures`: "Writing the list figures" allows the delayed write after a change from outside
  the plugin; the scenario "Tasks edited outside the plugin" changes.
- `settings`: "List figures setting" changes its description, and gains the second option if one is
  added.

## Impact

- Code: the vault event handler and reload scheduling in `packages/plugin/src/main.ts`, `TaskStore` in
  `packages/shared/task-store/src/store.ts` (reusing the frontmatter-only edit of "Update all lists").
- Decisions that bind the area: [[lat.md/decisions#Decisions#Ignore own writes when syncing]],
  [[lat.md/decisions#Decisions#List appearance in the frontmatter]],
  [[lat.md/decisions#Decisions#Undo by file snapshots]] (a refresh must not become an undo step, and
  later snapshots must hold the refreshed text).
- Constraint: [[lat.md/constraints#Constraints#Vault files change outside the plugin]].
- Requirements modified: [[openspec:list-figures#Writing the list figures]],
  [[openspec:settings#List figures setting]].

## Open Questions

- The delay, and whether "not in the active editor" can be detected reliably on mobile.
- One toggle or a second option.
- Whether a device should skip the refresh for a while after a change that looks like it came from
  sync (several files changing at once).
