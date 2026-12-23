## Context

`ListAppearanceModal` (`src/view/modals/appearance.ts`) renders a preview, a grid of 12 color
swatches (class `c-<name>`) and a grid of 16 icons, and calls `setListAppearance(name, color, icon)`
on "Apply". After `list-appearance-in-frontmatter`, a color may also be a hex value, shown through an
inline `--qx-c`, and the dialog shows an existing hex color as an extra selected swatch.

## Goals / Non-Goals

**Goals:**

- Pick any color without editing the file, on desktop and on mobile.
- Keep the 12 theme colors as the quick, default choice.

**Non-Goals:**

- Saving a list of recently used custom colors.
- Transparency, `rgb()`/`hsl()` input or named CSS colors.
- Checking contrast against the light and dark themes (the user chooses the color deliberately).

## Decisions

1. **Native color input behind the custom swatch.** The swatch triggers a hidden
   `<input type="color">`, which opens the system picker in Obsidian on desktop (Electron) and on
   iOS and Android, and returns `#rrggbb`. No color-picker library is added.
   - *Alternative:* a picker built into the dialog (hue/saturation canvas). Consistent look on all
     platforms, but much more code and accessibility work. Rejected.
2. **Hex text field as well.** Native pickers differ in what they offer, and some cannot take a
   pasted value. The field shows the selected color's hex value (empty for a theme color), accepts
   `#rgb` / `#rrggbb` with or without `#`, case-insensitively, and applies it when it is valid. An
   invalid value is marked as invalid and does not change the selection; "Apply" then saves the last
   valid selection.
3. **Normalize to lowercase `#rrggbb`.** The picker returns that form anyway, and one form makes
   "used by" comparisons and diffs of list files simple. A `#rgb` value is expanded. A hex color
   already in the file that the user doesn't change is written back as it is.
4. **One custom choice per dialog.** The custom swatch holds the last picked custom color while the
   dialog is open; choosing a theme color selects that theme color but keeps the custom value, so the
   user can switch back before applying.

## Risks / Trade-offs

- [Native pickers look different per platform, and some Android WebViews show a basic picker] →
  The hex field works everywhere.
- [Custom colors can be hard to read in one of the themes] → Accepted; the preview shows the result
  before applying.
