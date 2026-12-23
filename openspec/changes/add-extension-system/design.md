## Context

The interfaces are in [`interfaces.ts`](interfaces.ts), a draft that type-checks against the current code.
This file explains the choices. What the code does today limits them:

- `parseTaskLine` takes known attributes out of the line one by one, and what is left becomes the title.
  Unknown fields therefore survive a save, but not always whole. Checked by running the current code:

  | Line read | What the next save writes |
  | --- | --- |
  | `- [ ] A [effort::3] 📅 2026-12-21 🔁 每天` | the same line |
  | `- [ ] A [slot::⏰ 09:00]` | `- [ ] A [slot::] ⏰ 09:00` |
  | `- [ ] A [review::📅 2026-12-30] 📅 2026-12-21` | `- [ ] A [review::] 📅 2026-12-21 📅 2026-12-30` |

- Around 100 places in `packages/plugin/src/` compare the open section with a name.
- `store.onClose` and `store.onRemove` take one listener each, and the focus timer uses both.
- The view already works without a timer: `ctx.focus` may be null.
- `estimate` and `spent` are used far beyond the timer: on rows, by "What now?", the planning boards, task
  capture, the reports and the API.

## Goals / Non-Goals

**Goals:**

- A feature can be split out, switched off and removed while Shixu runs.
- The order in which sub-plugins are loaded never matters.
- Switching a feature off never damages a file, even if tasks are edited while it is off.

**Non-Goals:**

- Loading code at runtime. All sub-plugins are bundled in `main.js`.
- Extensions from other Obsidian plugins. Only the public API carries a promise of stability; these
  interfaces may change with every version.
- An extension point for repeat rules. See "Left out for now".

## Decisions

### Sub-plugins declare, the host publishes at once

`setup()` only declares extensions. The host runs the setup of all sub-plugins and then publishes all their
extensions in one step. During `setup()` the reader is empty, so no sub-plugin can see whether another one
ran before it. State is restored and timers are started in `onReady`.

- Rejected: publishing each extension as it is registered. Code would come to depend on the load order
  without anyone noticing.
- Rejected: declared dependencies between sub-plugins. A lookup that may find nothing
  (`extensions.get(…)`) is enough, and it also covers a feature that is switched off.

### Register on the context, not globally

`register(key, extension)` takes its type from `ExtensionMap`. It is a method of the context passed to
`setup()`, so the host knows whose extension it is and removes it on unload. Events, intervals and other
clean-up go through `lifetime`, an Obsidian `Component`. A sub-plugin therefore has no teardown code for what
it registered.

`onSwitchOff` is separate from unloading: a running focus session is recorded when the user switches the
timer off, but has to survive when Obsidian closes.

- Rejected: one function per point (`registerSection`, …). Every new point would need new functions for
  registering, removing and listing.

### Order is data

Readers get extensions sorted by `order`, then `id`. Built-in items get orders in steps of 100, so there is
room between them. A duplicate id within a point is an error, because no order-independent winner exists; a test
that loads all bundled sub-plugins catches it before a release.

### The core uses the points for its own parts

Existing sections, sidebar groups, row details and the two time fields are registered through the same points by
the core itself. They cannot be switched off. The points are thus used and tested from the first day, and the
core has one path instead of two.

- Rejected: points only for sub-plugins, next to the existing `switch` statements. `task-field` and
  `sidebar-group` would then have no user at all, since neither the timer nor "Memos" needs them.

### Extensions are looked up, not held

An extension object is never stored in a task, in the settings or in a file; only its id or its text is. Code
reads a point when it needs it. Views follow a change through the existing `ctx.refresh()`.

### Shixu owns the field syntax, the extension owns the value

The core finds `[name::value]` and hands the text after `::` to the extension of that name. Extensions cannot take each
other's text, so the order in which fields are read does not matter. Fields are written where the time fields are
written now.

