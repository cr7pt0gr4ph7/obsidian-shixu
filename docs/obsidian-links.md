# `obsidian://` links

A link that starts with `obsidian://quiet-tasks` opens a view, a list or a task, or adds a task. Use it in phone shortcuts, launchers, scripts, bookmarks and notes. Links work on desktop and on phones.

```text title="Two examples"
obsidian://quiet-tasks?section=day
obsidian://quiet-tasks?add=Call%20Anna%20tomorrow%20%23phone
```

## Write a link

Put the parameters after `?` and join them with `&`. Replace special characters in the values with their codes:

| Character | Write |
| --- | --- |
| Space | `%20` |
| `#` | `%23` |
| `^` | `%5E` |
| `&` | `%26` |

With more than one vault, choose one with `vault`, as in Obsidian's own links: `obsidian://quiet-tasks?vault=Notes&section=day`.

## Open a view, a list or a task

| Parameter | Opens | Example |
| --- | --- | --- |
| `section` | A view, by one of the names below | `section=week` |
| `list` | A list | `list=Work` |
| `task` | A task with its details, by its list and its block id or title | `task=Work%23%5Ereview` |
| `tag` | The tag filter, in the view that opens or the one already shown | `section=matrix&tag=errand` |

A link without parameters opens Quiet Tasks as you left it. If there is no such view, list, task or tag, a message says so and nothing else changes.

The names for `section`:

| Name | View |
| --- | --- |
| `day`, `week`, `month` | My day, My week, My month |
| `schedule` | Schedule |
| `all` | All tasks |
| `matrix` | Matrix |
| `unscheduled` | Unscheduled |
| `recurring` | Recurring |
| `waiting` | Waiting for |
| `goals`, `memos` | Goals, Memos |
| `stats` | Statistics |

## Add a task

| Parameter | Sets | Example |
| --- | --- | --- |
| `add` | The task, read like [quick add](quick-add.md). Up to 500 characters are used. | `add=Buy%20milk%20tomorrow` |
| `list` | The list. Without it, the task goes to the **Default list for incoming tasks**. | `list=Home` |
| `note` | The note of the task. `%0A` starts a new line. | `note=Bring%20maps` |
| `link` | A web address or `[[note]]` to link to | `link=https%3A%2F%2Fexample.com` |

The link opens the "New task" dialog with everything filled in, so you can check it first.

### Add without the dialog

Any app or web page can open such a link, so Quiet Tasks asks you the first time: **Always ask** keeps the dialog, and **Add without asking** adds tasks right away from then on. You can change your answer with **Add tasks from links without asking** in the [settings](settings.md). The dialog still opens when the list in the link does not exist.

## Examples

### Save a web page as a task

Create a bookmark in your browser with this as its address. A click on it adds the page you are on, with a link back to it.

```js title="Bookmark address"
javascript:location.href='obsidian://quiet-tasks?add='+encodeURIComponent(document.title)+'&link='+encodeURIComponent(location.href)
```

### Open My day from the terminal

```sh
# macOS
open "obsidian://quiet-tasks?section=day"
# Linux
xdg-open "obsidian://quiet-tasks?section=day"
# Windows
start "" "obsidian://quiet-tasks?section=day"
```
