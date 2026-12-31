# Installation

Install Quiet Tasks from Obsidian's community plugins, with BRAT or by hand. It works on desktop and mobile.

<!-- tabs: How to install -->

## Install from Obsidian Community (Recommended)

1. Open the plugin page in Obsidian with the button below. Or open **Settings → Community plugins → Browse** and search for **Quiet Tasks**.
2. Choose **Install**, then **Enable**.

**[Install in Obsidian](https://obsidian.md/plugins?id=quiet-tasks)**

## Install via BRAT

[BRAT](https://github.com/TfTHacker/obsidian42-brat) is a community plugin that installs plugins straight from GitHub and keeps them up to date.

1. Install **BRAT** under **Settings → Community plugins → Browse** and enable it.
2. Open Quiet Tasks in BRAT with the button below. Or run the command **BRAT: Plugins: Add a beta plugin for testing** and enter `quiettasksmd/obsidian-quiet-tasks`.
3. Choose the latest version, then **Add plugin**.

**[Install via BRAT](https://obsidian.md/plugins?id=obsidian42-brat)**

## Install manually from GitHub

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release on GitHub.
2. Create the folder `.obsidian/plugins/quiet-tasks/` in your vault and copy the three files into it.
3. Reload Obsidian and turn on **Quiet Tasks** under **Settings → Community plugins**.

**[Install latest release from GitHub](https://github.com/quiettasksmd/obsidian-quiet-tasks/releases/latest)**

<!-- /tabs -->

## Your first list

Every Markdown file in the task folder is a list. The folder is `Projects/Tasks` unless you choose another one, and a list can be as short as this:

```md title="Projects/Tasks/Home.md"
- [ ] Water the plants 📅 2026-12-10
- [ ] Book the dentist #health
```

You can write the file yourself or add tasks in the app: press `N` in Quiet Tasks and type. [Quick add](quick-add.md) lists the words it understands.

> **Do you already have a folder for tasks?** Choose it under **Settings → Quiet Tasks → Folders & files → Task folder**. Changing the folder doesn't move any files. [Learn more about settings](settings.md)

## Language

The interface is in Chinese when Obsidian is set to Chinese, and in English otherwise. To choose one yourself, open **Settings → Quiet Tasks → General → Language**. Restart Obsidian after changing its own language.

## Customization

Quiet Tasks comes with defaults that suit most vaults. If yours works differently, you can change almost everything about how your tasks are written to your Markdown files: the names of fields, the statuses, the folders, and whether emojis or words are used. You can do this at any time, also after you've added your first tasks.

[Learn more about customizing Quiet Tasks](customization.md)

## More to install

There are extensions for [Chrome, Thunderbird and GNOME](external-apps.md) that add tasks from web pages, mails and the top bar. If you used the plugin under its earlier name, read [Upgrade from Shixu](upgrade-from-shixu.md) first.
