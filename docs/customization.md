# Customization

Quiet Tasks works without any setup. If your vault already has its own conventions, or you'd like your files or the app to look different, you can change almost everything about them. This page shows what you can change and where to find it.

> **You can change your mind at any time.** Changing a setting never rewrites your lists. A list takes on the new format when Quiet Tasks next saves it.

## Your Markdown files

These settings are under **Settings → Quiet Tasks → Folders & files**. The [File format](file-format.md) page explains each part of a file.

| You can change | For example | Setting |
| --- | --- | --- |
| **Where files are kept** | Lists in `Work/Tasks` instead of `Projects/Tasks` | **Task folder**, **Goal folder**, **Memo folder** and **Template folder** |
| **Names of fields** | `[prio::yes]` instead of `[important::yes]` | **Field names** |
| **Names of list and goal properties** | `list-color` instead of `color` | **Field names** |
| **Emoji or name, for each field** | `[important::yes]` instead of `⏫` | The switches under **Field names** |
| **The emoji for the date** | `⏳ 2026-12-10` instead of `📅 2026-12-10` | **Date emoji** |
| **Task statuses** | A status "In review" for `[r]` | **Task statuses** |
| **Spacing** | Subtasks indented by two spaces instead of a tab | **Subtask indentation**, **Space after date emojis** |
| **What is kept in list files** | The icon and color of a list, or its number of open tasks | **Store list appearance in frontmatter**, **Write list figures to frontmatter** |

[Learn more about the settings for files](settings.md#folders--files)

### An example

The same task, first with the defaults and then with a few settings changed:

```md title="Projects/Tasks/Work.md"
- [ ] Prepare the review ⏫ 📅 2026-12-10
	- [ ] Draft the slides
```

```md title="Work/Tasks/Work.md"
- [ ] Prepare the review [prio::yes] ⏳ 2026-12-10
  - [ ] Draft the slides
```

### Rename a field

1. Open **Settings → Quiet Tasks → Folders & files → Field names**.
2. Enter the new name, such as `prio` for `important`. It must differ from the other names and can't contain `[`, `]` or `::`.
3. Leave the input. From now on, the new name is written whenever a list is saved.

The built-in English and Chinese names of task fields are still read, so your older lists keep working. Names of list properties are only read as set here. If you replace a name of your own with another one, tasks that still have the old name are no longer recognized by it. **Reset to defaults** restores all names.

### Add a task status

1. Open **Settings → Quiet Tasks → Folders & files → Task statuses** and choose **Add status**.
2. Enter a label and the character for the box, such as `r` for `[r]`.
3. Choose a type and, if you like, a symbol.

**To do**, **Completed** and **Failed** can be renamed and get other boxes, but can't be deleted. [Learn more about task statuses](file-format.md#task-status)

### What always stays the same

Some parts are fixed, so that Obsidian and other plugins can read your files: tasks are list items with a box, notes on a task are `>` lines below it, and dates are written as `YYYY-MM-DD`.

## The app

| You can change | For example | Where |
| --- | --- | --- |
| **The first view** | Open Schedule instead of My day | **General → Default view** |
| **Words for quick add** | Type dates in German | **General → Quick add languages** |
| **Look of a list** | An icon and a color for each list | Click the icon of the list in the sidebar |
| **Tags you see** | Leave out tags meant for other plugins | **Hidden tags** |
| **Clicks and swipes** | Edit a title by double-click | **Adding & editing tasks** |

[Learn more about all settings](settings.md)