- motivated_by: [[lat.md/constraints#Constraints#Inline field syntax]]
- motivated_by: [[lat.md/decisions#Decisions#Tasks plugin emoji syntax with inline fields]]
- Rejected: `parse(line)` and `serialize(task)` on the whole line. The result would depend on the order of the
  extensions, and one careless expression could eat another attribute.
- `TaskNode.fields` holds the value and the text it was read from. A task that is in memory while its extension goes
  away is written from that text.
- `keepOn` is required and says which copies of a task keep the field. It replaces lists of properties in
  `spawnNextRepeatIfNeeded` and `captureText` that every new field has to be added to today.
- After `task-field` changes, the store reads the lists again, as it does when a field name changes. Pending saves
  are written first.
- The API keeps `estimate` and `spent` on its task objects.

### Unknown fields are set aside before anything else is read

The reader first sets aside every `[name::value]` that no loaded field accepts, and puts it back into the title
unchanged at the end. This is what makes unloading safe, and it fixes the damage shown under "Context", which happens
today without any sub-plugin.

- motivated_by: [[lat.md/decisions#Decisions#Read leniently, write canonically]]
- Rejected: a fixed list of the names of all bundled sub-plugins. It would not protect the fields that users or
  other plugins write.
- Consequence: `[note::📅 2026-12-30]` no longer gives the task a date. That it did was an accident.
- Custom repeat rules already stop at `[`, so they don't take such fields in.

### Sections describe themselves with traits

A section states what it can do (`SectionTraits`) instead of being compared with a name. This is the largest
part of the work: a new section only works once the header, the shortcuts, the batch bar and the clipboard ask for
traits.

- motivated_by: [[lat.md/decisions#Decisions#One view with sections]]
- If the open section goes away, the view shows "My day". The saved "Default view" is kept, because the feature may
  come back.

### Row items are data, not components

A row item returns text, icon, tooltip and tone, and the core draws it. Rows are drawn by the hundred, all of them must
follow the same rules for wrapping and phones, and the core keeps control over markup, keyboard and touch.

- motivated_by: [[lat.md/decisions#Decisions#Cheap setup per task row]]
- motivated_by: [[lat.md/decisions#Decisions#Two-row task rows by row width]]
- Rejected: a Svelte component per item, for its cost per row.
- The mark of the focused task at the row's circle is not a row item. The core draws it from `task-timer`.

### `task-lifecycle` returns minutes instead of changing the task

Several extensions may add time to a task that is being closed. Each returns minutes and the core adds them up in the same
undo step, so the order of the calls does not matter.

### `task-timer` is what others may know of the timer

"What now?" starts focus sessions, puts the focused task first and shows the session's buttons. It asks the point
`task-timer`, which is empty while the timer is off, instead of importing the timer.

- Consequence for [[lat.md/decisions#Decisions#Timer owned by the plugin]]: the timer is owned by its
  sub-plugin, which lives as long as the plugin does. It still runs without an open view.

### All commands are registered once and hidden while off

Commands keep their ids and are registered with Obsidian when Shixu loads, also for features that are off. Their
`checkCallback` returns false until the feature is on.

- motivated_by: [[lat.md/constraints#Constraints#Hotkeys are stored per command id]]
- motivated_by: [[lat.md/decisions#Decisions#Stable command ids with prefixes]]
- Rejected: removing them with `Plugin.removeCommand`. Obsidian's hotkey settings would no longer list the command, so
  the user could neither see nor change its hotkey while the feature is off.

### The switch lives in the synced settings

`data.json` gets `disabledFeatures: string[]`. Unknown ids are kept, for devices with different versions. A change
that arrives by sync goes through the same code as the switch, so a session running on that device is recorded there.

- Rejected: a list of enabled features. A feature added later would be off for everyone who has saved settings.

### Failures leave out the smallest part

If `setup()` throws, none of the sub-plugin's extensions are published. Later calls into an extension go through one
guard, which logs an error once per extension:

| Fails | Result |
| --- | --- |
| `parse` of a field | the field is treated as unknown |
| `serialize` of a field | the text last read is written; a new value is refused with a notice |
| `render`, `count`, `addTo`, `show` | the item is left out |
| `closing`, `removing` | the task is closed or deleted without it |

## Left out for now

- `repeat-rule`: dropped from this change on request. Rules stay text in `TaskNode.repeat`, read by the functions
  in `parser/dates.ts`, so a point can be added later without a change to files.
- `quick-add-rule`, `query-field`, `stats-card`: useful once a feature with a field of its own (goals, "Waiting
  for") moves out. Neither of the first two sub-plugins needs them.
- Panes of their own, like the Today panel: Obsidian's public API can register a view type but not remove a single one
  before the whole plugin unloads.
- Not planned: sort modes, drag and drop, undo and the reading of list files. They are the core.

## Risks / Trade-offs

- **The traits touch many files at once** → convert the comparisons first, as a change of its own without visible effect,
  covered by the existing tests.
- **Rows become slower through the indirection** → compare the time to draw a long list before and after; keep the
  built-in details as direct calls if the difference is noticeable.
- **"Focus timer" off, but "Focused time" stays in "Statistics"** → chosen so that switching off never hides recorded
  data. It is one card, shown only if the focus log has sessions.

## Migration Plan

Each step can be merged on its own. Only steps 1 and 4 are visible to the user.

1. Keep unknown fields whole.
2. Registry and host, with the core's sections, sidebar groups and row details as the first extensions.
3. Task fields, with `estimate` and `spent`.
4. "Memos" and "Focus timer" as sub-plugins, with their switches.

Going back to an older version needs nothing: it ignores `disabledFeatures` and shows both features.

## Open Questions

1. Should users be able to switch features off at all? The proposal says yes. If the split is only meant to structure the
   code, the group "Features" is dropped; the rest stays.
2. Should the switches apply to all devices or to each one? The proposal syncs them, like nearly every other setting.
