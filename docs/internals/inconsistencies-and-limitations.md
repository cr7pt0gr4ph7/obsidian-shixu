# Inconsistencies and limitations

Places where two parts of Quiet Tasks that look alike behave differently, or where something can't be expressed. They are known
and kept for the reason given; this page is for people who work on the plugin.

## Search and filters

### A hidden tag in the search shows more tasks than the pill

The pill `-#x` and the search `-tag:#x` are not the same:

| | Tested on | A task tagged `#x` with an untagged subtask |
| --- | --- | --- |
| Pill `-#x` | The top-level task | Hidden |
| Search `-tag:#x` | The task and each of its subtasks; one match is enough | Shown, because the subtask doesn't have the tag |

The same holds for `-context:` and the hidden contexts, and for `-goal:` and the hidden goals. `-list:` is not affected: a task
and its subtasks are in the same list.

**Why it stays:** a search shows a task when the task or one of its subtasks matches. Changing this for `-` would change the
results of existing searches.

**Exact forms:** `is:(…)` tests the top-level task alone.

| Pill | Same tasks in the search |
| --- | --- |
| `-#x` | `is:(-tag:#x)` |
| Hidden context "Work" | `is:(-context:Work)` |
| `-◎ Ship v2` | `is:(-goal-self:"Ship v2")` |

`is:(-goal:"Ship v2")` is not exact: inside `is:(…)`, `goal:` also counts the goals of the task's list, which the pill ignores.

### A shown tag next to a search text

The pill `#x` with the search `call` shows a task when "call" is in one subtask and `#x` on another. The search `tag:#x call` needs
both on the same task, or the tag below the one with the text. The exact form is `is:(has:(tag:#x)) call`. Contexts and goals work
the same way. Without other terms, `tag:#x` alone is exact.

### Only exact terms become pills

Because of the two differences above, [reading a search text as a filter](search.md#the-filter-as-a-query) leaves `-tag:#x` and
`tag:#x call` in the search box. They are not turned into pills, because the board would then show other tasks than the text says.

Some more texts stay in the search although one could expect pills: a list or context that doesn't exist, nested tags (`tag:#x/`),
`tag:#x OR tag:#y`, and a second group of lists or contexts.

### Quick filters come back as search text

A quick filter or a filter of the matrix is written as a search term, such as `is:(is:overdue)`. Read back, it stays in the search
box and is not selected in the filter bar again: the text doesn't say which board it is for.

### Dates that end before they start

For a task whose start date is after its date, the matrix filters "This week" and "This month" and the search `date:this-week`
can disagree: the search looks at the date alone, the matrix at both days.

### "Waiting for" searches each waiting task

"Waiting for" tests the search on the waiting task itself, which can be a subtask, and the pills on its top-level task. A shown
tag typed as `tag:#x` therefore looks at the waiting subtask there, while the pill `#x` looks at the whole task. `is:(…)` looks at
the top-level task on every board.

### What a search text doesn't hold

The text of the whole filter has only filters. The section or list page that is open, "Hide completed", the sort mode and the
separate search texts of "Goals" and "Memos" are not in it. "Statistics" ignores the search, so a filter that stays in the
search box has no effect there.

Lists, contexts and goals are stored by name: a text saved elsewhere doesn't follow a renamed one.

## Outside Obsidian

### The web app needs Obsidian closed

The [web app](https://quiet-tasks.md/app/) opens a vault in the browser. In its first version, the vault must not be open in Obsidian
at the same time. The app asks for this on each opening, and again if a file that Obsidian writes while it runs changes. The live demo is
not affected, as it keeps its files in memory.

**Why:** both programs would run the whole of Quiet Tasks on the same files. Before it saves, Quiet Tasks notices that a file
changed since it was read. That was built for the Markdown editor and sync tools, not for a second Quiet Tasks. Not tested are:

- both saving the same list at nearly the same time;
- undoing a change after the other program has changed the list;
- work that both do on their own, such as postponing overdue tasks;
- entries in the activity log and the deleted tasks file;
- the settings in `data.json`, where the last one to save wins.

**Until when:** more exhaustive tests of these cases are planned. The limit stays until they show that both can be open.

### What the web app can't do

- **Browsers:** it needs a desktop browser with access to folders, such as Chrome or Edge. Firefox, Safari and phones don't have it.
- **Vaults:** only folders with a `.obsidian` folder are opened. A vault whose settings folder was renamed in Obsidian is refused.
- **Deleted files** always go to `.trash` in the vault, whatever Obsidian is set to do with them.
- **Some files are not seen:** the browser hides symbolic links and names that Windows doesn't allow, such as `What?.md`. They are left alone.
- **Goals sorted by creation** are sorted by their last change, as the browser doesn't tell when a file was made.
- **Version:** the web app follows the branch `v2` and can be ahead of the installed plugin. With a much newer plugin than the app knows,
  the vault can only be looked at.

### What can still get lost with the web app

- **A change by another program at the same moment:** the app looks at the file right before it replaces it. What another program saves in
  the few milliseconds after that is overwritten.
- **A crash between two files:** moving a task to another list changes two files. If the browser or the computer stops in between, the
  task can be missing or there twice.
- **Another browser:** the app keeps a second tab from opening the same vault, but not a second browser or profile.

### A moved task when the other list was changed

Moving a task from one list to another saves two files. If the second one was changed outside Quiet Tasks at that moment, its save is
given up, and the task is in neither file until you undo the move. The web app undoes it by itself. In Obsidian, use Undo right away.
