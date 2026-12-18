## Why

With `list-appearance-in-frontmatter`, a list's color can be any hex color, but only by editing the
`color` property in the list file's frontmatter. The "List appearance" dialog offers just the 12
theme colors and shows an existing hex color as an extra swatch that cannot be changed. Users who
want a color outside the palette (e.g. a company color) have to leave the plugin and write YAML,
including the quotes a hex value needs.

## What Changes

- The color row of "List appearance" ends with a "Custom color" swatch. It shows the list's custom
  hex color if it has one, otherwise a neutral "+" swatch.
- Choosing it opens the system color picker; next to the swatches a text field shows the hex value
  and accepts a typed or pasted one (`#rgb` or `#rrggbb`, the `#` optional).
- The preview and the icon grid follow the picked color at once. "Apply" saves it like a theme color,
  written as `color: "#rrggbb"` in the list file.
- Like the theme colors, the custom swatch's tooltip names the other lists that use the same hex
  color.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `task-lists`: "List appearance dialog" (as `list-appearance-in-frontmatter` changes it) ends its
  color choices with a "Custom color" swatch instead of an extra swatch for an existing hex color.
  The new requirements "Custom color in the list appearance dialog" and "Hex color field" give the
  details.

## Dependencies

- Requires `list-appearance-in-frontmatter` (hex colors in the frontmatter and their display). It
  must be implemented and archived first.

## Impact

- Code: `ListAppearanceModal` in `src/view/modals/appearance.ts`, its styles in
  `src/styles/_modals.scss`, and new texts in `src/locales/en.json` / `src/locales/zh.json`.
- Tests: a component or DOM test for the dialog.
- Users' files: none beyond what "Apply" already writes.
