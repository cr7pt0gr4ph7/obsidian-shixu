## Context

A list file's frontmatter is kept as a raw string. `parseFrontmatter` reads top-level properties
with `parseYaml`; `setFrontmatterProps` sets a property by replacing its `<name>: …` line or
appending one, and cannot remove a property or handle a value that spans several lines.
`setListAppearance` always writes both the icon and the color, and only while
`storeListAppearanceInFrontmatter` is on (off by default).

`addTask(list, text, parent, defaults)` merges the parsed text with the `defaults` the caller
passes; the "New task" dialog is the only caller for top-level tasks today and passes the values of
its fields. The dialog gets its presets (`dateStr`, `defaultList`, `defaultTag`, …) from
`openContextAddModal`.

The user set the scope: only a default date and default tags, both in the list file's frontmatter.

## Goals / Non-Goals

**Goals:**

- A list's defaults are visible and editable in its file and travel with it.
- The user sees a default before it is saved wherever a form is shown, and can remove it.
- One order of precedence for every way of adding a task.

**Non-Goals:**

- Other per-list preferences (sort order, "Hide completed", default priority, time or repeat rule).
- A fixed calendar date as a default.
- Changing existing tasks: no default is applied when a task is moved, edited or read from a file.
- Defaults for subtasks.
- Renaming the dialog to "Details" or adding a project flag (change "Project header for a list").
- A hint in the inline add row that shows the list's defaults (specified with that row).

## Decisions

1. **The defaults always live in the list file.** They are read and written whatever "Store list
   appearance in frontmatter" says; that toggle covers icon and color only.
   - *Alternative:* follow the toggle and keep defaults in the settings by list name while it is
     off. Two sources again, and defaults lost when a file is renamed outside the plugin, the bad
     consequence recorded in [[decisions#List appearance in the settings]]. Rejected.
   - *Alternative:* disable the section while the toggle is off. Makes the feature depend on an
     unrelated appearance preference. Rejected.
   - Relations: motivated_by [[decisions#Plain Markdown as the only data store]]; refines
     [[decisions#List appearance in the frontmatter#^frontmatter-opt-in]]: the promise "no file
     changes without a user action" still holds, because a file is only written when the user
     applies a default.
2. **Property names `default-date` and `default-tags`, each configurable.** Not `tags`: that is
   Obsidian's own property and would tag the list note. One configurable name per property and no
   built-in alternatives, as for `icon` and `color`
   ([[decisions#List appearance in the frontmatter]]). Renaming rewrites no file
   ([[decisions#Settings never rewrite list files]]). All list property names must differ from each
   other.
   - *Alternative:* fixed names. Fewer settings, but inconsistent with the icon and color names.
     Rejected by the user.
3. **Date values are a small English vocabulary.** `today`, `tomorrow`, `in N days` (N from 1 to
   365) and the weekday names `monday` … `sunday` (the coming such day, 1 to 7 days ahead, like the
   dialog's "Next Monday"). Read case-insensitively; the same in every interface language, like
   color names. Anything else, also a calendar date, is ignored and the line left alone, as an
   unknown color is.
   - *Alternative:* `+2`. YAML reads it as the number 2, which is unreadable when Obsidian's
     Properties editor shows or rewrites it. Rejected.
   - *Alternative:* any phrase quick add understands. Those words depend on the interface
     language, so a file would stop working when the language changes. Rejected.
   - *Alternative:* an explicit `none` that beats a day card's date. A task created on a day card
     would vanish from it. Rejected by the user.
4. **Tags are read leniently and written as one line.** Read: a YAML list of strings or one string
   split at spaces and commas; a leading `#` is dropped; values that are not valid tags
   ([[constraints#Obsidian tag syntax]]) are skipped. Written: a flow list without `#`,
   `default-tags: [out, errand]`; a tag YAML would not read back as the same string (`true`, `1e3`)
   is written in double quotes. Follows [[decisions#Read leniently, write canonically]].
5. **The line editor learns to replace a multi-line property and to remove one.** Obsidian's
   Properties editor writes lists in block style (`default-tags:` followed by `  - out` lines). When
   the plugin writes a property it replaces the property's line together with its continuation
   lines (the following lines that are indented or start with `- `), but only when the property's
   own line holds no value (nothing or a comment after the colon) or starts a block scalar (`|`,
   `>`), so an indented line after a one-line value stays; when a default is cleared it removes
   them. A frontmatter left without any line is kept as an empty block (`---` directly followed by
   `---`), which the reader now also recognizes as frontmatter. Every other line
   stays byte for byte, as [[decisions#List appearance in the frontmatter]] requires.
6. **"Apply" writes only what the user changed.** The dialog compares each of its four values with
   the value it opened with and passes only the changed ones on. An unchanged automatic color or
   name-based icon is therefore not written, which the old "always write both" would do as soon as
   the dialog is used for a default. With the toggle off, a changed icon or color goes to the
   settings and a changed default to the file. The settings entry of a property is removed only
   when that property is written to the file.
7. **Precedence: typed text, then the place, then the list default; tags are combined.** The place
   is whatever "Context defaults for new tasks" gives (a day card, the selected day, a schedule
   slot, the matrix date filter). "Unscheduled" counts as a place that gives "no date": a task
   created there keeps no date and stays on the board, but gets the default tags. Tags are combined
   ignoring case; the spelling already on the task is kept.
8. **In the dialog the defaults are presets; elsewhere the store applies them.** The "New task"
   dialog fills its date and tags fields from the chosen list and saves what the fields show, so
   "No date" on a list with a default gives no date. To support switching the list, the dialog
   remembers which date and which tags it filled in from a list: on a switch it removes those tags
   if still present and replaces the date if it still equals the one it filled in, then fills in
   the new list's defaults (the date only into an empty field). `addTask` gets a flag saying the
   caller already applied the defaults; without it (inline add row, pasted tasks), `addTask`
   applies them itself for top-level tasks.
   - *Alternative:* always apply at save. The user could not opt out for one task. Rejected.
9. **Defaults act once, at creation, on top-level tasks.** Moving a task into a list changes
   neither its date nor its tags, since the move would otherwise edit values the user set. The
   next occurrence of a repeating task is a copy, an imported task keeps what the import gave it, a
   subtask follows its parent, and a line typed into the file is never rewritten on read
   ([[decisions#Plain Markdown as the only data store]]).
10. **Split with automation rules.** A list default answers "what does a new task in this list
    get"; a rule answers "what happens to a task with these values". Rules that choose the list of
    a new task run before the defaults; the defaults of the final list then apply once and trigger
    no further rule pass. "Tasks in list X get tag Y" is not offered as a rule.

## Risks / Trade-offs

- A default written by hand in a form the plugin does not read (`default-date: 2027-01-01`) is
  silently ignored → the dialog shows "None" for it and the settings description lists the values.
- Block-style lists are rewritten as one flow line when the user applies default tags → only that
  property changes; all other lines are kept.
- The toggle's name suggests it covers every frontmatter property → its description says that list
  defaults are always stored in the file.
- A hand-written date the pills do not offer (`friday`, `in 5 days`) → the dialog shows it as an
  extra selected pill and keeps it unless the user picks another.

## Open Questions

The user did not answer these; the change takes the recommended option for each.

- "Unscheduled" beats a list's default date (decision 7).
- The hint in the inline add row is left to that row's change.
- The names `default-date` / `default-tags` and the vocabulary of decision 3.
- This change does not depend on "Project header for a list" and does not rename the dialog.
