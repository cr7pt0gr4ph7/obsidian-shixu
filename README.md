# Example data for the website

The example vault behind the pictures on [quiet-tasks.md](https://quiet-tasks.md) and in its mockups. All tasks and people in
it are made up. This branch shares no history with `v2` and is never merged.

| Folder | Holds |
| --- | --- |
| `vault/` | The vault: three lists (Work, Home, Reading), one goal and the plugin's settings |
| `pictures/` | The pictures taken from it, in full size, as used in `docs/website/src/assets` |
| `scripts/` | The scripts that took the pictures, as they were run |

## Open the vault

The plugin itself is not included. Build it with `pnpm build` on `v2`, copy `main.js`, `manifest.json` and `styles.css` into
`vault/.obsidian/plugins/quiet-tasks/`, open `vault/` in Obsidian and turn on community plugins.

The tasks are dated around **Wednesday, 30 December 2026, 15:10**. On any other day they show up as overdue or in the past. Either
move the dates, or set the clock as `scripts/1-start.js` does: it replaces `Date` inside Obsidian and leaves the computer's clock
alone.

## Take the pictures again

The scripts are a record of how the pictures were made, not a finished tool: they were run one after another by hand, and some
expect the state the one before left (completed tasks shown or hidden, list or board layout). Check every picture.

1. Start Obsidian 1.15.1 with `--remote-debugging-port=9222 --force-device-scale-factor=2` and open the vault.
2. Run a script with Playwright installed. `OUT` is the folder for the screenshots; `../crops` next to it must exist:
   `OUT=../shots node run.cjs 1-start.js`
3. The two `crop-*.cjs` scripts cut `week-board`, `matrix` and `week-list` out of the screenshots. They look for `shots/` and
   `crops/` in their own folder.
