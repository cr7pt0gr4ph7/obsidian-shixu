## 1. Extension

- [x] 1.1 Model, queue and grouping without GNOME imports. Verify: `packages/gnome-extension/test/model.test.ts`, `pure.test.ts`.
- [x] 1.2 Icon, number, menu, shortcut, "Start Obsidian". Verify: `packages/gnome-extension/test/shell/run.sh` in GNOME 46, 50 and 51.
- [x] 1.3 Settings for the number and the shortcut. Verify: the window opens in the same test.
- [x] 1.4 Record, clear and cancel a shortcut in the settings. Verify: `run.sh`.
- [x] 1.5 English and Chinese texts. Verify: the test compares the catalog with the source.
- [x] 1.6 Build the zip without GNOME tools. Verify: `gnome-extensions install` takes it in the same test.

## 2. Connection to the plugin

- [x] 2.1 HTTP adapter with libsoup. Verify: `packages/gnome-extension/test/server.test.ts` and `run.sh`, both against the mock server.
- [x] 2.2 Connect and disconnect in the settings. Verify: the same tests.
- [x] 2.3 A button that shows a task in Obsidian. Verify: `run.sh`.
- [x] 2.4 Try it with the plugin's server in Obsidian. Verify: by hand, see `lat.md/gnome.md`.
- [ ] 2.5 Try it with Obsidian installed as Flatpak and Snap.

## 3. Traceability and docs

- [x] 3.1 Annotate the code with `@tg: implements::` and the tests with `@tg: verifies::`.
- [x] 3.2 Describe the extension, its decisions and constraints in `lat.md/gnome.md`.
- [x] 3.3 Mention the extension in the README and describe it in `docs/external-apps.md`.
- [x] 3.4 Run `tg check`, `tg ontology check` and `tg trace gnome-extension --gaps`.
