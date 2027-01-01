---
status: deferred
---
> **Deferred.** Recorded while links of tasks (`2026-12-22-task-links`) were designed, on 2026-12-22. A
> rough proposal, not scheduled; do not implement before the user picks it up.

## Why

A task's links all have the type `link`. Links differ in what they mean, though: a document to read, a
ticket, the pull request that closes the task. Users who tell them apart by the note's name or address
could see it from the icon instead, and find a task's ticket among its other links at a glance.

## What Changes

- The settings get a list of link types. Each has a name, an icon and a tooltip, and can be added,
  changed, reordered and deleted. The built-in type "Link" always exists.
- The name is the field the links of the type are written in, e.g. `[ticket::https://…]`.
- Links show the icon and the tooltip of their type in the drawer, and a row shows one icon per type.
- The type of a link can be chosen when adding it and changed in its menu.

## Open Questions

- Emoji shorthands: does each type have its own emoji, or are custom types always written as fields?
- May a type match addresses or folders (e.g. `github.com/*/pull/*`), so that its links get it at once?
- What happens to the links of a deleted or renamed type? Their fields would become part of the title.
- How do custom types relate to types the plugin adds itself, such as backlinks to the note a task was
  extracted from?

## Capabilities

### Modified Capabilities

- `task-links`: "Link types", "Links in a task line", "Adding links in the drawer".
- `settings`: a list of link types.

## Impact

- Code: `LINK_TYPES` in `packages/plugin/src/features/links/linkTypes.ts` becomes a function of the settings; reading and writing in
  `packages/shared/task-store/src/store.ts`; the settings tab.
- Constraints: field names must not clash with each other
  ([[lat.md/decisions#Decisions#Configured field names shadow built-in names]]).
- Users' files: new fields on task lines, only for links of custom types.
