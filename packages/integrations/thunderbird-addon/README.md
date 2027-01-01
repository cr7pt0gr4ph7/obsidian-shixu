# Quiet Tasks for Thunderbird

Turns mails into tasks in [Quiet Tasks](../../../README.md) and shows and completes tasks in Thunderbird 153 or later.

- **Add to Quiet Tasks**, in the message toolbar, the context menu of a mail and as Ctrl+Shift+Y, makes a task from the
  selected text, or from the subject when nothing is selected.
- The Quiet Tasks icon in the toolbar shows today's or all open tasks, with checkboxes.

[`docs/external-apps.md`](../../../docs/external-apps.md) describes installing and using it.

## Build and try out

```
pnpm -C packages/integrations/thunderbird-addon build
pnpm -C packages/integrations/thunderbird-addon test
```

The build writes `dist/addon/` and `dist/quiet-tasks-thunderbird-<version>.xpi`. To install the `.xpi`, open "Add-ons and
Themes" and choose "Install Add-on From File…". For development, load `dist/addon/manifest.json` under "Debug Add-ons".

## Connect

1. In Obsidian, turn on "Allow external apps" in the settings of Quiet Tasks.
2. In Thunderbird, click the Quiet Tasks icon in the toolbar, then **Connect**.
3. Obsidian asks whether Thunderbird may connect. Compare the code and allow it.

While Obsidian is closed, new tasks wait in Thunderbird and are sent once it runs again. While Thunderbird is not
connected, a window asks whether to connect now or later, or to discard the task. To disconnect, open the
add-on's settings with the gear in the popup.

The link in a task opens the mail in Thunderbird, also when Thunderbird is closed. Obsidian asks before it opens such a
link; tick "Always open mid:// links" to be asked only once. If nothing opens on Linux, make Thunderbird the program for
these links, with the name of its desktop file: `xdg-mime default thunderbird.desktop x-scheme-handler/mid`. Thunderbird
from the archive on thunderbird.net has no desktop file, so create `~/.local/share/applications/thunderbird.desktop` first:

```ini
[Desktop Entry]
Type=Application
Name=Thunderbird
Exec=/path/to/thunderbird/thunderbird %u
MimeType=x-scheme-handler/mailto;x-scheme-handler/mid;
```

The file of the Flatpak from Flathub is `org.mozilla.Thunderbird.desktop`. `xdg-mime query default x-scheme-handler/mid`
shows which program is set. Both commands are in the package `xdg-utils`, which Obsidian needs to open the links too.

To try the add-on without Obsidian, start the [mock server](../app-client/README.md) with
`pnpm -C packages/integrations/app-client mock`.

| File | Content |
| --- | --- |
| `src/background.ts` | Adding a task from the open mail |
| `src/mail.ts` | Title, note and link of the new task |
| `src/queue.ts` | The tasks that wait for Obsidian |
| `src/unsent.ts`, `src/connectDialogView.ts` | Asking about a new task while the add-on is not connected |
| `src/notices.ts` | Notifications |
| `src/client.ts` | The connection to Obsidian, on top of `packages/integrations/app-client` and `packages/integrations/webextension-client` |
| `src/popupView.ts`, `src/tasks.ts` | The popup and what it shows |
| `src/settingsPage.ts` | Connecting and disconnecting |
