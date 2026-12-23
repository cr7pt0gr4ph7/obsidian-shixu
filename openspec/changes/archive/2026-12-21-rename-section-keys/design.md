## Context

`Section` in `src/view/sections.ts` is `"list" | "single-list" | "quadrant" | "schedule" | "undated"
| "repeat" | "memo" | "day" | "week" | "month" | "stats"`. The keys are compared all over the view's
components. The only place a key is saved is `settings.defaultSection` (default `"day"`); "Hide
completed" is saved per group (`tasks`, `plan`, `month`), not per section.

## Goals / Non-Goals

**Goals:**

- One set of section names for the code, the saved settings, the plugin API and links.
- Users who chose a default view keep it across the update.

**Non-Goals:**

- Renaming command ids, CSS classes that users may style in snippets, or translation keys.
- Renaming `single-list`, the setting `defaultSection` itself or the "Hide completed" groups.
- Any visible change.

## Decisions

1. **Rename the internal keys instead of mapping at the border.** The code uses `all`, `matrix`,
   `unscheduled`, `recurring` and `memos`; `schedule`, `day`, `week`, `month`, `stats` and
   `single-list` stay. The user chose this over a mapping table.
   - *Alternative:* keep the internal keys and translate them in the API and in links. No migration,
     but two vocabularies forever, and every new entry point needs the table. Rejected.
   - motivated_by: the public names of `plugin-api` and of the `obsidian://` links.
2. **`single-list` keeps its key.** Renaming it to `list` would give the old value `list` ("All") a
   second meaning in saved settings and in agents' and users' memory of the code.
3. **Old values are read forever, new values are written.** When the settings are loaded,
   `defaultSection` is mapped `list → all`, `quadrant → matrix`, `undated → unscheduled`,
   `repeat → recurring`, `memo → memos`. The mapped value is written with the next save of the
   settings, not by a save of its own, so loading the plugin does not write `data.json` just for
   this. The mapping has no version check: new versions never save an old name, so an old name
   always means the old section.
   - *Alternative:* a settings version number with one-time migrations. More machinery than one
     string needs. Rejected.
4. **Command ids stay.** Obsidian stores hotkeys by command id (`quiet-tasks:open-list`). Renaming the ids
   would silently drop the user's hotkeys. `more-commands` records the ids as stable.

## Constraints

- Obsidian stores hotkeys per command id. Binds: the ids of the existing section commands.
- `data.json` is synced between devices that may run different plugin versions. Binds: reading old
  values must keep working; see the risk below.

## Risks / Trade-offs

- [A device with an older plugin version reads `defaultSection: "all"` from a synced `data.json`] →
  The older version does not know the name and shows its fallback section ("My day"). Accepted;
  it corrects itself when that device updates.
- [A missed comparison with an old key compiles if the key is typed as `string` somewhere] → The
  `Section` union makes the compiler find comparisons typed as `Section`; a grep for the five old
  literals in `src/` and `test/` must come back empty apart from the mapping table.
- [Open pull requests and feature branches use the old keys] → Merge this change early and rebase
  the others; the renames are mechanical.
