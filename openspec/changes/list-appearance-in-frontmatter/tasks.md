## 1. Read and write the appearance in the frontmatter

- [ ] 1.1 Add the settings `listIconField` and `listColorField` (defaults `icon` and `color`) in
      `src/settings.ts`, and the initial values for settings that lack them. Verify: a test in
      `test/settings.test.ts` loads settings without them and gets the defaults.
- [ ] 1.2 Add helpers in `src/store.ts` that read a top-level property from a list's raw frontmatter
      (`parseYaml`) and set one by editing lines (replace an existing `<name>:` line or append one
      before the closing `---`; create the block if missing). Verify: tests for the scenarios "File
      without frontmatter" and "Other properties are kept", and that other lines stay byte for byte.
- [ ] 1.3 Make `colorOf` / `iconOf` use the frontmatter value if it is a palette color or a hex
      color / an id in `LIST_ICONS`, then the settings, then today's defaults. Verify: tests for
      "Appearance from the frontmatter", "Frontmatter wins over the settings", "Custom hex color" and
      "Unknown value".
- [ ] 1.4 Add one helper that applies a list color to an element (`c-<name>` class for a palette
      color, inline `--sx-c` for a hex color) and use it everywhere `"c-" + colorOf(...)` is built
      today (rows, sidebar, boards, detail drawer, "New task" dialog, statistics). Leave hex colors
      out of the "used" set for automatic colors. Verify: a test renders a row of a hex-colored list
      and finds `--sx-c: #2563eb`.
- [ ] 1.5 Make `setListAppearance` write both properties through the normal list save (so it counts
      as the plugin's own write) and delete the list's `listColors` / `listIcons` entries. Verify: a
      test with a fake vault checks the written file (hex colors in double quotes) and the settings.
- [ ] 1.6 Show a list's hex color as an extra, selected swatch in "List appearance"
      (`src/view/modals/appearance.ts`). Verify: a test for the scenario "Custom color is kept".
- [ ] 1.7 Add the two property names to "Markdown fields" in the settings tab (`src/main.ts`), with
      validation and "Reset to defaults". Verify: tests for the rejected names and the reset.
- [ ] 1.8 Run `npx vitest run` and `npm run build`. Both pass.

## 2. Check in Obsidian and document

- [ ] 2.1 In a test vault, apply an appearance to a list without frontmatter and to one with other
      properties; then edit `icon:` in the editor. Verify: the files look as in the scenarios, and
      the sidebar shows the edited icon without a restart.
- [ ] 2.2 In `README.md`, describe the `icon` / `color` properties, the accepted values (theme color
      names or quoted hex colors) and their settings in "Pure Markdown Syntax". Verify: the example's
      `icon: briefcase` and `color: "#2563eb"` are shown as described.
