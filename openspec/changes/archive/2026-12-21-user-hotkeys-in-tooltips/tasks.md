## 0. Prerequisite

- [x] 0.1 `more-commands` is implemented. Verify: `openspec/specs/commands/spec.md` exists and
      `src/commands.ts` registers `view-new-task`.

## 1. Looking up and formatting hotkeys

- [x] 1.1 In `src/view/shortcuts.ts`, add `commandHotkey(app, commandId)`: the first hotkey the user
      bound to `quiet-tasks:<commandId>`, read from `app.hotkeyManager` behind a guard that returns
      nothing when the manager is missing or throws. Check the manager's current shape in
      Obsidian's source first (see "reading Obsidian's minified source" in
      `docs/agents/testing-in-obsidian.md`).
- [x] 1.2 Add `hotkeyText(hotkey)` (modifier order, Cmd on macOS, upper-case letters, named keys)
      and extend `withShortcut` to take the fixed key and a command id and join both with ", ".
      Annotate with `@tg: implements:: [[openspec:main-view#Shortcuts in tooltips]]` (the existing
      annotation stays on `withShortcut`).
- [x] 1.3 Extend the `obsidian` test stub with a settable hotkey manager on its `App`.
      Done in the UI tests' fake app (`test/ui/app.ts`, `FakeHotkeyManager`) and the harness's
      `hotkeys` option; the unit tests stub the manager directly.

## 2. Tooltips

- [x] 2.1 Pass the command ids at the seven controls of the design's table (`src/view/header/`,
      including the phone layout's search button and "Exit batch").
- [x] 2.2 Make the header read the hotkeys again when the view becomes active (the workspace's
      `active-leaf-change` event for the view's leaf), so a changed hotkey shows after the settings
      are closed. In Obsidian 1.15.1 closing the settings window fires no `active-leaf-change`, so
      the header also refreshes on `pointerenter` and `focusin` (see design decision 5).

## 3. Tests

- [x] 3.1 Unit tests for `hotkeyText` (`it.each`: modifiers, macOS, named keys) and for
      `commandHotkey` with no manager, no hotkey, one and several hotkeys.
- [x] 3.2 Component tests for the ten new scenarios (one added for the layout switch, "Hide
      completed" and the daily report), each annotated with
      `@tg: verifies:: [[openspec:main-view#Shortcuts in tooltips#<Scenario>]]` directly above the
      test call; the tests of the four existing scenarios keep their annotations.
- [x] 3.3 Run `npx vitest run` and `npm run build`. Both pass.

## 4. Documentation

- [x] 4.1 lat.md: extend [[view#The Quiet Tasks view#Keyboard#Shortcut tooltips]] with the user's
      hotkeys and the control-to-command table.
- [x] 4.2 Record the decision "User hotkeys named after the fixed key" in `lat.md/decisions.md`
      (`type: Decision`) with `- refines:: [[decisions#Shortcuts named in tooltips]]` and the
      rejected "replace the fixed key" option, and the constraint "User hotkeys are not in
      Obsidian's public API" in `lat.md/constraints.md` (`type: Constraint`, source: Obsidian API)
      with `- constrains:: [[openspec:main-view#Shortcuts in tooltips]] {strength: should}`. Use
      only edge names `tg ontology` lists; if `refines` does not allow Decision to Decision, use the
      edge the ontology has for it. (`refines` is Requirement to Requirement: used `motivated_by`.)

## 5. Check in Obsidian

- [x] 5.1 In real Obsidian: bind hotkeys to "Toggle batch mode" and "New task in current section"
      in the Hotkeys settings, close the settings and read the tooltips; remove one and read them
      again. Tell the user which Obsidian version was checked. Checked in Obsidian 1.15.1 (Linux):
      `getHotkeys`/`getDefaultHotkeys` have the expected shape; the settings are a separate window.
- [x] 5.2 Run `tg check`, `tg ontology check` and `tg trace main-view --gaps` and close every gap
      they report.
