## Why

The view's sections have internal keys that do not match their names: `list` is "All", `quadrant` is
"Matrix", `undated` is "Unscheduled", `repeat` is "Recurring" and `memo` is "Memos". So far only the
code and one saved setting ("Default view") see these keys. The plugin API (`plugin-api`), the
`obsidian://` links and the new commands (`more-commands`) will show section names to script
authors and in links, where `list` meaning "All" would be a lasting source of mistakes. Renaming
the keys once, before anything outside the plugin depends on them, gives the code, the settings and
the public names one vocabulary.

## What Changes

- The sections get these names everywhere in the code and in saved settings: `all`, `matrix`,
  `schedule`, `unscheduled`, `recurring`, `memos`, `day`, `week`, `month`, `stats`. A single list's
  section keeps its key `single-list`.
- "Default view" is saved under the new names. A value saved by an earlier version (`list`,
  `quadrant`, `undated`, `repeat`, `memo`) is read as its new name and written back with the new name
  the next time the settings are saved.
- Nothing changes on screen: section titles, sidebar entries and the choices of "Default view" keep
  their texts.
- The ids of the existing commands (`open-list`, `open-quadrant`, ...) stay, so hotkeys the user
  bound to them keep working.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `settings`: new requirement "Section names in saved settings".

## Dependencies

None. `more-commands`, `plugin-api` and the capture and links work build on these names and should
be implemented after this change.

## Impact

- Code: the `Section` type and `SECTIONS` in `src/view/sections.ts`, every comparison with a section
  key in `src/view/` (about 80 places), `DEFAULT_SETTINGS.defaultSection` in `src/settings.ts`, the
  "Default view" choices in `src/settings-view.ts`, the settings loading in `src/main.ts` or
  `src/settings-compat.ts`, the `activate()` calls of the section commands in `src/main.ts`, and CSS
  class names derived from section keys, if any.
- Tests: tests that set or expect a section key; a new test for reading old values.
- Users' files: `data.json` gets the new value of `defaultSection` on the next save. Task and memo
  files are not touched.
- lat.md sections: [[view#The Quiet Tasks view#Quiet Tasks view]], [[architecture#Architecture#View]],
  [[settings]] (the saved settings).
- Decisions and constraints that bind the area:
  [[decisions#Plain Markdown as the only data store]] (`data.json` holds only settings and view
  preferences; this stays true).
- Requirements: adds `[[openspec:settings#Section names in saved settings]]`. Not changed, but
  implemented by the renamed code: `[[openspec:main-view#Sections]]`,
  `[[openspec:main-view#Opening the view]]`, `[[openspec:settings#General settings]]`.
