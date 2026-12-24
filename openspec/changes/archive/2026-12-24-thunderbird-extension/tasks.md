## 1. Add-on on a stand-in for Obsidian

- [x] 1.1 Package `packages/thunderbird-addon/` with manifest, build of the `.xpi`, and English and Chinese texts.
- [x] 1.2 New tasks from the message button, the context menu and the shortcut, with title, note and `mid:` link.
- [x] 1.3 Popup with today's and all open tasks, completing and reopening, "Start Obsidian" and "Connect".
- [x] 1.4 Waiting tasks: number on the buttons, alarm.
- [x] 1.5 `@tg: implements::` and `@tg: verifies::` comments for each requirement and scenario.
- [x] 1.6 `lat.md/thunderbird.md` with decisions and constraints; the package in [[architecture#Packages]].

## 2. Connection to the plugin

- [x] 2.1 Replace the stand-in with the shared client package and its queue.
- [x] 2.2 Pairing behind "Connect", and a settings page.
- [x] 2.3 Test against the mock server, in Thunderbird 153 and 162 on Linux.
- [x] 2.4 Test against Obsidian with the plugin, in Thunderbird 153 and 162 on Linux.
- [ ] 2.5 Try out on Windows and macOS: "Start Obsidian", and opening a `mid:` link from Obsidian.

## 3. Finish

- [x] 3.1 User documentation in `docs/external-apps.md`: installing and connecting.
- [x] 3.2 Run `npm run check`, `npm run build`, `npm test`, `tg check`, `tg ontology check` and
      `tg trace thunderbird-extension --gaps`, and close every gap they report.
