# Quiet Tasks for GNOME

An extension for GNOME Shell 46 to 51: an icon in the top bar whose menu shows the tasks of today, completes them,
shows them in Obsidian and adds new ones. It talks to the Quiet Tasks plugin on the same computer.

[`docs/external-apps.md`](../../../docs/external-apps.md) describes installing and using it.

## Install

```bash
pnpm install && pnpm -C packages/integrations/gnome-extension build
gnome-extensions install --force packages/integrations/gnome-extension/dist/quiet-tasks@cr7pt0gr4ph7.github.io.shell-extension.zip
# Log out and in again, then
gnome-extensions enable quiet-tasks@cr7pt0gr4ph7.github.io
```

Then connect it: open your vault in Obsidian, turn on "Allow external apps" in the settings of Quiet Tasks, choose
"Settings" in the extension's menu, click "Connect…" and allow it in Obsidian if both show the same code.

## Develop

- `pnpm test` tests the logic in Node, `pnpm build` checks the code and writes `dist/`. Neither needs GNOME.
- `test/shell/run.sh <folder>` tests the built extension in a GNOME Shell without a screen, connected to the mock server
  of `packages/integrations/app-client`, and leaves its log and pictures in the folder. It uses a home folder and message bus of its
  own, but the ports of the real plugin, so close Obsidian first.
- To try the extension without Obsidian, run `pnpm -C packages/integrations/app-client mock` and connect to it.
- Texts are in the source in English and in `po/` in other languages.

The design is described in `lat.md/gnome.md`, the behavior in the `gnome-extension` specification.
