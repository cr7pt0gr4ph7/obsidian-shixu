## Why

A list's color and icon are kept only in the plugin's settings (`data.json`), keyed by the list's
name. They are lost when the list file is copied to another vault, renamed or moved outside the
plugin, and they cannot be seen or edited in the file itself. The README already shows `icon:` and
`color:` in a list's frontmatter, as if they were read from there, but the plugin ignores them.
Keeping them in the list file fits the plugin's promise that all data lives in plain Markdown.

## What Changes

- A list's icon and color are read from two frontmatter properties of its file, `icon` and `color`
  by default, e.g. `icon: briefcase` and `color: teal`. The icon is one of the icons offered in the
  "List appearance" dialog; the color is one of its 12 color names or any hex color such as
  `"#2563eb"`. Other values are ignored.
- Choosing an icon and color in "List appearance" writes both properties into the list file's
  frontmatter, creating the frontmatter if needed. Other frontmatter lines stay as they are.
- The names of the two properties are configurable under Settings → "Markdown fields".
- Colors and icons already saved in the settings keep working as a fallback for lists whose file
  has no such property, and are removed from the settings once the user applies an appearance to
  that list. Colors assigned automatically to new lists stay in the settings, so no file is changed
  without a user action.
- When a list file's frontmatter is edited outside the plugin, the list shows the new icon and color.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-file-format`: "List file layout" keeps the frontmatter unchanged except for the icon and
  color properties the plugin writes.
- `task-lists`: "List color and icon" and "List appearance dialog" read and write the appearance in
  the list file; the new requirements "List appearance in the frontmatter" and "Writing the list
  appearance" give the details.
- `settings`: "Markdown field settings" gains the icon and color property names, specified in the
  new requirement "List property names"; "View preferences" keeps only fallback colors and icons.

## Impact

- Code: `colorOf`, `iconOf` and `setListAppearance` in `src/store.ts`, the list file writer (also
  in `src/store.ts`), the "Markdown fields" section of the settings tab (`src/main.ts`) and the
  settings defaults (`src/settings.ts`).
- Tests: `test/store.test.ts` (frontmatter reading and writing), `test/settings.test.ts`.
- Users' files: a list file gains `icon:` and `color:` lines only when the user applies an appearance
  to it.
- Docs: the example in `README.md` (`icon: briefcase`, `color: "#2563eb"`) becomes valid as it is;
  the "Pure Markdown Syntax" section explains the two properties and that hex colors must be quoted.
