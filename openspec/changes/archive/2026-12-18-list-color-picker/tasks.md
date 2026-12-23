## 0. Prerequisite

- [x] 0.1 `list-appearance-in-frontmatter` is implemented and archived. Verify: `openspec/specs/
      task-lists/spec.md` contains "List appearance in the frontmatter".

## 1. Custom color in the dialog

- [x] 1.1 In `ListAppearanceModal` (`src/view/modals/appearance.ts`), replace the extra swatch for an
      existing hex color by a "Custom color" swatch at the end of the color grid, backed by a hidden
      `<input type="color">`. Show the custom color (inline `--qx-c`) or a neutral "+" swatch.
- [x] 1.2 Add the hex field: parse `#rgb` / `#rrggbb` with or without `#`, expand and lowercase it,
      mark invalid input, and keep the custom value when a theme color is chosen.
- [x] 1.3 Make the preview, its color label and the icon grid follow a custom color, and give the
      custom swatch the same "used by" tooltip as the theme colors.
- [x] 1.4 Add the texts ("Custom color", the hex field's label and placeholder, the invalid hint) to
      `src/locales/en.json` and `src/locales/zh.json`. Verify: `test/i18n.test.ts` passes.
- [x] 1.5 Add tests for the four scenarios (dialog mounted in jsdom with an in-memory store).
- [x] 1.6 Run `npx vitest run` and `npm run build`. Both pass.

## 2. Check in Obsidian

- [x] 2.1 On desktop, pick a color with the system picker and type one in the hex field; in the
      mobile layout (narrow window), check that the dialog fits and the hex field works. Verify:
      the list file has the quoted lowercase value and the sidebar shows the color.
