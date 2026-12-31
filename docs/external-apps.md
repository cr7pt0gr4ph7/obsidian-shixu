# Chrome, Thunderbird and GNOME

Three extensions bring Quiet Tasks to where your tasks come from. They work with Obsidian on the same computer, while it is
running.

| App | New tasks from | Shows |
| --- | --- | --- |
| **Chrome Extension**<br>[Plugin Page](../packages/integrations/chrome-extension/README.md) · [Installation instructions](#chrome) | Selected text or the page you are on | Today or one list, in Chrome's side panel |
| **Thunderbird Add-on**<br>[Plugin Page](../packages/integrations/thunderbird-addon/README.md) · [Installation instructions](#thunderbird) | A mail or text selected in it | Today or all open tasks, in a popup |
| **GNOME Shell Extension**<br>[Plugin Page](../packages/integrations/gnome-extension/README.md) · [Installation instructions](#gnome) | A text field in the top bar | Today, in the top bar's menu |

Tasks you add while Obsidian is closed [wait in the app](#when-obsidian-is-closed). Phones and tablets are not supported.

## Install the extension

For now you build the extensions yourself from the source code, see [Build the apps](#build-the-apps).

### Chrome

Needs Chrome 140 or later.

[Build it](#build-the-apps), open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and
select the folder `packages/integrations/chrome-extension/dist`. Chrome loads it from there, so keep the folder.

### Thunderbird

Needs Thunderbird 153 or later.

[Build it](#build-the-apps), open **Add-ons and Themes** in Thunderbird, choose **Install Add-on From File…** in
the gear menu and select `packages/integrations/thunderbird-addon/dist/quiet-tasks-thunderbird-<version>.xpi`.

### GNOME

Needs GNOME Shell 46 to 51.

Run in the folder of the source code:

```bash
pnpm install
pnpm -C packages/integrations/gnome-extension build
gnome-extensions install --force packages/integrations/gnome-extension/dist/quiet-tasks@cr7pt0gr4ph7.github.io.shell-extension.zip
```

Log out and in again, then turn it on:

```bash
gnome-extensions enable quiet-tasks@cr7pt0gr4ph7.github.io
```

## Connecting an app to Obsidian

You do this once for each app.

1. Open your vault in Obsidian and turn on **Settings → Quiet Tasks → External apps → Allow external apps**.
2. Choose **Connect** in the app:
   - **Chrome:** click the Quiet Tasks icon in Chrome's toolbar. The side panel opens; choose **Connect**.
   - **Thunderbird:** click the Quiet Tasks icon in Thunderbird's toolbar, then **Connect**. Until then a notification reminds you when
     Thunderbird starts; click it to open the add-on's settings.
   - **GNOME:** click the Quiet Tasks icon in the top bar, choose **Settings**, then **Connect…** next to **Vault**.
3. The app shows a code of six digits, and Obsidian asks whether the app may connect. Choose **Allow** if both show the same
   code. If you did not just start this yourself, choose **Don't allow**.

An app is connected to one vault. If several vaults are open and allow external apps, each one asks: allow it in the vault whose
tasks you want to see.

To take the access back, choose **Disconnect** next to the app under **External apps**, or in the settings of the app. If
you disconnect in the app while Obsidian is closed, remove it in Obsidian as well.

**What a connected app may do:** read, complete, reopen and add tasks in this vault. Web pages, other computers and programs
that you have not allowed have no access. The setting applies to this vault on this device only.

## Add and complete tasks

### In Chrome

**Add a task:** select text on a page, right-click it and choose **New task from selection**, or press
`Alt + Shift + Q`. The "New task" dialog opens in Obsidian:

- The first selected line is the title. If you selected more, all of it is in the note.
- The task links to the page, at the place you selected.
- Without a selection, **New task from this page** or the same shortcut uses the page's title.

Nothing is saved until you confirm the dialog. The side panel's settings show the shortcut and let you change it; if another
extension uses it already, Chrome assigns none. In a PDF, or in a part of a page that comes from another website, use the
context menu. The button in the side panel needs a click on the toolbar icon first, on each page.

**View and complete:** the side panel shows today's tasks, overdue ones included, or a list you choose. Click the circle to
complete a task, and **Undo** to take that back.

**Change the icon:** right-click the toolbar icon, choose **Options** and pick a square, a circle or a calendar under **Icon**. The settings of
the side panel have the same choice.

### In Thunderbird

**Add a task:** open a mail and choose **Add to Quiet Tasks** above it or in its context menu, or press
`Ctrl + Shift + Y`. The "New task" dialog opens in Obsidian:

- If text is selected in the mail, its first line is the title. If the title doesn't show all of it, the note does.
- If nothing is selected, the subject is the title.
- The task links to the mail, unless Thunderbird could not find it again, such as a mail opened from a file.

Nothing is saved until you confirm the dialog. If the add-on isn't connected yet, a window asks what to do with the task:
**Connect** keeps it and starts connecting, **Connect later** only keeps it, and **Discard task** drops it. Kept tasks are sent
once the add-on is connected. If you turn off **Ask again on next task**, later tasks are kept without asking until you close
Thunderbird; a notification tells you about each.

**Open the mail from the task:** click the link in Obsidian. Thunderbird opens the mail, also if it was closed.

- Obsidian asks before it opens such a link, until you tick **Always open mid:// links**.
- If Thunderbird is already running, Obsidian can stay in front: switch to Thunderbird yourself.
- If nothing opens on Linux, Thunderbird is not set up for `mid:` links yet. That is always so with the archive from
  thunderbird.net; the [add-on's README](../packages/integrations/thunderbird-addon/README.md#connect) says what to do.
- Thunderbird 153 doesn't find a mail whose internal id has rare characters such as `%`. Thunderbird 162 does.
- Tested on Linux with Thunderbird from thunderbird.net only, not with the packages of Linux distributions, Flatpak or Snap,
  and not on Windows and macOS. On macOS the links may not reach Thunderbird.

**View and complete:** the popup of the Quiet Tasks icon in the toolbar shows today's tasks, overdue ones included, or **All** open
ones. Check a task to complete it; until you close the popup, clearing the checkbox takes that back.

**Change the icon:** right-click the Quiet Tasks icon in the toolbar, choose **Settings for Quiet Tasks…** and pick a square, a circle or a calendar
under **Icon**.

### In GNOME

**Add a task:** open the menu, or press `Super + Alt + N` in any window, type the task and press
`Enter`. The text is read like quick add in Obsidian, so `Call Anna tomorrow 14:00 #work` sets the date, time and tag.
The task is added at once, without a dialog. The settings change the shortcut or turn it off.

**View and complete:** the menu lists today's tasks, overdue ones included, and the number next to the icon says how many are
open. Click a task to complete it; until you close the menu, a second click takes that back. The button beside a task shows it in
Obsidian.

**Change the icon:** open the menu, choose **Settings** and pick a square, a circle or a calendar under **Icon**.

## When Obsidian is closed

- **New tasks wait in the app**, also when you restart it or the computer. A notification tells you so; click it
  to see the waiting tasks. The app sends them within about a minute once Obsidian runs with your vault. You can keep working
  in the meantime.
- From Chrome and Thunderbird, Obsidian then shows the "New task" dialog for each waiting task, one after the other. From GNOME
  they are added without a dialog, and "tomorrow" counts from the day you typed it.
- **Tasks can't be shown or completed** until Obsidian runs. The app offers **Start Obsidian**, which opens your vault.

## If something doesn't work

- **The app doesn't find Obsidian:** check that the vault is open and **Allow external apps** is on. The setting says below it
  whether apps can connect, and why not.
- **Obsidian is busy or refused the connection:** wait a minute, then connect again.
- **Tasks are missing:** if you chose a context in Obsidian, the apps show only its tasks. They name the context.
- **New tasks go to your Inbox** unless you choose a list in the app. To use another list, change **Settings → Quiet Tasks
  → Adding & editing tasks → Default list for incoming tasks** in Obsidian.
- **Overdue tasks are listed under Today:** Quiet Tasks dates them today, unless you turn off
  **Move overdue tasks to today** in its settings.
- **Statuses:** tasks in progress and waiting ones are marked in every app. Failed tasks are listed only in Chrome, under
  the completed ones. Your own statuses show as the type you gave them; set a status in Obsidian.
- **A completed overdue task is gone:** it belongs to its own day, as in Obsidian. Use the app's undo described above, or
  **Undo** in Obsidian.

## Tested so far

| App | Tested | Not tested yet |
| --- | --- | --- |
| Chrome | Linux, with Obsidian | Windows and macOS |
| Thunderbird | Versions 153 and 162 on Linux, with Obsidian | Windows and macOS; opening a mail from the task's details while Thunderbird is closed |
| GNOME | GNOME 46 under Wayland, with Obsidian; GNOME 50 and 51 with a stand-in for Obsidian | GNOME 47 to 49; Obsidian with GNOME 50 or 51, with X11, or installed as Flatpak or Snap |

From Chrome and Thunderbird, bringing Obsidian's window to the front was tested on Linux with X11, not under Wayland and not on
Windows or macOS. If Obsidian stays in the background, switch to it yourself: the dialog is waiting there.

## Build the apps

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io/installation). Download the
[source code](../README.md#%EF%B8%8F-build-from-source) and run in its folder:

```bash
pnpm install
pnpm -C packages/integrations/chrome-extension build
pnpm -C packages/integrations/thunderbird-addon build
```

For GNOME, see [above](#gnome). If the settings of Quiet Tasks have no **External apps**, your version of the plugin is
too old: build the plugin from the same source.

Developers can connect programs of their own, see the [External apps API](external-apps-api.md).
