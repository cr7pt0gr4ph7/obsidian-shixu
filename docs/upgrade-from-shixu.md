# Upgrade from Shixu

Quiet Tasks was called Shixu before. Obsidian sees it as a new plugin, so you install it once more and switch over.

## Switch over

1. Turn off **Shixu** under **Settings → Community plugins**.
2. [Install](installation.md) and enable **Quiet Tasks**.
3. Check that your lists and settings are there, then uninstall Shixu.

> **Don't run both at once.** They would edit the same list files.

## What moves over by itself

On its first start, Quiet Tasks copies these from `.obsidian/plugins/shixu/`:

- your settings
- the recently deleted tasks
- the activity log
- the focus timer

Your lists stay in their folders. Nothing in them changes.

If **Emoji shorthands** was off in Shixu, important, urgent, shelved, goals, blockers and links are still written with
their names. You now choose this for each field under **Settings → Folders & files → Field names**.

## What you change by hand

| What | Before | Now |
| --- | --- | --- |
| Links | `obsidian://shixu?…` | `obsidian://quiet-tasks?…` |
| Scripts | `plugins["shixu"]` | `plugins["quiet-tasks"]` |
| CSS snippets | `sx-` | `qx-` |
| List figures | `shixu_open`, `shixu_next_due` | `tasks-open`, `tasks-next-due` |

**Hotkeys** have to be set again in **Settings → Hotkeys**. Filter by `Quiet Tasks` to find the commands.

**List figures** under the old names stay in your list files and are no longer updated. Create the list dashboard again, or change the names in your own bases.
