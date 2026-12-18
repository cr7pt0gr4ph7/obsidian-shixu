## Context

`colorOf` and `iconOf` in `src/store.ts` read `listColors` / `listIcons` from the settings, keyed by
the list name; `colorOf` assigns and saves the first unused palette color for a list without one,
and `iconOf` falls back to an icon guessed from the name. Renaming and deleting a list move or remove
those entries. Colors are palette names (`blue` … `slate`), icons are ids from `LIST_ICONS`. Every place that
shows a list color sets the class `c-<name>`, which only sets the CSS variable `--sx-c`; all tints
are derived from that variable with `color-mix`.

The list file's frontmatter is kept as a raw string and written back unchanged in front of the
heading. The plugin does not parse it.

## Goals / Non-Goals

**Goals:**

- A list's chosen appearance travels with its file (copying, syncing, renaming outside the plugin).
- The frontmatter stays readable and is changed as little as possible.
- Existing vaults keep their colors and icons without any file being rewritten on update.

**Non-Goals:**

- Colors other than palette names and hex values (CSS names, `rgb()`, …), and icons outside the 16
  offered ones.
- A color picker for custom colors in the "List appearance" dialog (see Open Questions).
- Writing automatically assigned colors or name-based default icons into files.
- Moving every saved color and icon into the files at once.

## Decisions

1. **Precedence: frontmatter, then settings, then default.** A valid frontmatter value wins; else a
   value saved in the settings (from older versions, or an automatically assigned color); else the
   automatic color (saved in the settings as today) or the icon guessed from the name. Icon and
   color are resolved independently, so a file with only `icon:` keeps its saved color.
2. **Only explicit choices are written to the file.** "Apply" in "List appearance" writes both
   properties and removes the list's entries from `listColors` / `listIcons`. Creating a list,
   opening the view or assigning a default color never touches a file. This keeps "no file changes
   without a user action" and avoids rewriting every list on the first start after the update.
   - *Alternative:* migrate all saved values into the files on the first start. Every list file
     would change at once (noisy in Git and sync) without the user doing anything. Rejected.
   - *Alternative:* let "List appearance" keep a choice in the settings only. Rejected: a chosen
     appearance always goes into the file, so there is one place where the user's choice lives.
3. **Line-level frontmatter edits.** To read, the frontmatter is parsed with Obsidian's `parseYaml`.
   To write, the plugin replaces the value of an existing top-level `<name>:` line, or appends a
   `<name>: <value>` line before the closing `---` (creating `---` / `---` if the file has no
   frontmatter). Other lines, comments and formatting are kept byte for byte. Palette names and
   icon ids are written as plain words; a hex color is written in double quotes, because an
   unquoted `#` starts a YAML comment.
   - *Alternative:* `stringifyYaml` of the parsed object, or `FileManager.processFrontMatter`. Both
     reformat the whole block (comments, quoting, key order); `processFrontMatter` also writes the
     file separately from the plugin's own save, outside its self-write tracking. Rejected.
4. **Configurable property names, no built-in alternatives.** Defaults are `icon` and `color` in
   every interface language (frontmatter keys are conventionally English, and other plugins read
   `icon`). Unlike task fields, no other names are recognized, so a user can rename a property to
   avoid a clash with another plugin. Empty means the default; names containing `:`, a line break,
   or starting with `#` or `-` are rejected, as is using the same name for both. Renaming a
   property does not rewrite files, as for task fields.
5. **Colors are palette names or hex values.** A color value is valid if it is one of the 12
   palette names (case-insensitive) or a hex color `#rgb` or `#rrggbb` (case-insensitive). A
   palette color is shown with its `c-<name>` class as today; a hex color sets `--sx-c` to that
   value directly on the same elements, so icons, pills, circles and tints work unchanged. Hex
   colors are not palette colors: they don't count as "used" when an automatic color is chosen,
   and the dialog doesn't list a hex list as using a palette color. The dialog shows a list's hex
   color as an extra, selected swatch, so "Apply" keeps it unless the user picks a palette color.
   An unquoted hex value is read by YAML as a comment, i.e. as no value, and is ignored.
6. **Invalid values are ignored, not removed.** An unknown color or icon in the frontmatter falls
   through to the next source in decision 1 and stays in the file unchanged until the user applies
   an appearance.

## Risks / Trade-offs

- [Another plugin uses `icon` / `color` with other values, e.g. Iconize] → Unknown values are
  ignored, and the property names can be changed.
- [Two sources of truth while settings still hold old values] → The frontmatter always wins, and
  applying an appearance removes the settings entry, so the settings only shrink over time.
- [Appearance changes write the list file] → It is written through the plugin's normal save, so it
  is tracked as the plugin's own change and does not trigger a re-read. Like other list operations,
  it is not undoable.

## Open Questions

- Should the "List appearance" dialog get a color picker to choose a custom hex color, or is
  editing the frontmatter the way to set one?
