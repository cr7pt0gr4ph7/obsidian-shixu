---
type: Decision
---
# Decisions

The design choices behind Quiet Tasks' behavior, with the alternatives they rule out. They are read from the specs and the code; where a reason is inferred, the section says so.

## Plain Markdown as the only data store

All tasks and memos live in ordinary Markdown files in the vault; the plugin keeps no database. The only other state is `data.json` with settings, view preferences and the day's skips of "What now?", and the running focus timer, kept on the device.

Skips are neither settings nor view preferences; see [[decisions#Skips saved with the settings]].

Disposable caches of outside data may live in the plugin folder: the calendar feeds as fetched last, one file per feed, which the next refresh writes again ([[decisions#Feeds are settings, events a disposable cache]]). User data still lives only in Markdown.

The focus timer is a third, transient kind of state: a session that runs or waits is kept in the device's local storage until it ends, see [[decisions#Running timer kept on the device]]. All recorded time is Markdown: the spent time on the task line and the session in the focus log.

Two more Markdown files, the [[data-model#Deleted tasks file]] and the [[data-model#Activity log]], lie in the plugin's own folder by default.

Tasks stay readable and editable in any Markdown editor, sync with the vault and survive uninstalling the plugin. In exchange every feature must be expressible in a task line, and the files can change under the plugin at any time.

<option id="markdown-files" outcome="chosen">

Lists as Markdown files in a folder of the vault, written in a syntax users already know.

</option>

<option id="plugin-database" outcome="rejected">

A JSON or database file owned by the plugin: easier to query and to keep ids in, but tasks would be locked away from the editor, search, links and other plugins.

</option>

<consequence kind="bad">

The plugin has to re-read files after outside edits and identify tasks without stored ids; see [[decisions#Task identity from content]].

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[data-model#List#List file]]

## One file per list

Each list is one Markdown file; nested lists are subfolders, and the list name is the file path. Frontmatter and the preamble are kept, so a list file can also be a normal note.

<option id="file-per-list" outcome="chosen">

A file holds all tasks of a list, with subtasks and notes as indented lines, so a list reads as one document.

</option>

<option id="file-per-task" outcome="rejected">

One file per task with properties in frontmatter: richer metadata, but hundreds of tiny files and no overview in the editor. Inferred, not stated in the specs.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[data-model#List]]

## Tasks plugin emoji syntax with inline fields

Dates, time, repeat and status dates use the Tasks plugin's emoji markers; attributes without one (postponed, order) use Dataview-style `[key::value]` fields.

Every attribute with an emoji also has a field, `⏫` and `[important::yes]`, and both are always read. The emoji is written by default; [[decisions#Emoji or field is chosen per field]] says how that is changed, and [[decisions#Date fields are named as in Dataview]] what the fields of dates are called. Users can switch the date to `⏳`, so files can match a vault already using the Tasks plugin.

<option outcome="chosen">

Emoji markers where the Tasks plugin has one, inline fields elsewhere.

</option>

<option outcome="rejected">

A syntax of Quiet Tasks' own: shorter, but unfamiliar and unreadable to other task tools.

</option>

- motivated_by:: [[constraints#Tasks plugin task format]] {weight: primary}
- motivated_by:: [[constraints#Inline field syntax]] {weight: secondary}

## Read leniently, write canonically

The parser accepts every variant it knows: both date emojis, both priority forms, spaces or none after emojis, one-digit dates, any letter case of field names. Saving a list always writes one canonical form chosen by the settings.

A file edited by hand keeps working, and a list converges on the configured form the next time it is saved. A read-then-write round trip of a canonical line is lossless.

Lines of the task section the parser does not recognize are not dropped: they become note lines or stay as they are, see [[decisions#Notes follow Markdown list items]] and [[decisions#Text outside tasks stays in place]].

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: primary}

## Notes follow Markdown list items

A task's note is what a CommonMark parser puts into the task's list item: lines indented to its content column, lazy continuation lines and nested list items that are not tasks. They are read as note lines and written back as `>` lines.

The plugin should not claim text that Markdown renders outside the task, and must not lose text that Markdown renders inside it. Task lines stay tasks wherever they are, except in fenced code blocks.

<option id="markdown-list-items" outcome="chosen">

Follow the CommonMark list item rules, and store the item's lines as note lines relative to the content column. Reuses the note model, editor and writer; the text shows up in the detail drawer.

</option>

<option id="all-lines-as-notes" outcome="rejected">

Every non-task line belongs to the task above it. Simpler, but pulls headings, rules and paragraphs that Markdown renders outside the list into a task's note and rewrites them as quotes.

</option>

<option id="raw-item-lines" outcome="rejected">

Store the item's lines raw and write them back unchanged. More faithful in other Markdown viewers, but a second, invisible kind of content that cannot be edited in the plugin and has to survive moving, copying and deleting tasks.

</option>

<consequence kind="bad">

The first save rewrites a task's plain lines as `  > ` note lines, which other Markdown viewers render as quotes. Unindented `>` lines directly below a task are no longer its note; they are kept as text outside tasks.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[data-model#Task#Note]] {weight: secondary}

## Text outside tasks stays in place

Lines of the task section that belong to no task are kept verbatim as text blocks on the list, each anchored to its position among the top-level tasks, and written back there on every save.

Runs of empty lines outside code blocks are collapsed into one.

A task manager that keeps its data in the user's own Markdown files must never delete or rewrite what the user wrote around the tasks.

<option id="anchor-by-position" outcome="chosen">

Anchor each text block to the index of the top-level task that followed it when the list was read; text after the last task stays at the end. Reordering, deleting or moving tasks away never moves or drops the text.

</option>

<option id="anchor-to-task" outcome="rejected">

Attach the text to the task above or below it. The text would travel with that task to another list, and need a fallback when the task is deleted.

</option>

<consequence kind="bad">

A task moved within its list can end up away from the text that described it.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[data-model#List#Text outside tasks]] {weight: secondary}

## Configurable field names

The names of the four inline fields and the word for "yes" are settings, so users can write them in their own language. The built-in English and Chinese names are recognized as well, whatever is configured.

Reading the built-ins keeps files written under the other language, or by the importer, working.

<consequence kind="bad">

A previous custom name is not remembered: after renaming a field, lines still using the old custom name are no longer recognized.

</consequence>

- motivated_by:: [[data-model#Field names]]
- motivated_by:: [[settings#Initial settings#Older installation]] {weight: secondary}

## Configured field names shadow built-in names

A configured field name is only read as its own field, even if it is another field's built-in name, so every line the plugin writes reads back with the same meaning.

For each field, the recognized names are its configured name and its built-in names, minus the names configured for the other fields, compared case-insensitively. Before, a name in two fields' lists was read as whichever field the parser stripped first: with urgent named `重要`, urgent tasks came back as important after a reload.

<option id="shadow" outcome="chosen">

Shadow: a configured name removes the same built-in name from every other field. Only configured names shadow; built-in names never overlap, so the parsing order no longer matters.

</option>

<option id="reject-builtins" outcome="rejected">

Reject a configured name that is another field's built-in name. Simpler, but it forbids useful names, such as swapping the English names, and settings that already hold such a name would need a migration.

</option>

<consequence kind="bad">

The shadowed built-in name no longer works for its built-in field. Lines written with it before the change, e.g. an important flag `[重要::是]` when urgent is named `重要`, are now read as the field the user's setting names.

</consequence>

- motivated_by:: [[decisions#Configurable field names]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary, note: "existing lines cannot be migrated, so reading must follow the settings"}

## Settings never rewrite list files

Changing folders, field names, the date emoji or the format options re-reads the lists but rewrites no file. A list takes the new form only the next time the plugin saves it for another reason.

The subtask indentation does not even re-read them, since it only changes how lists are written.

A settings change can never damage or mass-edit the vault, and is easy to revert.

<option outcome="rejected">

Migrating every list file at once: consistent files immediately, but a large, surprising edit across the vault and its sync history.

</option>

One exception: turning "Write list figures to frontmatter" on or off asks whether to write the figures to all lists or remove them from all lists. The toggle itself rewrites nothing; only a confirmed answer does, and it changes only the figure lines (see [[decisions#Computed list figures in the frontmatter]]).

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Read leniently, write canonically]]

## Subtask indentation follows the editor

"Subtask indentation" is "Like Obsidian" by default: a tab while Obsidian's "Indent using tabs" is on, four spaces while it is off, so list files look like lists typed in the editor.

[[packages/plugin/src/editorIndent.ts#readUseTab]] asks Obsidian at each write, so a change there applies to the next save without a reload. If the setting cannot be read, it is a tab, Obsidian's default. A saved choice stays: the plugin saves every setting, so most existing installs keep "1 tab", which writes the same as before.

<option outcome="rejected">

Turning a saved "1 tab" into "Like Obsidian": it cannot be told apart from a tab chosen on purpose, and files would change for users who turned Obsidian's setting off.

</option>

- motivated_by:: [[constraints#Editor settings are not in Obsidian's public API]] {weight: secondary, note: "why there is a fallback"}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary, note: "a change in Obsidian waits for the next save"}

## Freeze defaults on first launch

Settings without a saved value get an initial value on first launch, and it is saved at once. Existing vaults keep the Chinese folders and field names; new ones get those of the interface language.

Later changes of Obsidian's language never move a user's data to other folders or field names.

<option outcome="rejected">

Deriving defaults from the interface language on every start: switching Obsidian to another language would make existing lists disappear.

</option>

- motivated_by:: [[settings#Initial settings#Older installation]] {weight: primary}
- motivated_by:: [[constraints#Obsidian language is read at load]]

## Plugin language applies at once

The "Language" setting changes the plugin's texts as soon as it is chosen, without a restart: commands are re-registered, open views rebuilt and the settings tab rendered again.

Unlike Obsidian's own language, which the plugin only reads at load, its own setting is under the plugin's control, so nothing forces a restart.

<option outcome="rejected">

Applying the choice at the next start, like Obsidian's language: simpler, as texts translated once at load could stay, but the user would have to restart Obsidian to see the effect of a dropdown.

</option>

<consequence kind="risk">

Texts that a module translates once when it loads stay in the old language. Such tables go through `translatedTable`, and defaults are translated when read; a new one must too.

</consequence>

- motivated_by:: [[constraints#Obsidian language is read at load]] {weight: secondary}

## Task identity from content

Tasks get in-memory ids when lists are read. After a re-read, a task keeps its old id if a task with the same list, title, date and status existed before.

The selection, the open detail drawer and expanded rows survive outside edits without writing ids into the files.

A fresh duplicate matches its original on all four. On a re-read the first of the two lines keeps the old id, so the original keeps its identity; a drawer open on the copy closes on an outside edit. Accepted as is ([[decisions#A duplicate is the same task, open again]]).

<option outcome="rejected">

Writing a block id or an id field into every task line: exact identity, but clutter in every line the user reads.

</option>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## New lists from the list input right away

"New list" in the suggestions of the list input creates the list file at once, also in the "New task" dialog, and then chooses it; it does not wait for the task to be created.

Both places use one input with the same behavior, and the new list gets its color and icon immediately, so the dialog's list field shows them before the task is saved.

<option outcome="rejected">

Keep the typed name in the dialog and create the list together with the task: no empty list is left when the dialog is cancelled, but the drawer could not work that way, and the field could not show the list's color.

</option>

<consequence kind="bad">

Cancelling the "New task" dialog after creating a list there keeps the new, empty list.

</consequence>

- motivated_by:: [[view#List input]] {weight: primary}

## Add tag after the tag suggestions

The suggestions of a tag input end with "Add tag" and the typed tag, like "New list" in the list input. Asked for by the user.

Before, a new tag that is part of an existing one, such as `#work` beside `#workshop`, could only be entered after closing the suggestions with Escape, because Enter picks the highlighted suggestion.

Unlike "New list" it needs typed text: a tag has no file to create, and asking for its name in a dialog would only repeat the input.

<consequence kind="bad">

In "New task", Enter after a new tag now completes the tag, as it does for an existing one; a second Enter creates the task.

</consequence>

- motivated_by:: [[view#Tag input]] {weight: primary}

## Word-by-word ranking of list suggestions

The list suggestions match the typed text word by word and rank the matches in tiers: the exact name, all words in the typed order, some in order, then all words in another order.

Each typed word has to be found in a different word of the name, preferably at the start of that word. Within a tier, names come first where fewer words are only found inside a word, where the first word matches the first typed word, and with fewer untyped words; then alphabetically, with numbers compared by value. The pairing of typed and name words that keeps the most words in order is used.

<option outcome="rejected">

Prefix matches first, then names that contain the whole text: typing words in another order, or skipping a word of the name, finds nothing.

</option>

<option outcome="rejected">

Showing names that contain only some of the typed words: each extra word would widen the suggestions instead of narrowing them.

</option>

<option outcome="rejected">

Fuzzy matching of single letters (as in Obsidian's quick switcher): finds more, but ranks less predictably for short list names.

</option>

<consequence kind="good">

A typed word found inside a word (`work` in `Homework`) still matches, as before, so CJK names without spaces keep working.

</consequence>

- motivated_by:: [[view#List input]] {weight: primary}

## Ignore own writes when syncing

Vault events for files in the task and memo folders trigger a re-read, batched over 250 ms. Events for files the plugin wrote itself within the last 1.2 seconds are ignored.

The view picks up outside edits within moments without re-reading after each of its own saves.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

## Optimistic saves with rollback

A task change shows in the view at once; the store writes the list files in the background and, if a write fails or the file changed meanwhile, reads the list back from its file and says so.

The store's in-memory lists are the cache between the files and the view. An operation changes them, queues the new text of each changed list and triggers `"update"` right away, so the view follows the click without waiting for the vault. One writer per file writes the newest queued text, so changes made during a write go out together in the next one. [[packages/shared/task-store/src/store.ts#TaskStore#persist]] queues, [[packages/shared/task-store/src/store.ts#TaskStore#whenSaved]] waits for the queue; re-reading the lists, undo, list renames and deletions wait for it first.

Writes go through `vault.process`, which hands over the file's current text: if it differs from what the store last read or wrote, something else changed the file, and the store keeps that text instead of overwriting it. Then, or when the write fails, [[packages/shared/task-store/src/store.ts#TaskStore#rollBack]] re-reads that list (keeping task ids, also of tasks whose status went back), removes the list's unsaved changes from the undo steps (a step without snapshots left goes) and triggers `"save-failed"`, which the plugin shows as a notice. Lists of the same operation that were written stay written. The web app goes further in both: [[decisions#Outside changes end the undo steps of a file]] and [[decisions#Steps that are saved by half are taken back]].

<option outcome="chosen">

Roll back the whole list to its file: simple and always matches the disk, at the cost of also undoing other unsaved changes to that list.

</option>

<option outcome="rejected">

Replay the unsaved changes on top of the changed file: every operation would need to be re-applicable to a different task tree, the same problem as inverse operations in [[decisions#Undo by file snapshots]].

</option>

<option outcome="rejected">

Keep writing first and updating the view afterwards: correct, but every click waits for the vault, which can take seconds with sync tools.

</option>

<consequence kind="risk">

A change shows before it is on disk. If Obsidian quits within the moment the write takes, the change is lost, as an editor's unsaved text would be.

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary, note: "undo steps are file snapshots, so dropping a list's unsaved steps is enough"}

## Next occurrence as a new copy

Completing a repeating task keeps it as a completed line and inserts the next occurrence as a new open line right after it. No copy is made if an open sibling with the same title, date and rule already exists.

<option outcome="chosen">

A new copy: completions stay in the file, so the heatmap, statistics, streak and reports count them.

</option>

<option outcome="rejected">

Moving the same task to its next date: a shorter file, but the completion would leave no trace.

</option>

The copy is the same work again, so it keeps what was planned: a multi-day task its length (the start date moves with the date) and subtasks their priority. What belongs to one occurrence is dropped, such as the time spent and the dates of subtasks.

The duplicate check also sees a duplicated repeating task: while an unchanged duplicate is open, completing its twin creates no next occurrence. Two identical repeating tasks on one day are one series to the plugin.

- motivated_by:: [[data-model#Repeat rule]] {weight: primary}

## Auto-postpone overdue tasks

By default, open tasks whose date has passed are moved to today when the view opens or the day changes, and the days are added to their postponed counter. Users who prefer overdue dates can turn it off.

Today's boards then show everything still to do, and the counter keeps track of how often a task slipped.

<option outcome="rejected">

Leaving overdue tasks on their old date only: their date stays true, but they pile up on past days nobody looks at. Overdue tasks are still shown on today, so this remains a setting.

</option>

<consequence kind="risk">

A proposed time of a postponed task is removed with it, outside the undo history ([[decisions#A proposed time belongs to its day]]). Only times the plugin chose are lost; the notice stays as it is.

</consequence>

- motivated_by:: [[data-model#Postponed counter]] {weight: primary}
- motivated_by:: [[data-model#Task dates#Overdue task]]

## Undo by file snapshots

Before a task change, the plugin snapshots the full content of every list file it will touch. Undo writes the snapshots back. The history holds 30 steps.

Any operation, batch actions included, is undone exactly without an inverse for each kind of change.

A snapshot is the file's text as the store last read or wrote it, not the list formatted from memory. So undoing the first change to a file edited by hand brings back exactly what the user wrote, even the lines the plugin would rewrite on save.

<option outcome="rejected">

Inverse operations per action: less memory, but every new operation needs a correct inverse and multi-file batches are hard to get right.

</option>

<consequence kind="bad">

List creation and renaming, settings and auto-postpone are outside the history, because they change file names or settings rather than list content. They are still logged; deleting a list is a step of its own kind ([[decisions#Deleting a list is an undo step with its settings]]); see [[decisions#Activity log next to the undo steps]].

</consequence>

- motivated_by:: [[decisions#One file per list]] {weight: primary}

## Deleting a list is an undo step with its settings

The step holds the file's text, read right before it goes to the trash, and what the settings held about the list. Undoing writes a new file and puts the settings back.

A list can hold months of tasks, and its dialog is confirmed with Enter, so a wrong confirmation must be easy to take back. The step lasts as long as the session, like every other one. Keeping deleted lists longer is the deferred change `keep-tasks-of-deleted-lists`.

If the name is taken by then, the list comes back as `Old 2` ([[packages/shared/task-store/src/lists/undo.ts#freePath]]): both lists survive, and no text is overwritten or merged. The place in the order is found again by the neighbors the list had ([[packages/shared/task-store/src/lists/undo.ts#insertBack]]), because other lists may have moved. Earlier steps of the list are pointed at the new path, but not those below another deletion of the same path, which belong to that list.

A step whose file cannot be written stays on the stack, for every kind of step: its snapshots may be the only copy the user can reach.

<option outcome="rejected">

Moving the file back out of the trash: it may be the system's trash, Obsidian's `.trash` folder or none at all, and Obsidian has no call to restore from any of them.

</option>

<option outcome="rejected">

Putting the deleted tasks into the new list of the same name: the user made it as a separate list, and undoing would change it.

</option>

<option outcome="rejected">

Making renames undoable as well: a rename is undone by renaming back, and nothing is lost by it.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary}

## Deleting a folder spares other files

"Delete folder" deletes the lists the sidebar shows in the folder. The folder itself goes to the trash only if it holds nothing else; images, memos and hidden files stay in place.

- motivated_by:: [[decisions#Deleting a list is an undo step with its settings]] {weight: primary}

The dialog counts lists and tasks, because that is what the user sees, and undoing brings back exactly those. A file the sidebar never showed would be gone without a word, and a step can't hold it: snapshots are texts of lists. [[packages/shared/task-store/src/lists/undo.ts#trashPlan]] reads the folder from the disk, as the vault doesn't know hidden files such as a `.git` folder. Files that systems create by themselves, such as `.DS_Store`, don't count.

The step holds one snapshot per list, each with what the settings held about it. They come back in the reverse order, so each list finds the neighbors it had, and each leaves the step once it is written, so a second try doesn't write it twice.

If the trash refuses something halfway, the lists that are gone are written again, as for a rename: either the whole folder is deleted or none of it.

<option outcome="rejected">

Always moving the whole folder to the trash: undoing could not bring back the other files, and how to get them back depends on which trash Obsidian is set up to use.

</option>

<option outcome="rejected">

One undo step per list: a folder with more than 30 lists would push all earlier steps out, and one Ctrl+Z would bring back only one list.

</option>

## Folders are renamed in the vault

Renaming or moving a folder of "My lists" renames the folder itself in one step, not each list in it. Everything that names a list by its path then follows by prefix.

One rename is fast and can't stop halfway, images and notes beside the lists come along, and Obsidian updates the links. [[packages/shared/task-store/src/store.ts#TaskStore#renameFolder]] maps every name and path with [[packages/shared/task-store/src/lists/rename.ts#movedPath]] and, for list names, [[packages/shared/task-store/src/lists/rename.ts#movedList]]: the settings of the lists, the folder and file settings that lead into the folder, and the undo steps. A step would otherwise write the file at its old path again and bring the old folder back.

Two undo steps can come to mean the same path: a list deleted from `Job` earlier, and one of the folder `Work` that is now called `Job`. Undoing the deletion takes the steps of its path along to the free name it gets, so the steps of the renamed list are dropped first.

A move is the same operation with another folder above, also in the activity log, where `rename-folder` holds both paths. So whatever follows renames in the log follows moves without knowing about them.

- motivated_by:: [[decisions#One file per list]] {weight: primary}
- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary}

<option outcome="rejected">

Moving the lists one by one with the operation that renames a list: a failure in the middle would leave the folder in two halves, and its other files would stay behind in the old one.

</option>

<option outcome="rejected">

Joining the folder with one that has the name already: lists with the same name would have to get another one, and nothing could tell the two halves apart afterwards.

</option>

## List appearance in the settings

A list's color, icon, order position and pin were stored in the settings, keyed by the list's name, and moved along when the list was renamed in the plugin. This is still the default; color and icon go into the list file once the user turns that on.

<consequence kind="bad">

Copying, renaming or moving a list file outside the plugin lost its color and icon.

</consequence>

## List appearance in the frontmatter

A color and icon the user applies in "Edit list" are written into the list file's frontmatter (`icon: star`, `color: "#2563eb"`) and read from there before the settings.

Automatic colors and name-based icons stay in the settings, so no file changes without a user action.

The two lines are edited in place: an existing top-level `<name>:` line gets the new value, a missing one is appended before the closing `---`, and a missing block is created. Every other line stays byte for byte, and the file is written through the list's normal save, so it counts as the plugin's own write. The same edits set the list figures, where an empty value leaves nothing after the colon. Code: [[packages/shared/task-parser/src/format/frontmatter.ts#setFrontmatterProps]], [[packages/shared/task-store/src/store.ts#TaskStore#saveListProperties]].

<option outcome="rejected">

Move every saved color and icon into the files on the first start: each list file would change at once, noisily in Git and sync, without the user doing anything.

</option>

<option outcome="rejected">

Rewrite the frontmatter with `stringifyYaml` or `FileManager.processFrontMatter`: both reformat the block (comments, quoting, key order), and the latter writes outside the plugin's own-write tracking.

</option>

<option outcome="rejected">

Built-in alternative property names as for task fields: a single configurable name per property lets users avoid a clash with another plugin that uses `icon`.

</option>

<consequence kind="risk">

Old values stay in the settings as a fallback until the user applies an appearance to the list, so there are two sources for a while; the file always wins.

</consequence>

<option id="frontmatter-opt-in" outcome="chosen">

Make it opt-in: the setting "Store list appearance in frontmatter" is off by default, and while it is off the plugin neither reads nor writes these properties. Users who don't want the plugin to touch their list files' frontmatter keep the old behavior; switching moves no values.

</option>

- supersedes:: [[decisions#List appearance in the settings]] {reason: "appearance travels with the list file", since: "openspec change list-appearance-in-frontmatter"}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary, note: "renaming a property does not rewrite files"}
- motivated_by:: [[decisions#Ignore own writes when syncing]] {weight: secondary}

## List defaults in the frontmatter

A list's default date and default tags for new tasks live in two properties of its file's frontmatter, `default-date` and `default-tags`, each with a configurable name, and are always read from and written to the file.

The "Store list appearance in frontmatter" toggle keeps covering icon and color only. Its promise that no file changes without a user action still holds: a file gets the lines only when the user applies a default. The date is a small English vocabulary (`today`, `tomorrow`, `in N days`, weekday names) or a calendar date, the same in every interface language; tags are read leniently and written as one flow list, `default-tags: [out, errand]`. Code: [[packages/shared/task-store/src/lists/defaults.ts#parseDefaultDate]], [[packages/shared/task-store/src/lists/defaults.ts#formatDefaultTags]], [[packages/shared/task-store/src/store.ts#TaskStore#listDefaults]].

<option outcome="rejected">

Follow the appearance toggle and keep the defaults in the settings by list name while it is off: two sources again, and defaults lost when a file is renamed outside the plugin, as with [[decisions#List appearance in the settings]].

</option>

<option outcome="rejected">

Disable the dialog's "New tasks" section while the toggle is off: the feature would depend on an unrelated appearance preference.

</option>

<option outcome="rejected">

Use `tags` as the property: that is Obsidian's own property and would tag the list note itself.

</option>

<option outcome="rejected">

Write a relative date as `+2`: YAML reads it as the number 2, which Obsidian's Properties editor shows and rewrites as such. Phrases of quick add were rejected as well, because they depend on the interface language.

</option>

<consequence kind="risk">

A value the plugin doesn't read (`default-date: next week`) is ignored silently; the dialog shows "None" for it and the setting's description lists the accepted values.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#List appearance in the frontmatter]] {weight: secondary, note: "same line-level edits and one configurable name per property; the opt-in toggle stays limited to icon and color"}
- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: secondary}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary, note: "renaming a property does not rewrite files"}
- motivated_by:: [[constraints#Obsidian tag syntax]] {weight: secondary, note: "entries that are not valid tags are skipped"}

## A passed default date is not used

A calendar date as a list's default date (`default-date: 2027-01-31`) fills in the date of new tasks up to that day. After it, new tasks start without a date.

A fixed date suits a list for one event or deadline. Once it has passed, every new task would start overdue, and auto-postpone would move it to today with days counted that nobody lost. The line stays in the file and the dialog says that the date has passed, because only the user knows the next one. Code: [[packages/shared/task-store/src/lists/defaults.ts#resolveDefaultDate]].

<option outcome="rejected">

Use today instead: a date the user never chose for tasks of this list.

</option>

- motivated_by:: [[decisions#List defaults in the frontmatter]] {weight: primary}

## Apply writes only changed list properties

"Apply" in the list dialog compares the color, icon, default date and default tags with the values the dialog opened with and saves only the changed ones ([[packages/shared/task-store/src/store.ts#TaskStore#saveListProperties]]).

An automatic color or a name-based icon is therefore never written into a file just because the user set a default, and "Apply" without changes writes nothing. With the appearance toggle off, a changed color or icon goes to the settings and a changed default to the file; the settings entry of a property is removed only when that property is written to the file.

A default is replaced or removed together with the indented and `- ` lines below it, so a block list as Obsidian's Properties editor writes it goes as a whole ([[packages/shared/task-parser/src/format/frontmatter.ts#replaceFrontmatterProp]], shared with the goals of a list); every other line stays byte for byte, and a block left empty is removed.

<option outcome="rejected">

Write color and icon together on every "Apply", as before: setting only a default tag would write an automatic color and icon into the file.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary, note: "no file changes without a user action"}
- motivated_by:: [[decisions#List appearance in the frontmatter]] {weight: secondary, note: "its Apply wrote both color and icon; now each property only when changed", since: "openspec change list-defaults-for-new-tasks"}

## One dialog for everything about a list

The list menu has a single entry "Edit list" for the list's name, color, icon, goals and defaults for new tasks, like "Edit context" for a context. "Icon & color", "Edit defaults" and "Rename list" are gone. Asked for by the user.

Two of the three entries opened the same dialog, and the third a prompt for one more property of the same list. The name is now the dialog's first field, focused with its text selected, so renaming takes no more steps than with the prompt.

"Apply" renames first ([[packages/plugin/src/view/rail/menus.ts#openListDialog]]): a refused name then leaves the list as it was and the dialog open, and the undo step of changed goals holds the file under its new path. Renaming itself is still not undoable.

A list without a saved icon shows one derived from its name. If the new name derives another, the icon shown in the dialog is saved, since "Apply" must not change something the user saw and left alone.

<option outcome="rejected">

Keep "Rename list" as an entry of its own: a second place to edit the same list, and the dialog would show a name that can't be changed there.

</option>

- motivated_by:: [[decisions#Apply writes only changed list properties]]

## List defaults act once at creation

A list's defaults apply only when a top-level task is created in it. The "New task" dialog fills them into its fields as ordinary values the user can change or remove; elsewhere ([[packages/shared/task-store/src/store.ts#TaskStore#addTask]]) the store applies them.

Order of precedence: what the title says, then the place (a day card, the selected day, a schedule slot, "Unscheduled" as "no date"), then the list's default date. Tags from all sources are combined ignoring case. Moving a task into the list, subtasks, the next occurrence of a repeating task, imports and lines typed into the file get no defaults, and changing the defaults changes no existing task.

<option outcome="rejected">

Apply the defaults again when the task is saved from the dialog: the user could not opt out for one task.

</option>

<option outcome="rejected">

An explicit `none` date that beats a day card's date: a task created on a day card would vanish from it.

</option>

<consequence kind="good">

When the list is switched in the dialog, it takes out the date and tags it filled in from the previous list if the user left them alone, so a list's defaults never stick to a task in another list.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary, note: "a line read from a file is never rewritten"}

## Pages of icons instead of a taller dialog

The 48 list icons are shown on three pages of 16, turned with two chevrons in the "Icon" heading, so the picker takes the space it had with 16 icons. Asked for by the user.

Existing icons stay together on the first page. The chevrons hang over the heading's line instead of making it taller. The dialog opens with the page of the chosen icon, so the choice is never hidden at first.

The arrow keys choose while they move, like in the date pills of the same dialog, and turn the page at the left and right edge. The number of columns is read from the layout, since phones show 4 and wider windows 8 ([[packages/plugin/src/view/modals/palette.ts#paletteColumns]]).

Swipes over the icons turn the page too. They follow the rules of the swipes on task rows, including the guard at the screen edges, but not the "Swipe actions" setting: turning a page changes no task. See [[packages/plugin/src/view/modals/palette.ts#pageSwipes]].

The last three rows are mixed on purpose, not sorted by theme: dense and light icons alternate, and similar shapes don't touch. Asked for by the user. If a list name has keywords of several new icons, the one that comes first in the palette counts.

The new icons are also defaults for keywords in list names, checked after the older keywords, so only lists that showed the folder change. Their English keywords count only as whole words: short ones like "car" and "art" are in many others.

<option outcome="rejected">

All icons in one grid: six rows, twelve on phones, push the other fields of the dialog out of sight.

</option>

## Native color picker

The "Custom color" swatch opens the platform's own picker through a hidden `<input type="color">`. No color-picker library is added, and there is no separate text field for hex values.

The swatch keeps the last custom color while the dialog is open, so the user can try a theme color and switch back before applying. Its "+" mark turns into a check mark while the custom color is selected.

<option outcome="rejected">

A picker drawn in the dialog (hue and saturation canvas): the same look everywhere, but much more code and accessibility work.

</option>

<option outcome="rejected">

A hex text field next to the swatches for typed or pasted values: it helped where the native picker is basic, but made the dialog busier. Hex values can still be written into the list file.

</option>

<option outcome="rejected">

Keeping a list of recently used custom colors: more state in the settings for little gain, since each list keeps its own color in its file.

</option>

<consequence kind="risk">

A custom color can be hard to read in the light or the dark theme; the preview shows it before "Apply", and no contrast check is made.

</consequence>

- motivated_by:: [[decisions#List appearance in the frontmatter]] {weight: primary, note: "hex colors in the file had no way to be chosen in the plugin"}

## One view with sections

All boards live in one Obsidian tab that switches between sections, and only one such tab exists. Commands for a board open that tab on it.

The sidebar, filters, sort mode, undo and the detail drawer are shared by all boards, and keys such as Escape always reach the same view.

<option outcome="rejected">

One Obsidian view per board: users could place boards side by side, but filters, undo and the sidebar would be duplicated.

</option>

The Today panel is the one other view type: it has no sidebar, search, filters, undo or drawer of its own, so none of them is duplicated (see [[decisions#Today panel as a second view type]]).

- motivated_by:: [[view#Section]]

## Count top-level tasks in statistics

Statistics, reports, counts and progress bars count top-level tasks only; subtasks are steps of their parent, not work items of their own.

- motivated_by:: [[data-model#Task#Top-level task]] {weight: primary}

## Svelte components for the view

The view is written as Svelte 5 components that derive their content from the store, instead of classes that build the DOM by hand and rebuild it on every change.

Rebuilding the whole view lost scroll positions, focus and half-typed input, so every board needed code to save and restore them, and bugs such as a stale header after deleting a list came from parts that were not rebuilt. With Svelte the DOM is patched in place and each part shows what the store holds now. The styles stay in `packages/plugin/src/styles/` as before. Simple dialogs that are built once and keep no state, the confirmation and the text prompt, stay plain Obsidian modals.

<option outcome="rejected">

Keep the imperative components: no new build step, but every new board must keep restoring scroll and focus by hand.

</option>

<consequence kind="bad">

The build needs `esbuild-svelte`, and `svelte-check` replaces plain `tsc`. tg cannot link to `.svelte` files from docs, so docs link to the TypeScript helpers next to the components; annotations inside components still count for `tg trace`.

</consequence>

- motivated_by:: [[decisions#One view with sections]] {weight: secondary, note: "one shared view state makes reactive components a good fit"}
- motivated_by:: [[view#Quiet Tasks view]] {weight: primary}

## Bundle for current engines

The bundle targets Chrome 106 and Safari 15 instead of ES2018, so class fields and private members stay native in the output.

Svelte's runtime and the view context keep their state in private class fields. Lowered to ES2018, esbuild turns every access into a WeakMap lookup, and every block Svelte creates into WeakMap entries for the garbage collector to trace. Switching to "All" with 500 open tasks spent about a fifth of its time there. Obsidian's desktop app runs a much newer Chromium, and Safari 15 already supports private fields and methods.

<option outcome="rejected">

Keep ES2018: runs on older mobile WebViews that Obsidian 1.7.2 does not support anyway, at the cost of the WeakMap helpers on every state read.

</option>

- motivated_by:: [[decisions#Svelte components for the view]] {weight: primary}

## A menu of its own for the list name

A right-click or long press on the list name of a task row opens a menu about the list, not the task menu; it has no `⋯` button of its own.

The name already filters by a click, but nothing led from a row to its list: opening, editing or adding to it took a way through the sidebar. The filter entries add to the active filters like a Shift+click, since "Modify filter" promises to keep the others, and they carry a check mark so the menu also shows and undoes what is set. "Add task" presets what the `+` of the row's card would, plus the row's list.

Tags have a menu of the same kind, with the filter entries and "Remove tag". In batch mode "Remove tag" is left out, since it could be read as meaning the whole selection.

The Today panel has no filters, so its menu leaves them out, and "Open list" goes to the Quiet Tasks view.

The pill of a list filter in the filter bar opens the same menu, so a list has one menu wherever its name stands for the filter. It keeps all entries, "Show" and "Hide" included: they turn the filter around without going back to a row. The pill has no `⋯` either, since a click on it already removes the filter and the bar has little room. Tag pills open the tag's menu in the same way, without "Remove tag", as there is no task to take it from. The list and tag selectors of the matrix keep the browser's own behavior, as they are form controls.

<consequence kind="bad">

A right-click that hits the list name or a tag no longer opens the task menu. The rest of the row and its `⋯` button still do.

</consequence>

<option outcome="rejected">

A second `⋯` beside the list name or a tag: two of them in one row with different menus could not be told apart, and the meta line has no room to spare.

</option>

<option outcome="rejected">

The entries as a submenu of the task menu: that menu is long already, and they are about the list rather than the task.

</option>

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary, note: "the menu is built when it opens; a row only gains the listeners on the name"}
- -contradicts:: [[decisions#Menu button for every context menu]] {reason: "the row's menu button opens the task menu, and a second one in the row could not be told apart from it"}

## Cheap setup per task row

Work done for every task row is kept small, because boards mount hundreds of rows at once.

Drag and drop listeners are added and removed directly instead of through an `AbortController` per row, the coarse-pointer media query is created once instead of once per row, titles without `[[` are shown as plain text instead of going through the wikilink component, and translated strings are cached. Rows outside the viewport skip layout (`content-visibility: auto`).

- motivated_by:: [[decisions#Svelte components for the view]] {weight: primary}

## Two-row task rows by row width

A task row moves its meta information below the title when the row itself is at most 480 pixels wide, or when both don't fit beside each other, not only when the window is phone sized.

On a wide window a Kanban column or a narrow board still holds rows of about 300 pixels. With the tags and date kept on the title's line and never shrunk, the title was squeezed to a few characters per line. Each `.qx-task` is a CSS size container, and a container query applies the same two-row grid the phone layout uses, so it also follows subtask indentation. Rows are always block children of their board, so the containment never changes their width.

In a wider row many tags, a long list name and a date could still squeeze the title to one letter per line. The line is therefore a wrapping flex box in which the title asks for its own width, up to 40% of the row (`40cqw` of the same container): if the meta information doesn't fit beside that, it wraps below the title. A row with a short title, or with little meta information, stays on one line.

<option outcome="rejected">

A container on each board body (column, card, quadrant): fewer containers, but every board would need its own, and subtask indentation would not count.

</option>

<option outcome="rejected">

Let the meta information shrink and wrap on the title's line: the meta still takes width from the title. It moves below the title as a whole instead.

</option>

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary, note: "a pure CSS rule, no per-row script or listener"}

## First paint before all rows

After switching boards, task groups mount only the first rows of the board and the rest right after the first frame is painted.

A board with hundreds of open tasks then shows up as fast as a short one, and the remaining rows follow before the user can scroll to them. Stacked boards ("All", Unscheduled) tell each group how many rows are above it; completed tasks are not limited, they are paged anyway. With 500 open tasks, switching to "All" paints after about 17 ms instead of 125 ms after the Svelte rewrite, and has all rows after about 60 ms; the handwritten view on `v2` took about 55 ms for both.

<option outcome="rejected">

Virtualize the lists (mount only visible rows while scrolling): less work in total, but keyboard navigation, drag and drop, in-page search and the UI tests all assume every row exists.

</option>

- motivated_by:: [[decisions#Svelte components for the view]] {weight: primary}
- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary, note: "the same per-row cost, avoided for rows below the first screen"}

## Saving indicator after one second

The saving indicator appears only when writes have been running for one second, and stays at least half a second once shown.

One second is where users stop feeling that the program reacts directly and start wondering whether it got their input (Nielsen's response-time limits); before that, a spinner only adds flicker. The boards change only once the files are written, so without it a slow save looks like a click that was lost. The minimum time keeps an indicator that appears at 1.0 s and would vanish at 1.1 s from flashing. Writes of one action to several files are one stretch: the count must stay at zero until the next macrotask before it ends.

<option outcome="rejected">

Showing it at once: most saves take a few milliseconds, so it would flash on every click.

</option>

- motivated_by:: [[constraints#Writes to the vault can be slow]] {weight: primary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: secondary, note: "every action is a file write"}

## Saving indicator as an Obsidian notice

The saving indicator is an Obsidian notice, shown by the plugin, not an element of the Quiet Tasks view.

Notices are where Obsidian and other plugins report background work, so the indicator looks native and shows up wherever the write came from: the view, the "New task" dialog, a command or auto-postpone while the view is closed. A notice normally closes after a few seconds and a new one appears per call; this one is created with no timeout, closed by the plugin as soon as the writes are done, and only one is open at a time. Notices from every plugin share one corner, so the text names what is being saved, "Saving changes to tasks…", which tells the user that Quiet Tasks is at work.

<option outcome="rejected">

A pill floating in the view, first at the bottom of the board, then right below the header: it is invisible when the write starts outside the view, and it lies over the board's filter bar.

</option>

- motivated_by:: [[decisions#Saving indicator after one second]] {weight: primary}
- motivated_by:: [[constraints#Writes to the vault can be slow]] {weight: secondary}

## Menu button for every context menu

An item that has a context menu also shows a `⋯` button that opens the same menu, unless every entry of the menu is already a visible button next to it.

A right-click menu cannot be seen, so without a button users don't know it exists, and it needs a right mouse button or a long-press. The button shows it is there and is reachable with the keyboard. Where an item is one of many (sidebar entries, task rows), the button appears only while the item is hovered or has the focus, to keep long lists calm.

Where it applies:

- Sidebar lists, folders and tags: in place of the count, on hover or focus.
- Task rows: an overlay over the row's right end on hover or focus, so the title and meta information keep their places. It has an opaque background because row tints are translucent, and stays focusable (transparent, not hidden) so Tab reaches it. Its icon is a CSS mask, so rows need no extra `setIcon()` call. Phones hide it: long-press is the gesture there and a tap would leave a sticky hover.
- Chips, bars and events of the timeline and events of "Schedule": the same overlay as on task rows, sharing the class `qx-tlb-more`.
- Task rows on goal cards, with the task's menu; the rest of the card has the goal's.
- Rows of subtasks and links in the drawer: over the row's end on hover, left of the button that removes them.
- Memos in the memo list: the same overlay as on task rows; touch devices long-press the memo.
- Rows of "Recently deleted": always shown next to "Restore" and "Delete forever", as "Restore to list" is only in the menu.
- The title of a list's page: always shown beside it. Where the header has its own `⋯` (phones, narrow views), that menu holds the list's entries and the one beside the title is hidden: two `⋯` in one row with different menus could not be told apart ([[packages/plugin/src/view/rail/menus.ts#addListEntries]]).
- Section headers of "All" and "Unscheduled" and Kanban column headers: always shown, opening the list menu with "Select all". A Kanban column header's right-click used to open only "New task"; it now opens the same list menu as its `⋯`, which starts with "New task".

- Day cards, the days of "My month" and matrix quadrants: always shown after the `+`, since their menu also holds "Paste" ([[decisions#Paste entries get menu buttons on day cards and quadrants]]).

- Day headings of the timeline: over the count on hover or focus, since a 120 pixel column has no room for a third button.

- The columns of "Recurring", status columns, the "All" column, "Shelved tasks", the cards of "Waiting for" and "All day / no time" in "Schedule": always shown, since their menu holds "Select all" ([[decisions#Select all in the menus of cards]]).

<option outcome="rejected">

No button, right-click and long-press only: the menu stays undiscoverable and needs a right mouse button.

</option>

<option outcome="rejected">

A `⋯` in its own column of every task row: it would take width from titles, which the two-row layout exists to protect, and add a column of icons to every board.

</option>

<option outcome="rejected">

A `⋯` on every header, even where its menu only repeats the header's buttons: a second way to reach the same two actions, with nothing more behind it.

</option>

- motivated_by:: [[view#Menu button]] {weight: primary}
- motivated_by:: [[decisions#Two-row task rows by row width]] {weight: secondary, note: "the row button is an overlay so it takes no width from the title"}
- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary, note: "a CSS mask instead of setIcon() per row"}

## Group headers follow the row order

Group headers are inserted between the rows as they are sorted; grouping never moves a task. A header appears before each run of rows of one group, so a group can be split into several runs.

The order of a list is the user's (manual order) or the sort mode's, and dragging a task must put it exactly where it was dropped, also into the middle of another group. Headers are a reading aid, not a second sort key.

<option outcome="rejected">

Collect each group's tasks under a single header: the list would no longer show the file's or the sort mode's order, and a dropped task would jump back to its group.

</option>

<consequence kind="good">

Sort mode, manual order and drag and drop work the same with or without group headers; the headers come from one pure function, [[packages/shared/task-views/src/grouping.ts#groupRows]], tested without a view.

</consequence>

- motivated_by:: [[view#Section#List boards#Group headers]] {weight: primary}

## Shortcuts named in tooltips

Every control that has a keyboard shortcut names it in its tooltip, after the tooltip's text in parentheses, so shortcuts can be learned where they are used.

A shortcut that is only listed in the settings' help text is rarely found; the tooltip shows it right when the user reaches for the control with the mouse. The format follows the existing "New task (N)" and Obsidian's own tooltips. Keys are written as text (Ctrl, Shift, Enter, Esc), with Cmd for Ctrl on macOS, like the rest of the interface's texts.

Where a key works only while focus is in a group, such as the number keys of pill groups, the pills still name it: it is the only place the user can learn it. The last pill names 0, the key the specs give for the default ("No date", "Normal"), not its position. A button whose action has no key of its own, such as "Reopen" in the drawer, names none, even where a nearby shortcut does something similar.

<option outcome="rejected">

A shortcut list in a help panel or the settings only: it is out of sight while the user works, and the settings' help text already lists only the view's keys.

</option>

<option outcome="rejected">

Key caps drawn next to each button's text: they would take width in narrow dialogs and the drawer, for something only keyboard users need.

</option>

- motivated_by:: [[view#Keyboard#Shortcut tooltips]] {weight: primary}

## Settings tab from setting definitions

The settings tab describes its rows once, as Obsidian setting definitions, and both Obsidian's own renderer (1.13 and later) and a small compatibility renderer for older versions draw them.

[[packages/plugin/src/settings/view.ts#QxSettingTab#getSettingDefinitions]] returns groups of rows. Plain toggles and dropdowns are `control` definitions that read and write through the tab's `getControlValue` and `setControlValue`, which also run a setting's side effects (re-sorting the view, rewriting the field format, the quick-add languages). Rows with their own commit rules, such as the folder and field name inputs, are `render` definitions. The field names are a `page`: a link row that opens them in place of the other settings; so are most areas of the tab, see [[decisions#One page per settings area]]. The grouping rules are a `list`, so Obsidian moves them by drag and drop or Alt+Arrow keys, deletes them with its delete button. A group's description is a row of its own ([[packages/plugin/src/settings/compat.ts#groupDescription]]), because Obsidian's groups have none.

The button that adds a row to a list stands in the row above it, which names or explains the list, instead of being the list's own `addItem`: Obsidian draws that as a lone "+" in a header above the list's box, which looked unrelated to both. The class `qx-attached-list` joins the list's box to the row above.

[[packages/plugin/src/settings/view.ts#QxSettingTab#display]] passes the same definitions to [[packages/plugin/src/settings/compat.ts#renderSettingDefinitions]], which draws them with `new Setting(...)` as before: descriptions under the headings, and "Move up", "Move down" and "Delete" buttons for the rows of a list. [[packages/plugin/src/settings/compat.ts#renderSettingPages]] draws a page as a link row with its value and, once opened, as a header with a "Back" button above the page's items.

<option outcome="rejected">

Keep `display()` only: Obsidian 1.13 and later still call it while `getSettingDefinitions()` is empty, but the tab would not be searchable from Obsidian's settings search and would miss the native list controls.

</option>

<option outcome="rejected">

Two implementations, definitions and the old `display()`: every setting would be written twice and could drift apart.

</option>

<consequence kind="good">

Every setting is described once. Obsidian's settings search finds Quiet Tasks' settings.

</consequence>

<consequence kind="bad">

The two Obsidian lines show the grouping rules differently (drag handle against buttons), and the compatibility renderer only covers what Quiet Tasks uses well: a page's `status` and `page` factory, group search, `cls` and `extraButtons` are ignored, and an opened page is forgotten when the tab is left.

</consequence>

- motivated_by:: [[constraints#Settings tab rendering by Obsidian version]] {weight: primary}

## One page per settings area

The settings tab keeps the general settings and links to a page for each other area under "More settings", because one tab with every setting took many screens to scroll through.

[[packages/plugin/src/settings/view.ts#QxSettingTab]] builds the links in `pageLinks`; after "Accessibility" come the pages on where and how data is kept, then those on working with tasks, then those on other programs, an order asked for by the user. "General" and "Quirks & workarounds" stay on the tab; the link "Folders & files" shows the folders, so they can still be read there. Each page has a fixed `id`, so it stays open when a list on it changes and the definitions are read again. Rows of an open page are looked up through the window's document or kept when they are drawn, never through the tab's `containerEl`.

<option outcome="rejected">

Several settings tabs of the plugin: Obsidian lists each plugin once in its settings, and the names would crowd its sidebar.

</option>

<consequence kind="bad">

A setting on a page takes one more click. Obsidian's settings search, from 1.13, leads straight to it.

</consequence>

- motivated_by:: [[decisions#Settings tab from setting definitions]] {weight: primary}

## Accessibility settings are shown twice

The page "Accessibility" comes first under "More settings" and repeats settings of other pages that can disturb screen readers or keyboard use; each also stays on the page of its area. Asked for by the user.

Someone who relies on a screen reader finds all of them in one place, others where they expect them. Both pages are built from the same definition, so name, description and value can't differ. A new setting with such an effect belongs on this page too, with a paragraph on the effect.

- motivated_by:: [[decisions#One page per settings area]] {weight: primary}

## Paths of special files are shown twice

The paths of the focus log, the activity log and the deleted tasks file are under "Special files" on "Folders & files" and also with the settings of their area. Asked for by the user.

"Special files" answers where the plugin writes, "Focus timer" and "History" belong to the feature. Both places build their row from the same definition ([[packages/plugin/src/settings/view.ts#QxSettingTab]]), so they always show and change the same setting.

- motivated_by:: [[decisions#One page per settings area]]

## Shelved tasks stay in Schedule

"Schedule" lists the shelved tasks of the shown day among the others, marked with the shelf icon; the day cards leave them out.

"My day" and "My week" have the "Shelved tasks" card, so nothing is lost when their days leave shelved tasks out. "Schedule" has no such card: a shelved appointment that vanished from its hour would be a gap that looks free. Without a mark it looked like any other task.

<option outcome="rejected">

Leaving shelved tasks out of "Schedule" too: their time would look free.

</option>

- motivated_by:: [[decisions#Shelving keeps the date]]

## Shelving keeps the date

Shelving a task in "My day" or "My week" only sets a `shelved` flag; it does not clear or change the task's date. The "Shelved tasks" card lists every shelved task whatever its date.

Users shelve a task to get it off their days for a while, not to forget when it was planned: taking it off the shelf puts it back on its day with everything it had. Moving a shelved task to a day (menu, batch bar, quick date buttons, drag and drop) takes it off the shelf, since the user has chosen a day for it; typing a date in the drawer only edits the date and keeps it shelved.

<option outcome="chosen">

A flag of its own (`[shelved::yes]` / `📑`), written like important and urgent and renamable like the other field names.

</option>

<option outcome="rejected">

Removing the date (making the task unscheduled): shelving could not be undone without losing the date, and the "Unscheduled" board already covers undated tasks.

</option>

<option outcome="rejected">

A special list or tag for shelved tasks: moving between lists changes the file the task lives in, and a tag would show up in the title and the tag tree.

</option>

<consequence kind="good">

Auto-postpone skips shelved tasks, so their dates and postponed counters stay as they were while they wait on the shelf.

</consequence>

- motivated_by:: [[data-model#Shelf]] {weight: primary}
- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: secondary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: secondary, note: "shelved tasks are excluded"}

## Pointer-driven subtask sorting

Subtasks in the detail drawer and the "New task" dialog are reordered by dragging a grip with pointer events, not with HTML drag and drop, and with Alt+↑/↓ from the keyboard.

Both views use the `sortable()` attachment in `packages/shared/ui-controls/src/sortable.ts`. A press on the grip captures the pointer; after a few pixels the row lifts and follows it. The rows it passes slide aside by one row ([[packages/shared/ui-controls/src/sortable.ts#slideOffsets]], animated in CSS), so the gap they open shows the slot computed by [[packages/shared/ui-controls/src/sortable.ts#dropSlot]]. Positions are measured once when the drag starts, because the sliding rows' boxes move with their transforms. Releasing calls the view's move function: the drawer calls [[packages/shared/task-store/src/store.ts#TaskStore#reorderSibling]], which writes the file as one undo step; the dialog moves its in-memory rows with [[packages/shared/ui-controls/src/sortable.ts#moveInArray]]. The rows keep their slid positions until the list has re-rendered in the new order, then lose them without animating, so nothing jumps back for a frame. Focus goes back to the control that had it, because moving a keyed row in the DOM blurs it.

<option outcome="rejected">

A drop line between the rows, as for task rows: it was hidden behind the lifted row, and showed less clearly than a gap where the row will land.

</option>

<option outcome="chosen">

Pointer events on a grip: they work with mouse, pen and touch alike, and the title input keeps text selection because only the grip starts a drag.

</option>

<option outcome="rejected">

HTML drag and drop, like task rows: it does not work with touch, so phones could not reorder subtasks, and a draggable row interferes with selecting text in its title input.

</option>

<option outcome="rejected">

"Move up" and "Move down" buttons per row: they work everywhere but take width in narrow rows and need one click per place.

</option>

<consequence kind="good">

Reordering works the same on desktop and phones, and from the keyboard.

</consequence>

- motivated_by:: [[constraints#Constraints#Touch devices and small screens]] {weight: primary}

## Inline add row after the open tasks

The "Add task" line sits after the open tasks and above the completed ones; in kanban list columns it is pinned below the scrolling tasks.

A new task is appended to the end of its list ([[openspec:task-operations#Adding a task]]), so with the sort mode "Manual" it appears directly above the field and the field does not have to move. Kanban columns scroll on their own, so a line at the end of the tasks could be far out of view; the pinned footer (`.qx-col-foot`) is also where the upstream quick-add sat. `TaskGroup.svelte` and `DayRows.svelte` render the line between the blocks of the open and the completed rows, so adding a task, even the first one of an empty card, does not remount the field and it keeps the focus.

<option outcome="rejected">

At the top of each card: always in view, but the new task appears at the other end of a long list, and the first thing under every header would be an input.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}
- motivated_by:: [[decisions#Group headers follow the row order]] {weight: secondary, note: "the line sits after the last row, whatever group that row is in"}

## Add task line always shown, muted

At rest the line is muted text with a plus icon in every expanded card, on the desktop and on phones. It becomes a field only when used, and only one field is open at a time.

A line that is always there can be found without knowing about it, and behaves the same with a mouse, a keyboard and a finger. At rest it is one button per card whose click Svelte delegates to the view's root, in line with [[decisions#Cheap setup per task row]] and [[decisions#First paint before all rows]].

<option id="add-line-on-hover" outcome="deferred">

Show the line only while the card is hovered or has the focus: calmer boards, but the line cannot be found without moving the pointer over a card, and phones would need a different rule. Left to a later decision.

</option>

<option id="add-line-in-focused-card" outcome="deferred">

Show the line only in the card of the selected task and in empty cards: the fewest lines, but which card has it changes as the selection moves, and the other cards fall back to `+`. Left to a later decision.

</option>

<option outcome="rejected">

A text field in every card: ten cards show ten inputs.

</option>

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: secondary}
- motivated_by:: [[constraints#Touch devices and small screens]] {weight: secondary}

## Add task line instead of No tasks

A card without tasks shows only its "Add task" line, without "No tasks" above it. Where the card has no line (batch mode, the other boards), "No tasks" is still shown.

A card that holds nothing but the line already tells that it has no tasks; two muted lines saying the same thing made empty cards look busier than full ones.

<option outcome="rejected">

Keep both: "No tasks" and the line in every empty card, as first shipped.

</option>

It narrows [[decisions#Add task line always shown, muted]] for empty cards; the line itself stays as decided there.

## Add subtask line works like the drawer's input

The "Add subtask" line of an expanded task looks and opens like "Add task", but adds what the subtask input of the detail drawer adds: no day, active tag or list defaults, no templates, no hand-over to the dialog and no notice.

Both places then give the same subtask for the same text. The dialog cannot create a subtask of an existing task, so there is nothing to hand over to. The new row appears directly above the field, and one added as done raises the count below it, so a notice per subtask would only repeat what is seen.

<option outcome="rejected">

Show the line under tasks without subtasks too: they have no chevron and cannot be expanded, and a chevron on every row would make the boards busier. Their first subtask is added in the detail drawer.

</option>

- motivated_by:: [[decisions#Add task line always shown, muted]] {weight: primary}
- motivated_by:: [[decisions#Inline add row after the open tasks]] {weight: secondary, note: "the same place: after the open rows, above the completed ones"}

## Plus buttons and N keep opening the dialog

The `+` buttons of cards, columns, the header and the sidebar and the key `N` open the "New task" dialog as before. The field is opened by clicking the line or with Shift+`N`.

The dialog stays one key away for tasks that need its other fields, existing habits and scenarios keep working, and collapsed cards and the boards without a line still have a way to add. Day cards keep relying on `+` as the visible "New task" of their menu. Shift+`N` opens the field of the selected task's card, otherwise of the first card with a line ([[packages/plugin/src/view/keyboard.ts#openAddRowForSelection]]).

<option outcome="rejected">

`+` opens the field and the dialog is reached from the field's expand button: one way to add per card, but collapsed cards would have to expand first and about ten scenarios change.

</option>

<option outcome="rejected">

`N` opens the field and Shift+`N` the dialog: gives the faster way the known key, but changes what a learned key does. A separate letter (`A`) was also considered; Shift+`N` keeps both ways on one key.

</option>

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: secondary}
- motivated_by:: [[decisions#Shortcuts named in tooltips]] {weight: secondary, note: "the line's tooltip names Shift+N"}

## Keys of the add field

Enter adds the task, Shift+Enter and Ctrl/Cmd+Enter add it and go on to its subtasks; Ctrl/Cmd+Shift+Enter adds it as done; Alt+Enter opens the dialog with the text; Escape discards the text and closes the field.

Ctrl/Cmd+Enter and Ctrl/Cmd+Shift+Enter submit as in the dialog and the detail drawer, so a user who learned them there is not surprised; the first also switches the level ([[decisions#Ctrl+Enter switches between tasks and subtasks]]). The view's Scope claims them while an "Add task" field has the focus and calls `ctx.addRowSubmit`, as it does for the drawer. It claims Alt+Enter too, which Obsidian binds to "Follow link" and would otherwise take before the field sees it. Shift+Enter does the same as Ctrl/Cmd+Enter, asked for by the user: it needs no claim from Obsidian's keymap and works when the claim fails. It added as done before.

<consequence kind="bad">

Shift+Enter differs from the dialog's title input, where it does nothing. The dialog can be aligned in a later change.

</consequence>

<option outcome="rejected">

No "add as done" in the field, dialog only: simpler, but logging finished work is a typical use of a quick line.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}
- motivated_by:: [[constraints#Input method editors]] {weight: primary}

## Ctrl+Enter switches between tasks and subtasks

In an "Add task" field, Ctrl/Cmd+Enter (or Shift+Enter) adds the task and opens its "Add subtask" field; there it adds the subtask, if one is typed, and goes back to adding top-level tasks. Asked for by the user.

A task with its subtasks can then be typed without the mouse. Before, the key did the same as Enter, so nothing is lost. It goes back to the field the task was added from, also when the task landed in another day's card, so the next task gets the same defaults. The empty subtask field switches too, for a user who added the last subtask with Enter. As done (Ctrl/Cmd+Shift+Enter) doesn't switch: a finished task rarely gets new subtasks.

- motivated_by:: [[decisions#Keys of the add field]] {weight: primary}

## Keys named in the add field

The empty "Add task" and "Add subtask" fields name their keys after the placeholder while they have the focus, the keys in bold. Asked for by the user.

A native placeholder has one style, so a layer above the field shows the text and the native one is transparent. Only the focused field names keys, since they work only there: the lines at rest stand in every card and below every expanded task, and would be noise. Touch devices get the plain placeholder, as they have the send button and no modifier keys. A narrow card cuts the text off, so the tooltip repeats it.

- motivated_by:: [[decisions#Keys of the add field]] {weight: primary}
- motivated_by:: [[decisions#Ctrl+Enter switches between tasks and subtasks]]

## A new task stays until its subtasks are entered

A task added with Ctrl/Cmd+Enter that the board doesn't show stays in its card until its subtasks are entered. Then it goes, and a notice that can be clicked leads to its row in its list. Asked for by the user.

It stays above the "Add task" line and not at its place in the order, because it has none on this board. "Entered" means that no subtask field is open or holds a draft, so typed text never disappears. A press inside the row keeps it, or its menu and title could not be used.

The notice leads to the row and not to the details: the drawer would cover the list, on phones all of it. The highlight fades by itself, since a selected row stands for an open drawer. The whole notice can be clicked because Obsidian closes it on any click, so a click beside a link would lose the way to the task. Filters go only if they hide the task.

- motivated_by:: [[decisions#Ctrl+Enter switches between tasks and subtasks]] {weight: primary}
- motivated_by:: [[constraints#Obsidian notices are short-lived]]

<option outcome="rejected">

Staying in the "Add task" field when the board doesn't show the task: its subtasks could only be added after looking for it.

</option>

## Text is never added without a key

When the focus leaves a field with text, the text stays in the field as a draft; it is dropped when the board is left.

A click elsewhere is often a slip or a look at another task. Adding on blur would create tasks the user did not confirm, each a file change and an undo step; discarding on blur would lose typed text. Drafts are kept per card in `ctx.addRowDrafts`, so a field closed by opening another one shows its text again when reopened; switching boards clears them.

<option outcome="rejected">

Add the task when the focus leaves the field.

</option>

## Changeable list chip on day cards

On day cards the field shows the target list as a chip that opens the list suggestions.

A day card gives a date but no list, and the task must go to one. Showing the list before Enter avoids tasks in the wrong file; changing it in place avoids a trip to the dialog. The chip is a list input with the suggestions of the dialog's list input, including "New list"; the picked list becomes the remembered list for the next new task.

<option outcome="rejected">

A read-only chip, or no chip with the last used list taken silently: the user learns the list only from the notice, after the file was changed.

</option>

<option outcome="rejected">

The upstream `List: text` prefix: not part of quick-add parsing, invisible, and a title with a colon could be taken for a list.

</option>

- motivated_by:: [[decisions#New lists from the list input right away]] {weight: secondary}

## Header and sidebar switch separately

The header switches to the phone header when it doesn't fit; the sidebar becomes a drawer only when, in addition, the view is at most 760 pixels wide. In such a view both also switch when the board would get less than 360 pixels.

A single window-width breakpoint ignored the pane: a narrow Quiet Tasks pane beside other panes in a wide window kept a wrapping desktop header, and a wide pane got no help from a fitting header. The header's own breakpoints decide its layout, so it changes exactly when needed, per section.

The sidebar follows the header so the menu button that opens the drawer always exists. The header's breakpoints are compared with the width it has beside the sidebar, the view's width less its padding and the sidebar, also while the sidebar is a drawer; otherwise hiding the sidebar would make the header fit, show the sidebar again and switch back and forth. The header alone was not enough: the short header of "Statistics" fits beside the sidebar in panes where the board does not, and its cards were squeezed into a strip. The 360 pixels are the width of a small phone, for which every board has a layout. The rule asks for the width, not for the section, since "Memos" and "Goals" have short headers too.

Windows up to 760 pixels keep both switched by width, as before, because sections with short headers ("Statistics", "Memos") would otherwise show the full sidebar on phones.

<option outcome="rejected">

A drawer whenever the view is narrow, with a menu button added to the desktop header: the sidebar would hide in narrow panes even when the header fits beside it.

</option>

<option outcome="rejected">

Deciding by the widest task board's header in every section: all sections would switch together, but it means measuring a header that isn't shown.

</option>

The boards, task groups and the detail drawer follow the view's width as well, through a class of their own (see [[decisions#Phone rules follow a class on the view]]).

- motivated_by:: [[view#Phone layout]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

## Header steps at measured breakpoints

The header's collapse step is chosen by comparing the width it has with breakpoints: the width it needs on one line with each step, measured with wrapping turned off whenever its content changes.

Resizing only compares numbers, so the result depends on the widths alone: refitting after a refit, or after the sidebar has become a drawer, can't give a different answer. The breakpoints are measured again when the header's content changes (section, title, buttons shown, language) and when web fonts have loaded, since labels change width then.

The sidebar's width in that comparison is the one it has now, read from the `--qx-rail-width` variable on the sidebar, not the saved setting: while the border is dragged only the variable follows the pointer, and the setting is saved on release, so the saved width would lag one drag behind.

<option outcome="rejected">

Detecting the wrap after each step (collapse while the header's children sit on more than one line): the answer depended on the layout of the moment, so the drawer had to measure the header at a width estimated from the view, which switched back and forth whenever the estimate was off (the view's padding in Obsidian). It also missed some two-line headers.

</option>

<option outcome="rejected">

Fixed breakpoints in CSS: the header's width depends on the section, the list's name, the language and the buttons shown.

</option>

- motivated_by:: [[decisions#Header and sidebar switch separately]] {weight: primary}
- motivated_by:: [[view#Phone layout]]

## Exit batch keeps its label longest

In batch mode the "Exit batch" button keeps its label while the header's other buttons collapse, and shows only its icon in a step of its own: after the day spans are shortened, before the `⋯` menu takes the button over.

The user asked for it on 2026-12-30. The step is the class `qx-cmp-exit` in [[packages/plugin/src/view/header/fit.ts#HEADER_COMPACT_CLASSES]]. Outside batch mode it saves no width, so its breakpoint equals the one before and it is never the step chosen; "Batch" itself collapses with the other buttons.

<option outcome="rejected">

Collapsing "Exit batch" before the day spans: the label would go while another button group still shows its full text.

</option>

- motivated_by:: [[decisions#Header steps at measured breakpoints]]
- motivated_by:: [[decisions#Only the user ends batch mode]]

## Focused search box replaces the row toggles

Where the header has no room for the wider focused search box, the row toggles next to it are hidden while it is focused, and the box fills their place. With enough room it just gets wider.

[[packages/plugin/src/view/header/fit.ts#fitLayout]] only marks the header as tight, from the same widths as the collapse steps; the focus itself is handled in CSS. The controls left and right of the box and the toggles stay where they are, so a click on them while the box is focused still hits them. The breakpoints are always measured with the narrow box, so the focus never changes the collapse step.

<option outcome="rejected">

Counting the wider box in the breakpoints: the header would collapse its labels in panes where it fits, for the few moments the box is focused.

</option>

<option outcome="rejected">

Taking the next collapse step while the box is focused: buttons on the left would change and move with every focus.

</option>

- motivated_by:: [[decisions#Header steps at measured breakpoints]]

## Row visibility toggles as icon buttons

"Hide completed" is an icon button next to three more, for tags, lists and dates, instead of a labelled switch; these three are one setting each for all boards, not remembered per section group like "Hide completed".

Four labelled switches would take more of the header than all its other controls, so the compact icon form that used to be a collapse step is now the only form, and that step is gone. Tags, lists and dates are about how dense rows look, not which tasks a board shows, so a single choice fits every board.

<option outcome="rejected">

Switches with labels that collapse to icons: one more collapse step, and the header would collapse in panes where it fits today.

</option>

<option outcome="rejected">

Remembering tags, lists and dates per section group, as "Hide completed" is: the user would have to hide them again on each kind of board.

</option>

- motivated_by:: [[view#Header#Collapsing to one line]]

## Move to new task writes at once

"Move to new task" writes the new task and the moved subtask to the file right away, before the title is typed; Escape undoes that write instead of discarding an unsaved draft.

The new task is then an ordinary task on every board: it is sorted, filtered and expanded like any other row, and only its title is shown as a field. Cancelling restores the file through the move's own undo step, so it reads exactly as before when nothing else wrote to it in between ([[packages/shared/task-store/src/store.ts#TaskStore#cancelMoveToNewTask]]); otherwise the subtask is put back by hand. A typed title is a second undo step.

<option outcome="rejected">

Keep the move in the view until it is confirmed, with a placeholder row and the subtask hidden from its parent: every board would need to draw the virtual row and hide the subtask, and the file and the view would disagree until then.

</option>

The new task copies the subtask's direct parent but is inserted after the top-level task, because a top-level task cannot sit below a nested one. Its created date is the day of the move, as for any new task.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}

## Day rollover in the plugin

The plugin class, not the view, loads the lists at startup, checks for a new day every minute and runs auto-postpone, then shows a notice with the number of tasks moved.

Overdue tasks are then moved even when the view was never opened or is closed overnight, so lists read in notes, the quick-add dialog and the daily report see today's dates. The view only listens for the store's `day-change` event to redraw and move "My month"'s selection; it still keeps its own minute timer for the schedule's current-time line. Opening the view reloads the lists from disk but does not postpone again.

<option outcome="rejected">

Keeping the timer and auto-postpone in the view: dates stayed overdue until the view was opened, and every open view would have to run it.

</option>

<consequence kind="bad">

The lists are read once when Obsidian starts, even if the view is never opened.

</consequence>

<consequence kind="good">

The notice tells the user that files were changed while they were not looking at the view.

</consequence>

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: primary, note: "overdue tasks should move whether or not the view is open"}
- motivated_by:: [[data-model#Task dates#Overdue task]]

## Staging branch of open pull requests

The `v2-staging` branch is `v2` with every open, non-draft pull request against `v2` merged on top. A GitHub workflow rebuilds it one minute after the last change, so the open work can be tried together.

The branch is rebuilt from scratch every time instead of merging new commits into the old branch, so rebased pull requests and a moved `v2` leave no stale merges behind. Pull requests are merged in ascending number order, which keeps the conflicts the same from one build to the next. Their resolutions are recorded with git rerere and kept on the `v2-staging-rerere` branch, so a conflict is resolved once; new conflicts go to Claude Code when a run allows it, and a pull request whose conflicts stay unresolved is left out and named in the run's summary. Pull requests from forks are left out, because the resolver reads their code with a token that can push. The workflow is `.github/workflows/v2-staging.yml`, the logic `.github/scripts/v2-staging.sh`. A manual run can skip the one-minute wait with its `skip_wait` input, and rebuild an unchanged branch with `force`. Claude Code is used only when a manual run turns it on, because its calls cost money and time that an automatic rebuild after every push should not spend: without `claude_resolve`, a pull request that does not merge automatically (with the recorded resolutions) is left out; without `claude_fix`, so is one whose merge does not build. Turning off `build_conflicts` skips the build of merges whose conflicts were resolved, so `claude_fix` then never applies. With `build_all`, every merge is built, also those without conflicts, and a pull request whose merge breaks the build is left out. The options are part of the manifest, so changing them rebuilds an unchanged branch. The line after each pull request's log group names the turns, tokens, time and cost its Claude Code calls used, and with `agent_transcripts` (on by default, not part of the manifest) each call's transcript is a log group of its own. The run's summary lists the merged pull requests and those left out, with the reason, as `#<number> (<title>)` links to the pull requests on GitHub. The run's log starts with the workflow parameters: the event, the inputs as given and the values the rebuild uses. It then lists every open pull request the API returned with why it was taken or skipped, then the pull requests it will try to merge, in order; each merge's output is a collapsible group, followed by a line saying whether the pull request was merged or left out. The recorded resolutions and per-PR files are pushed to `v2-staging-rerere` after each pull request, so a cancelled or timed-out run keeps the work Claude Code has done; the manifest is updated only when the whole build finishes, so the next run does not mistake a cancelled build for an up-to-date one.

A merge whose conflicts were resolved, by Claude Code or by replaying its recorded resolutions, is built with `pnpm build`, because a resolution without conflict markers can still break the type check. If the build fails although it passed before the merge, Claude Code is asked again, this time with the build output and allowed to run the build and to edit files without conflicts. When that fixes the build, its notes on what the resolution has to take into account are saved as `prs/<number>/instructions.md` on the `v2-staging-rerere` branch and given to the first resolver the next time that pull request conflicts; when it does not, the pull request is left out. Replayed resolutions are built too.

Git can only replay a fix for lines that actually conflicted. When a key lands in the wrong place without a conflict, or a test needs updating because of another pull request, the repair is saved as `prs/<number>/additional-fixups.patch`. The rebuild applies it on top of that pull request's merge by amending the merge commit, whose message says so, and drops it once it no longer applies; the merge is then built again, so a dropped patch leads to a new fix. The merge is committed before the fix-ups are amended in, so rerere records only the conflict resolution and the patch holds everything after it. A build that already failed before the merge keeps the pull request in. The builds run the pull requests' code, so they and the commands Claude Code runs get no credentials in their environment. Each Claude Code call is limited in time, turns and cost (by default 1 minute, 30 turns and 1 USD to resolve conflicts; 2 minutes, 60 turns and 3 USD to fix a build); a manual run can set all six limits with its inputs, which the script checks before it starts, and the limits are part of the manifest. A call that hits a limit has not finished, so the pull request is left out, with the limit named in the summary, instead of spending more on it. Claude Code runs its commands in its sandbox, which the workflow sets up with bubblewrap and socat; without the sandbox its Bash tool does not start, and it could not even stage a resolved file.

<option id="build-resolved-merges" outcome="chosen">

Build each merge whose conflicts were resolved and let Claude Code fix a failing build once, leaving the pull request out if that fails.

</option>

<option id="fixups-patch" outcome="chosen">

Keep the repairs beyond the conflicted lines as a per-PR patch, amended into the merge commit until it stops applying.

</option>

<option id="keep-failing-builds" outcome="rejected">

Keep a merge whose build still fails and only flag it: `v2-staging` would stop building, which makes it useless for trying the open work together.

</option>

<option id="rebuild-from-scratch" outcome="chosen">

Reset `v2-staging` to `v2` and merge every pull request again, replaying recorded resolutions.

</option>

<option id="incremental-merges" outcome="rejected">

Merge only new commits into the existing branch: a rebased pull request would be merged twice, and a closed one could not be taken out.

</option>

## One pnpm workspace for all packages

The plugin is the package `packages/plugin/` of a pnpm workspace, so further packages can be added next to it. Both were asked for by the user.

- motivated_by:: [[constraints#Manifest at the repository root]] {weight: secondary, note: "why the manifest is not in the package"}

`manifest.json` and `versions.json` stay at the root. The build copies the manifest next to `main.js` and `styles.css`, so `packages/plugin/` is a complete plugin folder that can be linked into a vault, and the release and build artifacts are taken from there. The import tool in `tools/` is not part of the plugin and stays where its spec says it is run.

pnpm replaced npm: it installs in under a second instead of about five, and a package only finds the packages its own `package.json` lists. `packageManager` in the root `package.json` sets the version. No dependency may run an install script; `allowBuilds` in `pnpm-workspace.yaml` lists those that have one.

Every package is a composite TypeScript project, which the root project's references require. Exported values must therefore have types that can be named, see `i18n` in `packages/shared/i18n/src/index.ts`.

<option outcome="rejected">

A committed manifest in the package and a second one at the root: two copies to keep the same at every version change.

</option>

## Build steps at the same time, with TypeScript 7

`pnpm build` runs one `tsc -b` for the plain packages, `svelte-check` for those with Svelte components and the bundlers at the same time, with the native compiler of TypeScript 7. A faster build was asked for by the user.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: primary, note: "every package was checked on its own, one after the other"}

`pnpm build` is the pipeline `build` in `pnpm-workspace.yaml`: the scripts `check:types`, `check:svelte` and `bundle` of every package that has them, so a new package needs no entry of its own. `check:types` is `tsc -b` and runs after that of the packages it uses, because two at once would write the same declarations. The other two wait for nothing, and start first because the plugin's take longest. A failed check does not stop the bundlers, but the build still fails.

With project references, `tsc -b` reads each package once and passes its declarations on to the packages that use it; it skips a package that has not changed. The packages still export their TypeScript source, so nothing has to be built before the editor, the tests or a bundler can use them. No package is published to npm.

`svelte-check` reads Svelte files in TypeScript 7 through `@sveltejs/ts-content-mapper`, listed under `contentMappers` in the `tsconfig.json`. A package with it, or one whose tests import a component, has no `references`, so its check does not wait for `tsc -b`. The plugin has `"type": "module"` like the packages, because the mapper refuses components of a package with another module format.

<option outcome="rejected">

TypeScript 5 with project references and `svelte-check --incremental`: checking the plugin alone still takes over ten seconds without a cache, as in every CI run.

</option>

<consequence kind="risk">

`svelte-check` calls its support for TypeScript 7 experimental.

</consequence>

<consequence kind="bad">

TypeScript 7 no longer includes every `@types` package by itself, so each `tsconfig.json` names those it needs under `types`.

</consequence>

<option outcome="rejected">

A script of our own, `tools/build.mjs`, that started all steps and one `tsc -b` for all packages: about a second faster when everything has to run, but without a cache, and more code to look after.

</option>

## Unchanged build steps from a cache

`pnpm build` and `pnpm check` restore a step whose files have not changed from a cache, with `pnpm pipeline`. Without changes, a build takes under a second instead of about four.

- motivated_by:: [[decisions#Build steps at the same time, with TypeScript 7]] {weight: primary, note: "a repeated build still ran every check and bundler"}

A step is restored when its `inputs` in `pnpm-workspace.yaml`, the lockfile and its script are the same as in an earlier run. The packages import each other's TypeScript source, so `check:svelte` and `bundle` count the source of all packages as input, even of those a package does not use: a step that runs too often is slow, one that runs too rarely gives a wrong build. A step that reads a new file outside its package needs it in `inputs`.

`inputs` cannot name a path outside the repository. The packages in `packages/`, `packages/shared/` and `packages/integrations/` share one list, so a file for all may be at most two folders up, which is why `tsconfig.base.json` is in `packages/`.

The release is built with `--no-cache`. `pnpm build:offline` runs the same steps without installing and without the cache; the `v2-staging` workflow uses it where Claude Code repairs a build, because its sandbox can write neither to pnpm's store nor to the cache.

<consequence kind="risk">

pnpm calls `pnpm pipeline` experimental. The version of pnpm is fixed in `package.json`, so a change to it only arrives with an update.

</consequence>

## Packages of the plugin in packages/shared

The packages that the plugin is built from, such as the task store, the parsers and the controls, are in `packages/shared/`. Asked for by the user.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: primary, note: "a further folder of the workspace"}

Their layers stay as in [[decisions#Packages without Obsidian below the plugin]]. Only the plugin and `packages/obsidian-browser/`, which takes the place of Obsidian, stay directly in `packages/`. The folder is not part of a package's name, so moving a package changes no import. What belongs to the connection with other programs is in [[decisions#Apps outside Obsidian in packages/integrations]].

## Apps outside Obsidian in packages/integrations

The apps for programs outside Obsidian, such as Chrome, Thunderbird and GNOME, are in `packages/integrations/`, together with the packages that connect them to the plugin. Asked for by the user.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: primary, note: "every app is a package of the workspace"}

A new app gets a folder there, which the workspace `packages/integrations/*` includes. The folder is not part of the package's name: `@quiet-tasks/chrome-extension` is in `packages/integrations/chrome-extension/`. `packages/integrations/README.md` lists them all.

The packages for the connection are there as well: `packages/integrations/app-server/`, `packages/integrations/app-client/` and `packages/integrations/webextension-client/`. The plugin imports the first two, so they are also part of the demo and the web app: the website's workflow runs when they change, but not for the rest of the folder, and the build cache of the plugin covers the folder.

## Website as a package of the workspace

The website for `quiet-tasks.md` is an Astro project in `docs/website/`, a package of the workspace, and GitHub Pages serves it. Asked for by the user.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: primary, note: "the site imports the plugin's parser"}

As a package it runs the parser of the plugin in the page, from the same source and lockfile. A workflow of its own publishes it, also after a change to the plugin, which is part of the demo ([[decisions#Demo of the plugin on the website]]). A site that doesn't build doesn't fail the plugin's build.

<option outcome="rejected">

A project outside the workspace, with its own lockfile: the box that shows quick add would need a copy of the parser, which would fall behind.

</option>

<option outcome="rejected">

Building the site in the Build workflow: every push would wait for it, though few touch it.

</option>

<consequence kind="bad">

The packages of the site are in the shared lockfile, so updating one makes `pnpm test:affected` run every test.

</consequence>

## One module in place of Obsidian for tests and web pages

The package `packages/obsidian-browser/` replaces the `obsidian` module in a browser. The UI tests and the development page both run the unchanged plugin on it. Asked for by the user.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: secondary, note: "the tests of four packages each had their own stub"}

A test then exercises the menus, dialogs and vault that a web page shows. The package holds only real behavior: what tests record, such as the last menu or the list of notices, is built on top of it in `packages/plugin/test/obsidian-stub.ts`.

The bundler proves that nothing is missing: `packages/plugin/test/bundle.test.ts` builds the plugin with the package in place of Obsidian and fails for every name it doesn't export, and that `main.js` holds nothing of it. `packages/plugin/test/dev-page.test.ts` opens the page in Chromium for what jsdom can't show: positions, layers and the focus with Tab.

<option outcome="chosen">

Behavior written for this package after Obsidian's documented API, with only what the plugin uses.

</option>

<option outcome="rejected">

A stub for the tests and another module for the page: a test could pass on behavior that the page doesn't have.

</option>

<option outcome="rejected">

Playwright's own test runner for the page: a second runner with its own configuration for a handful of tests. `playwright-core` only drives the browser from Vitest, and downloads none.

</option>

<consequence kind="bad">

`pnpm test` needs Google Chrome or Chromium on the computer.

</consequence>

<consequence kind="risk">

Where the package differs from Obsidian, a test can pass although the plugin fails there.

</consequence>

## Website screens rendered by the plugin

The views on the website are static HTML and CSS that the plugin's own components render from the example vault, instead of screenshots. Asked for by the user.

- motivated_by:: [[decisions#Website as a package of the workspace]] {note: "the site and the plugin share one workspace"}

They stay sharp at every size, react to the pointer with the plugin's own hover styles, and follow the plugin's look by running one command again. The result is committed, so building the site needs no plugin.

<option outcome="rejected">

The Svelte components in the Astro page: they need the store, the settings and Obsidian's API, and would ship all of that to show a view nobody operates.

</option>

<option outcome="rejected">

SVG: its text can't wrap or use the plugin's stylesheet, and HTML inside of it is drawn wrongly by Safari.

</option>

<consequence kind="bad">

A change to the plugin's look reaches the website only when someone runs `pnpm website:screens`.

</consequence>

## Website docs from the Markdown files

The docs on the website are built from the Markdown files in `docs/`, which stay readable on GitHub. Asked for by the user.

- motivated_by:: [[decisions#Website as a package of the workspace]] {weight: primary, note: "the site can read the files of the repository"}

Each text exists once, and a pull request that changes the plugin can change its docs. What Markdown has no syntax for, such as a box or a button, is written as ordinary Markdown that GitHub shows sensibly too. The titles, descriptions and order of the pages are in one list on the side of the site, so the files need no frontmatter. A listed page without a file is left out, so pages can be written one by one.

<option outcome="rejected">

Astro's Starlight theme: it brings its own look, menu and search, and most of them would have to be replaced to fit the landing page.

</option>

<option outcome="rejected">

MDX or files inside `docs/website/`: the components in them would show up as code on GitHub, and links to the current addresses would break.

</option>

<consequence kind="bad">

Renaming a heading that another file in `docs/` links to fails the build of the site until the link is changed too.

</consequence>

## Parts of the app in the docs

A code block with the language `app` puts a working part of the app into a docs page, described in YAML. The first part is a box to try quick add in. Asked for by the user.

- motivated_by:: [[decisions#Website docs from the Markdown files]]

The block names the part and what it starts with, so the Markdown files stay free of HTML and scripts, and GitHub shows the block as readable text with the same examples. The build draws the box with the plugin's parser, so the page is complete without scripts, and a script makes it work. An unknown part, key or switched-off word fails the build, because it would have no effect that anybody notices.

Tabs are written in the same spirit: two HTML comments around ordinary headings, which GitHub shows one below the other.

<option outcome="rejected">

MDX for the pages with a box, which the user asked to evaluate: GitHub would show its imports and components as text, the page would need another file extension than its neighbors, and only one component would use it.

</option>

<option outcome="rejected">

A picture of the input: it can't be tried out, and shows a fixed date.

</option>

## Tooltips from aria-label

Controls in the view get their tooltip text as an `aria-label` attribute instead of a `title` attribute.

Obsidian draws a tooltip for every element with an `aria-label`, in its own style and with its delay, as its core views and `setTooltip()` do; a `title` shows the browser's plain tooltip instead, which looks foreign in the app and can appear next to Obsidian's when an element has both. One attribute also keeps the accessible name and the tooltip the same text.

Where a button has visible text, such as "Cancel", its `aria-label` ("Cancel (Esc)") becomes its accessible name, which adds the shortcut to what screen readers say.

<option outcome="rejected">

Keeping `title` beside `aria-label` on icon buttons: two tooltips can show at once, and the two texts drift apart.

</option>

- motivated_by:: [[view#Tooltips]] {weight: primary}

## Tooltip placement by position

Each tooltip in the view gets a placement chosen from where its control sits, instead of Obsidian's default below the element.

A tooltip covers what lies on its side of the control. In a row of controls (a toolbar, the header, a filter bar, a task row) the neighbours sit left and right, so the tooltip goes above or below; in a column (the sidebar's items, a menu) they sit above and below, so it goes to the right. Inside that rule, the top is chosen where something opens below the control (suggestions, date pickers) or where the control sits at the bottom of a dialog, the drawer or the sidebar's foot. The list is in [[view#Tooltips]].

The options go through the `tooltip()` attachment, which writes the same `aria-label` and `data-tooltip-*` attributes as Obsidian's `setTooltip()`, and removes them again when its text or options change, which `setTooltip()` does not.

<option outcome="rejected">

Calling Obsidian's `setTooltip()` from the attachment: it never removes a `data-tooltip-*` attribute, so a tooltip whose options change keeps stale ones, and the test stub would need it too.

</option>

- motivated_by:: [[view#Tooltips]] {weight: primary}
- motivated_by:: [[decisions#Tooltips from aria-label]]

## Tooltips turned off with --no-tooltip

An element whose `aria-label` only names it for screen readers, such as the "Matches in other views" section, sets the CSS property `--no-tooltip: true`, so Obsidian shows no tooltip for it.

Obsidian looks for tooltips on every `[aria-label]` element, and a region's tooltip would open while the pointer is anywhere in it, repeating its visible header. Before showing one, it reads the computed `--no-tooltip` of the element and stops if it is `true`. The property is not in the public API, but Obsidian's own stylesheet uses it (checked in 1.7.4 and 1.15.1); if it went away, only the tooltip would come back.

Custom properties are inherited, so the element's children set `--no-tooltip: false` to keep the tooltips of controls inside.

<option outcome="rejected">

Dropping the `aria-label`: the section would no longer be a named region for screen readers.

</option>

<option outcome="rejected">

Naming the section with `aria-labelledby` pointing at its header: it avoids the tooltip too, but needs a generated id, and does not work for elements without a visible heading.

</option>

- motivated_by:: [[view#Tooltips]] {weight: primary}
- motivated_by:: [[decisions#Tooltips from aria-label]]

## Explicit-label warning ignored on tooltip buttons

Icon-only buttons whose tooltip comes from `{@attach tooltip(...)}` carry `<!-- svelte-ignore a11y_consider_explicit_label -->`, since the compiler can't see the `aria-label` that the attachment sets at runtime.

`pnpm build` fails on every warning, and the warning would otherwise fire on each icon-only button. The ignore comments are temporary: the deferred change `openspec/changes/explicit-tooltip-attributes` proposes writing `aria-label` and the `data-tooltip-*` attributes out in the markup again, which the compiler can check.

- motivated_by:: [[decisions#Tooltip placement by position]]

## Subtasks collapsed until needed

The "Subtasks" section ("Subtasks & Links" in the detail drawer) collapses from a chevron after its label, and opens collapsed when it has no entries yet.

Most tasks have no subtasks, so an always-open empty section and its add input take room above the dates and priority. The state lives in the component (`packages/shared/ui-controls/src/CollapseToggle.svelte`) and is set anew each time the drawer opens for a task (it is keyed by task id) or the dialog opens; the `done/total` count stays in the heading so a collapsed section still says what it holds. The dialog keeps the subtask input's text in state, so collapsing does not lose it.

<option outcome="chosen">

Collapse on open when empty, expand when the task has subtasks: the section shows what is there and stays out of the way otherwise.

</option>

<option outcome="rejected">

Remember the last state across tasks or in the settings: a task with subtasks could then open with them hidden, and a new setting for this is more than the gain.

</option>

- motivated_by:: [[constraints#Constraints#Touch devices and small screens]]

## A search opens the completed group only without open matches

A search opens a card's "Completed (n)" group when none of its open tasks match. Otherwise the group stays as the user left it. Decided by the maintainer on 2026-12-24.

With an open match, that is most likely the task looked for, and the group's count already says that completed tasks match too. Without one, a collapsed group would hide the only matches. A click on the heading wins until the search changes and does not touch the state without a search ([[packages/plugin/src/view/task/group.ts#toggleDoneGroup]]).

<option outcome="rejected">

Always open during a search, as before: clicks on the heading did nothing visible, and completed matches filled cards that had open ones.

</option>

- motivated_by:: [[view#Section#List boards]] {weight: primary}

## Links among the subtasks

A task's links are listed together with its subtasks, and are written on the task line until one of them stands after a subtask.

A place among the subtasks lets a link sit next to the step it belongs to. The task line can only say "before all subtasks", so any other order needs a line per link; then all of them move there, so a task's links are in one form. In memory `children` holds only tasks, because boards, counts, statistics and moves all work on it; a link instead keeps the subtasks that stood before it and follows the nearest one still there ([[packages/shared/task-parser/src/taskLinks.ts#taskItems]]), so code that changes subtasks need not know about links.

<option id="links-below-note" outcome="rejected">

A list of links of its own right below the note: a second list next to the subtasks, with no way to relate a link to a step.

</option>

<option id="links-as-nodes" outcome="rejected">

Links as entries of `children`: every reader of subtasks would have to skip them.

</option>

<option id="link-index" outcome="rejected">

A position number on each link: wrong after every change of the subtasks that doesn't adjust it.

</option>

Converting a subtask to a link drops its status and attributes, which undo brings back. A subtask with a note, links or subtasks of its own can't be converted, so no text is lost.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## Typing on the subtasks heading

A character typed while the "Subtasks" heading has the focus expands the section and goes to the subtask input, which takes the focus.

A user who tabs to the heading and starts typing wants a subtask. Keys that act on the heading itself keep their meaning: Enter and Space toggle it, Tab and Shift+Tab move on, and Ctrl/Cmd+Enter saves the drawer or creates the task. [[packages/shared/ui-controls/src/keys.ts#typedText]] decides what counts as typing: one printable character without Ctrl/Cmd, or with AltGr for keyboards that type characters with it. The keydown is cancelled and the character inserted by hand at the end of the input's text, because the input does not exist yet while the section is collapsed.

<option outcome="rejected">

Moving the focus during keydown and letting the browser deliver the character to the new input: it avoids inserting by hand, but whether the character follows the focus is up to the browser.

</option>

- motivated_by:: [[decisions#Subtasks collapsed until needed]] {weight: primary, note: "a collapsed section hides the input the text belongs in"}

## Bundled Lucide icons

Every icon the plugin draws is bundled from the `lucide` package; on load, the plugin adds the ones Obsidian doesn't know with `addIcon()` and removes exactly those again on unload.

Icons are looked up by the name the code uses (`check-circle-2`, `edit-3`, ...) with `getIcon()`; only a name that returns nothing is added, so Obsidian's own icon wins wherever it has one and the plugin's icons match the rest of the app. Only the icons in `packages/plugin/src/icons.ts` are imported, so the bundle grows by about 17 KB instead of the whole Lucide set. An added icon nests Lucide's 24×24 drawing in an `<svg>` that fills Obsidian's 100×100 box and leaves out the stroke width, so it inherits `--icon-stroke` and looks like a built-in icon. One icon Lucide lacks, `arrow-down-m` ("manual order" next to `arrow-down-a-z` and `arrow-down-1-0`), is drawn in `packages/plugin/src/icons.ts` in Lucide's style and always added. `funnel-minus`, the counterpart of `funnel-plus`, is copied into the file from a pull request to Lucide (lucide-icons/lucide, 5537) until a release has it. `calendar-off-alt`, `folder-off-alt`, `folder-open-off-alt` and `tag-off-alt` were supplied by the maintainer, are copied into the same file and always added too. They are crossed out from the top right to the bottom left, unlike Lucide's `-off` icons; the header's toggles use them, except `folder-off-alt`, which no view uses yet: Obsidian draws its own `folder` as an open folder, so the open one matches it. A test scans `packages/plugin/src/` for icon names and fails when one is not bundled, or when a bundled one is no longer used, apart from the alternative drawings it names. List icons from the frontmatter are limited to the curated set, which is bundled too.

<option id="register-missing" outcome="chosen">

Add only the icons `getIcon()` doesn't find, under their plain names, and remove those on unload.

</option>

<option id="register-all-prefixed" outcome="rejected">

Add every bundled icon under a plugin prefix (`qx-check`) and draw only those: the icons would stop following Obsidian's own Lucide version, and every call site would need the prefix.

</option>

<option id="rely-on-obsidian" outcome="rejected">

Use Obsidian's icon set alone: an icon renamed in a newer Lucide (or not yet present in an older Obsidian) leaves an empty button.

</option>

- motivated_by:: [[constraints#Obsidian's icon set varies by version]] {weight: primary}

## No shelve button in the task details

The task details have no button for the shelf, on purpose: the task menu, the batch bar, a drop, a command and the script API shelve a task. The maintainer decided this on 2026-12-23.

Shelving is a temporary state, not really part of the task itself. The details edit what the task is; the shelf only says that it is out of the way in "My day" and "My week" for now, and those boards, where it has an effect, are where it is set.

<option id="shelve-button-in-details" outcome="rejected">

A "Shelve" button in the details, as every other way to change a task has one: it would present a passing state as a property of the task, beside its dates and priority.

</option>

- motivated_by:: [[decisions#Shelving keeps the date]] {weight: primary}
- motivated_by:: [[data-model#Shelf]] {weight: secondary}

## Completion date from the Complete button's menu

A task done on an earlier day is completed with that date from the right-click menu of the drawer's "Complete" button: "Completed yesterday" and "Completed on planned date" at once, "Completed on…" through a date popover.

Completing late is the common case of forgetting to tick a task off, and yesterday the most common date, so it gets an entry of its own; any other date takes one more step. The day the task was planned for has an entry too, since a task done on time but ticked off late is the usual reason to backdate; "Completed on planned date" is left out for a task without a date or with a later one, as no task is completed in the future. Once a task is completed, its menu sets the date to today or yesterday ([[decisions#Date moves of completed tasks change the completion date]]); any other date is entered in the drawer ([[decisions#Completion date input for closed tasks]]). The popover defaults to yesterday and accepts no date after today. Repeating tasks get their next occurrence from their date, as when completed today.

The menu has no `⋯` button, unlike [[decisions#Menu button for every context menu]]: the footer has no room for one on phones, where its four buttons share one row, and a split button would make "Complete" a smaller target.

<option outcome="chosen">

Right-click menu on "Complete", with a popover for any date.

</option>

<option outcome="rejected">

A completion date field in the drawer body: it would take a row from every open task for something rarely needed. Closed tasks have one, see [[decisions#Completion date input for closed tasks]].

</option>

<option outcome="rejected">

A `⋯` or chevron next to "Complete" that opens the same menu: no room in the phone footer, and a smaller primary button.

</option>

<option outcome="rejected">

"Completed on planned date" as the date minus the postponed days, the day the task was first planned for: the entry would name another date than the drawer shows, and the count leaves out days off. So with "Move overdue tasks to today" on, the entry gives the day the task was moved to, usually today.

</option>

- motivated_by:: [[data-model#Task dates]] {weight: primary, note: "the completion date is one of the task's dates"}
- -contradicts:: [[decisions#Menu button for every context menu]] {reason: "the footer has no room for a menu button; the menu only offers shortcuts for what editing the file can do"}

## Date moves of completed tasks change the completion date

"Move to today" and "Move to yesterday" in the menu of a completed or failed task set its completion date, and say so in a notice; "Postpone one week" is disabled there. The maintainer decided this on 2026-12-23.

A completed task has no plan left to move. What can still be wrong is the day it was completed on, which its row shows and "My month", the statistics and the reports count by, and today and yesterday are the common corrections. A task cannot be completed on a later day, so "Move to yesterday" takes the place of "Move to tomorrow". The change is an ordinary edit in the activity log.

The commands, the batch bar and the menu of a selection follow the same rule ([[packages/shared/task-store/src/store.ts#TaskStore#batchPostpone]]): in a mixed selection "Today" sets the date of the open tasks and the completion date of the others, and a later day changes only the open tasks.

<option outcome="rejected">

Leaving "Postpone one week" out of the menu: disabled, it stays where users expect it and shows that it exists for open tasks.

</option>

- motivated_by:: [[data-model#Task dates]] {weight: primary, note: "statistics count a task on its completion date"}
- motivated_by:: [[decisions#Completion date from the Complete button's menu]] {weight: secondary}

## Completion date input for closed tasks

The drawer of a completed or failed task has a date input for its completion date beside "Deadline", labelled "Completed on" or "Failed on". The maintainer asked for this on 2026-12-29.

It stands in a cell that is empty for open tasks, so it takes no row from anyone. A date after today is refused with a notice, as no task is completed in the future. Emptying the input brings the former date back: the figures count a task on its completion date, and an emptied date is more likely a slip than a wish.

<option outcome="rejected">

The date as text only: correcting it to any day but today or yesterday would take the Markdown file.

</option>

- motivated_by:: [[decisions#One completion day for every figure]] {weight: primary}
- motivated_by:: [[decisions#Date moves of completed tasks change the completion date]] {weight: secondary, note: "the menu covers only today and yesterday"}

## Failed has the menu of Complete

Right-clicking "Failed" in the drawer offers the same entries as "Complete": yesterday, on the planned date, on a picked date or with a note. They mark the task as failed instead.

A task is noticed as failed late just as often as it is ticked off late, and why it failed is as worth keeping as what came of it. Both menus share their code and popovers, so they stay alike. A failure note of several lines starts with `❌` instead of `✅`, the emoji of the failure date, so it does not read as a success.

- motivated_by:: [[decisions#Completion date from the Complete button's menu]] {weight: primary, note: "the same shortcuts for a task that failed on an earlier day"}
- motivated_by:: [[decisions#Completion note in the title or the note]] {weight: secondary, note: "the note is kept in the same places"}

## A completed task dropped on a day is completed that day

Dropping a completed task on another day changes its completion date, and outside "My month" the planned dates too, so that it moves to where it was dropped. The maintainer decided the first part on 2026-12-23.

The boards list a completed task on its planned days too: with the completion date alone, the task would stay where it was dragged from and the drop would look broken. [[packages/shared/task-store/src/store.ts#TaskStore#dropOnDay]] therefore moves the planned range along on the day cards, in the timeline and in "Schedule", keeping its length. On a day the task is on already, nothing changes. A later day is refused with a notice, as a task cannot be completed in the future; a mixed selection reschedules its open tasks only.

- motivated_by:: [[decisions#Date moves of completed tasks change the completion date]] {weight: primary}

<option outcome="rejected">

Reopening the task on a later day: a drop would undo a completion, with its next occurrence and statistics, without asking.

</option>

## Completion note in the title or the note

"Complete with note" keeps what came of a task with the task: a single line goes to the end of its title (`Call Anna -> no answer`), several lines go to its note as a paragraph starting with `✅`.

Both are plain Markdown that other editors show as they are, so no new field is needed. A short outcome is visible in every row and report from the title; a longer one would make the title unreadable. The store adds the note after it made a repeating task's next occurrence, so that one starts without it, and its duplicate check ignores a completion note in the title.

<option outcome="chosen">

Title for one line, note for several.

</option>

<option outcome="rejected">

An inline field such as `[outcome::...]`: hidden in the plugin's rows until something shows it, and it cannot hold several lines.

</option>

<consequence kind="bad">

The title changes with a one-line note, so what finds a task by its title (the plugin API, a revert in Activity) no longer finds it by the former one, and reopening the task keeps the note in the title.

</consequence>

- motivated_by:: [[data-model#Task#Note]] {weight: primary, note: "a note is the place for text of several lines"}
- motivated_by:: [[decisions#Next occurrence as a new copy]] {weight: secondary, note: "the completed task stays as history, so its text can record the outcome"}

## Subtask chevron next to the title

A task row's subtask count and chevron are one button right after the title (`0/2 ›`), highlighted as a whole on hover.

At the row's right end, after the meta information, the chevron was far from the title it belongs to and its place moved with the length of the meta information. Next to the title it reads as part of it. The count comes first and the chevron last, so the chevron points away from the title at what it opens; as one button, the count is part of the click target and the hover highlight shows that both do the same. The button is as tall as the row's `⋯` button (22 pixels), with negative vertical margins so rows with subtasks keep the height of rows without. The `⋯` overlay no longer needs to leave room for a chevron at the right end.

<option outcome="rejected">

Chevron between the title and the count, with the count as a separate click target: two targets for one action, highlighted apart.

</option>

<option outcome="rejected">

Chevron at the row's right end, after the meta information: the `⋯` overlay had to be shifted left of it, and in two-row rows it took a grid column of its own.

</option>


## Completing at the start of the checking animation

Clicking the circle of an open task completes and saves it at once, then plays the animation: the circle fills with a ✓ and pops, the row slides out to the right and the rows below move up. Until it has played, the view shows the task as open.

The Tasks and Plan boards hide completed tasks by default, and every board moves a completed task out of the open tasks, so a task shown as completed at once loses its row before any animation on it is seen. The store therefore holds the completion back from the view: [[packages/shared/task-store/src/store.ts#TaskStore#toggle]] with a hold time writes the task completed (see [[decisions#Optimistic saves with rollback]]), then sets its status in memory back to open and remembers the real one. [[packages/shared/task-store/src/store.ts#TaskStore#releaseHold]] shows the completion, at the latest after 2 seconds. Every other store operation shows held completions first, so none reads a held task as open, and saving a list never writes one back as open. Toggling a held task (e.g. "Complete" in its menu, which still offers it) only shows the completion.

[[packages/plugin/src/view/task/checkPop.ts#toggleFromCircle]] keeps the ids of popping tasks in a module-level `SvelteSet`, which task rows and Schedule board events read for the `is-popping` class. For a task row it then animates the row element with the Web Animations API: 70 ms after the click, while the pop is still growing towards its peak, a slide to the right edge of the nearest clipping ancestor (the `.qx-list-section`, column or card, all `overflow: hidden`), then a collapse of its height and of the gap after it, so the rows below move up smoothly. Timeouts, not the animations' `finished` promises, pace the steps, so the UI tests (jsdom has no `animate()`) see the same timing. After the last step it releases the hold; once the view has redrawn, the animations are cancelled, so a row the board still shows comes back. The animation stops early when the hold ends some other way, e.g. a failed save that reopens the task. Reopening, the keyboard, the task menu and batch actions stay instant, and so does checking when the system asks for reduced motion or the "Animate completing a task" setting (`checkingAnimation`, a `PlatformChoice`) is off on this device: some users find any delay before a task is done slower than it is worth, whatever their system's motion setting. The UI test harness emulates reduced motion by default, so tests that click a circle see the result at once; `setup({ motion: true })` turns the animation on.

<option outcome="chosen">

Save at the click and hold the completion back from the view in the store: the write runs during the animation instead of after it, and the boards need no change.

</option>

<option outcome="rejected">

Delay the toggle until the animation has played (about 510 ms), as at first: the write started only after the animation, so a slow vault made the click feel slower still, and closing the view during the animation lost the completion.

</option>

<option outcome="rejected">

Complete at once and let the boards treat a completing task as open: the boards read a task's status in about 90 places (hiding, sorting, sections, counts), and each would need the check.

</option>

<option outcome="rejected">

Start the slide only after the pop has ended (280 ms): the row then stands still for a moment between the two steps, which reads as two separate animations.

</option>

<option outcome="rejected">

Complete at once and animate the circle only where the row stays (Month board, "Show completed"): with the default settings nobody would see it.

</option>

<option outcome="rejected">

Complete at once and keep the hidden row around until the animation ends: the board's rows are derived from the store, so a row that should be gone would need a separate "leaving" list in every board.

</option>

<option outcome="rejected">

Svelte `out:` and `animate:flip` transitions on the rows: they would have to be added to the keyed blocks of every board, and they run when rows leave for any reason, such as a filter or switching boards.

</option>

- motivated_by:: [[constraints#Constraints#Touch devices and small screens]] {weight: secondary, note: "a thumb tap needs visible feedback before the row goes"}

## Sidebar width only on the sidebar

The sidebar's width is the custom property `--qx-rail-width`, set on the sidebar element and registered as not inherited, so dragging its border restyles the sidebar alone.

While the border is dragged the width changes on every pointer move. Set on the view, the inherited property made the browser recalculate the style of every element in it for each move (about 1,400 on "My day" with 3 days shown, 7 ms of the 13 ms a move took in Obsidian). On the sidebar, and not inherited, a move restyles only about 60 elements (0.6 ms), and the whole move takes about 5 ms. [[packages/plugin/src/view/rail/rail.ts#setRailWidth]] sets it; the header reads it there too, see [[decisions#Header steps at measured breakpoints]].

<option outcome="rejected">

Setting `width` and `flex-basis` on the sidebar inline: the drawer's stylesheet width (`!important`) would have to be kept in step with inline styles, while the variable leaves the stylesheet in charge.

</option>

- motivated_by:: [[view#Sidebar]] {weight: primary}

## Suggestion popups keep their place

An open suggestion popup keeps the side of its input and the horizontal position it opened with, and moves only when it no longer fits there.

Obsidian places the popup anew for every change of the suggestions. A long list opened above an input low in the window jumped below it once typing filtered it short enough to fit there, and a popup pushed left by the window edge shifted back as it got narrower. `StableInputSuggest` overrides Obsidian's internal `reposition(rect)`, which `open()` and scrolling call, with the same rule for the first placement and a remembered side and offset afterwards; the remembered placement is cleared when the popup closes. Without the internal members, or for right-to-left text, Obsidian's own placement is used. Because it depends on Obsidian internals, a setting under "Quirks & workarounds" turns it off, on all devices or only on desktop or mobile.

<option outcome="chosen">

Keep the first placement while it fits: the popup's anchored edge (the top below the input, the bottom above it) stays put, so only its far edge moves while typing.

## Chosen context as a saved filter

The chosen context is kept in the settings by name and checked before the tag and list filters; it is not one of the per-session filters in `ctx.filters`.

A context is a mode the user works in for hours or days ("at work"), so it survives restarts and is not dropped by "Remove all filters" or by the next click on a tag in a task row, which replaces the filters. Choosing one is a single click that replaces the choice; combining contexts takes a modifier key ([[decisions#Several contexts in one saved choice]]).

<option outcome="rejected">

Adding the context's tags as tag filters: tag filters need every tag, a context needs one of them, and the first click on a tag in a row would silently drop the context.

</option>

<option outcome="rejected">

Correcting the popup after `open()` returns: scrolling calls `reposition()` directly, so the popup would still jump while the drawer scrolls.

</option>

<option outcome="rejected">

A fixed height for the popup: short lists would leave an empty box, and it would still flip when the list does not fit below.

</option>

- motivated_by:: [[view#Suggestion popups]] {weight: primary}

Keeping the choice for the session only: reopening Obsidian at work should still show work.

</option>

- motivated_by:: [[view#Contexts]] {weight: primary}
- motivated_by:: [[view#Filters]] {note: "the tag filter is per session and replaced by row clicks"}

## Several contexts in one saved choice

Shift+click and Ctrl/Cmd+click make the saved choice a set of shown and hidden contexts, which lasts and applies everywhere just as a single one does. Decided by the user.

The shown contexts are alternatives, since a task is rarely in two of them, while tag filters narrow each other. A single shown context is still saved as `{kind, name}`, so older versions of the plugin read it; several or hidden ones are saved as a list ([[packages/shared/task-views/src/contexts.ts#savedChoice]]). A hidden context looks only at the task's own tags, like a negative tag filter, so one subtask does not hide a project.

<option outcome="rejected">

Making the added contexts filters of the session: the first one would survive a restart and "Remove all filters" while the others would not.

</option>

- motivated_by:: [[decisions#Chosen context as a saved filter]] {weight: primary}
- motivated_by:: [[view#Contexts]]

## Ctrl+click in the sidebar adds

Ctrl/Cmd+click on a list, tag or context in the sidebar adds the negative filter to the active ones, while the same click in a task row replaces them. Decided by the user.

In the sidebar the modifiers mean "also" and "not", so several entries can be hidden one after the other without a third key. Task rows keep their rule, in which Shift alone decides whether a filter is added. Ctrl+Shift+click does the same as Ctrl+click in the sidebar.

- motivated_by:: [[view#Filters]] {weight: primary}

## A list page turns into a list filter

On the page of a list, Shift+click on another list in the sidebar shows "All" filtered to both, and Ctrl/Cmd+click shows "All" without the clicked list. Decided by the user.

A list's page shows one file and cannot hold a second list, so it counts as a filter for its list once another one joins. When a list is hidden the page's list is not kept as a filter, because hiding another list beside it would change nothing. On every other task board the filter applies in place.

- motivated_by:: [[view#Filters]] {weight: primary}

## Counts follow the chosen context

While a context is chosen, the sidebar badges, list and tag counts and the statistics count only its tasks; the context entries always count their own tasks.

A badge that counts tasks the board then hides would send the user looking for them. The context entries stay independent so the user sees where the work is before switching. The memo count stays, since memos have no tags in the plugin. The Markdown reports are not narrowed: they are written to a file for later reading, not shown in the view.

- motivated_by:: [[decisions#Chosen context as a saved filter]]
- motivated_by:: [[view#Contexts]]

## New task in a context gets its first tag

"New task" in a context's menu fills in the context's first tag besides its default list, unless the active tag or the list's default tags already put the task in the context. Decided by the user.

- motivated_by:: [[view#Contexts]] {weight: primary}
- motivated_by:: [[decisions#List defaults act once at creation]] {note: "an ordinary value of the dialog the user can remove"}

A context is a set of tags, not of lists, so a task created only in the default list would not show up in the context it was created from.

<option outcome="rejected">

Choosing only the default list: the task would be missing from the context unless the list's default tags happen to match.

</option>

## A task dropped on a context gets its first tag

Dropping tasks on a context in the sidebar adds the context's first tag to those that have none of its tags themselves and leaves the others alone. Decided by the user.

- motivated_by:: [[view#Contexts]] {weight: primary}
- motivated_by:: [[decisions#A drop does what its card stands for]]
- motivated_by:: [[decisions#New task in a context gets its first tag]] {note: "the same tag puts a new and an existing task in the context"}

Every task the user dragged or selected is judged by its own tags only: picking it says that it is meant. So a subtask gets the tag even if its task has it or is selected too, and a task gets it even if a subtask already puts it in the context. Subtasks that only come along with their task get none. A drop on a tag follows the same rules but compares the exact tag, so a `#work/meetings` task dropped on `work` gets `#work` as well. A context without tags has nothing to add, so it refuses the drag instead of taking it and doing nothing.

<option outcome="rejected">

Leaving out a subtask whose top-level task is in the context, because the context's board shows it already: the user picked that subtask, and nothing would happen to it.

</option>

<option outcome="rejected">

Leaving out a task that is in the context only through a subtask: it would leave the context when that subtask is moved or loses its tag.

</option>

## Contexts stored in the settings

Contexts live in `data.json` next to the grouping rules, not in the vault, and are edited in a dialog opened from the sidebar.

They describe how the user wants to look at tasks, not the tasks, like grouping rules and pins; deleting a context changes no task. Names are unique without case, so a context can be found by name; renaming keeps the chosen context chosen.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {note: "data.json holds view preferences, the vault holds tasks"}
- motivated_by:: [[decisions#Settings never rewrite list files]]
- motivated_by:: [[settings#Settings#Contexts]]

## Context tags as badges

The context dialog shows its tags as badges like "Modify tags" instead of a row per tag, with an "Include sub-tags" toggle inside each badge. Asked for by the user.

`packages/plugin/src/view/modals/ContextTags.svelte` shares the look and the suggestions with `BatchSet.svelte`, not the component: that one collects additions and removals for several tasks, while a context has one plain list. A removed badge therefore disappears at once, without a struck-through state; "Cancel" discards everything.

A badge that includes its sub-tags ends in `/…`, so the difference shows without reading the icon.

- motivated_by:: [[decisions#Contexts stored in the settings]]
- motivated_by:: [[decisions#Tags dialog in the task menu]]

<option id="context-tags-one-switch" outcome="rejected">

One "Include sub-tags" switch for all tags: contexts that mix both could no longer be expressed.

</option>

<option id="context-tags-menu" outcome="rejected">

A menu on the badge: one more click, and harder to discover.

</option>

## One drop mark, on the innermost target

While a task, list or memo is dragged, exactly one place is marked: the innermost drop target under the pointer. Cards and columns show it as an inset outline in the accent color.

Drop targets nest: subtask rows in task rows, rows and end zones in day cards and list sections, which take drops themselves. Each drop attachment (in `packages/plugin/src/view/task/`: `dragDrop.ts` for lists, days and subtasks, `cardDrops.ts` for the other cards, both on `dragBase.ts`) marks its element through [[packages/plugin/src/view/task/dragBase.ts#markDrop]], which first clears every other mark, and unmarks it only when the pointer leaves it for something outside it ([[packages/plugin/src/view/task/dragBase.ts#unmarkOnLeave]]). Whole-target drops (calendar days, quadrants, columns of "Recurring", cards of "Waiting for", goal cards, the shelf) share [[packages/plugin/src/view/task/dropZone.ts#taskDropZone]]. Over its own row a dragged task shows the line above that row, as "it stays here", and the drop does nothing. In the body of a card with a manual order (day cards, list sections, kanban columns) every place outside a row also resolves to a position between two open rows ([[packages/plugin/src/view/task/dragDrop.ts#orderedBody]]), so the card as a whole is a target only from its header: in the body, a whole-card highlight would hide where in the order the task lands. The same holds one level down: in a task row that shows its subtasks, everything outside the row's own line is the subtask area ([[packages/plugin/src/view/task/dragDrop.ts#subtaskArea]]), where a dragged task, a subtask or a top-level task, lands between two subtasks or after the last one (see [[decisions#Nest a task on the right half of a row's line]]); the row's other targets ignore events from outside its line ([[packages/plugin/src/view/task/dragDrop.ts#onOwnLine]]), so the order in which the attachments added their listeners does not matter. Sidebar entries keep their marks in Svelte state, because they are sidebar components; the attachments leave their classes alone.

<option outcome="rejected">

Mark every target the pointer is in (the card and the row in it): two marks promise two different results, such as "end of the day" and "before this task".

</option>

<option outcome="chosen">

An outline (`drop-highlight` in `_mixins.scss`): cards have no border and set their shadow per state (today's card, the selected day, the dark theme), which hid the earlier border color and shadow on exactly those cards. Nothing else draws an outline on them.

</option>

<option outcome="rejected">

Svelte state per board for the marked target, as the matrix and the schedule had: clearing the marks from an attachment removed the class but left the state, so a quadrant stayed unmarked after a subtask had been over one of its rows.

</option>

<consequence kind="good">

Every board marks drops the same way, so a change to the look or to the rules applies everywhere.

</consequence>

## Search query modeled after Obsidian

The search box reads Obsidian's grammar (words, phrases, `OR`, `-`, groups, regular expressions, `name:value`, square brackets) and gives it task-sized meaning: `file:` is the list's file, `content:` title and note, `line:` one line.

`section:` and `block:` are reported as not supported instead of being searched as text, so a pasted Obsidian query fails visibly.

- motivated_by:: [[constraints#Obsidian search syntax]] {weight: primary}

<option id="own-syntax" outcome="rejected">

A syntax of our own (`@list`, `!important`): shorter, but nobody can guess it and it needs its own escaping.

</option>

<option id="tasks-plugin-filters" outcome="rejected">

The Tasks plugin's line-based filters (`due before tomorrow`): readable, but one filter per line does not fit a search box and there are no free text terms.

</option>

## Query and filter controls stay separate

The typed query (`ctx.query`) and the tag, list, quick and matrix filters stay separate states that must all pass; a click never writes into the box, and the query is one pill. Decided by the user.

Writing filters into the query would mean editing free text that may hold `OR` and parentheses on every click, and a tag tap would open the collapsed search box on phones.

- motivated_by:: [[constraints#Touch devices and small screens]] {weight: secondary}

## Queries test one task at a time

A query is tested against each task and subtask on its own; a top-level task is shown when it or a task below it matches. This is what search and the tag filter did before, so `-#x` still hides only tasks tagged directly.

`call status:open` thus needs both on the same task, instead of a done task whose subtask happens to be open. The tag and context operators are the exception, see [[decisions#Tag and context operators reach subtasks like the tag filter]].

## Query tree with a canonical text

Every query text reads into a tree that keeps word versus phrase, nesting and order and drops only spelling; every tree writes one canonical text that reads back as the same tree. Requested by the user.

The parser must therefore not flatten (`(a b) c` stays nested), and a word escapes every character that would change it, every colon included (`10\:30`), so adding an operator later cannot change a stored query.

- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: primary}

## Packages without Obsidian below the plugin

Code that needs neither the view nor the plugin is in packages of its own, in layers: a package only imports packages below it. Asked for by the user.

It builds on [[decisions#One pnpm workspace for all packages]]. The boundaries follow the dependencies between the source files, measured with dependency-cruiser. A dependency in the wrong direction then fails to compile instead of being noticed in a review. Each package runs its tests alone.

Date arithmetic and the wording of dates are apart for this reason: `@quiet-tasks/utilities` knows no language, and [[packages/shared/task-views/src/dateLabels.ts]] writes "Tomorrow" or "Monthly" in the language of the interface. For the same reason `@quiet-tasks/task-parser` lists the words quick add knows, and the settings describe them.

The task store is the one package that needs Obsidian, for the vault. It declares the settings it reads ([[packages/shared/task-store/src/settings.ts#TaskStoreSettings]]), which the plugin's settings extend, and reports undoing and pinning as events, so it knows neither the settings tab nor the usage hints.

<option outcome="rejected">

Folders with lint rules for what may be imported: the rules would have to be kept in a configuration file, while the dependencies in `package.json` are needed anyway.

</option>

## Controls in a package without dependencies

Buttons, switches, pills and the attachments behind them are in `packages/shared/ui-controls/`, which depends on nothing but Svelte. Controls that need Obsidian or the interface texts belong in another `ui-*` package above it. Asked for by the user.

- motivated_by:: [[decisions#Packages without Obsidian below the plugin]] {weight: primary}
- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: secondary}

A control that takes its texts as props can be used by any part of the interface and by programs outside Obsidian, and its tests need no stub of Obsidian. Controls that looked and behaved nearly alike are one component each; those that differ on purpose, in their keys, roles or focus, stay apart.

The styles stay in the plugin, because `styles.css` is one file whose rules depend on their order. Rows that appear by the hundred keep their own markup, since every component adds to the time to mount them.

<option outcome="rejected">

Handing the interface texts to the package through `@quiet-tasks/i18n`: a control would then decide on its wording, and could not be used without this plugin's texts.

</option>

## Icon renderer set by the host

The controls draw icons with a function that the host sets once, `setIconRenderer()`. The plugin sets Obsidian's `setIcon` when it loads.

- motivated_by:: [[decisions#Controls in a package without dependencies]] {weight: primary}

There is one set of icons per program, so a single setting is enough. Without it, controls work but show no icons.

<option outcome="rejected">

Passing the function to every control, as a prop or in Svelte's context: attachments such as `icon("x")` have no access to a context outside a component, and the function never differs between two controls.

</option>

<option outcome="rejected">

Shipping the icons with the package: the plugin uses the icons Obsidian has, so that they match the rest of its interface and those the user picks for lists.

</option>

## Demo of the plugin on the website

At `quiet-tasks.md/demo/` visitors use the plugin itself on the example vault, without installing anything. Asked for by the user.

- motivated_by:: [[decisions#One module in place of Obsidian for tests and web pages]] {weight: primary, note: "the plugin runs on an ordinary web page"}
- motivated_by:: [[decisions#Host names the features it supports]] {note: "the demo leaves out files, backups and notifications"}
- motivated_by:: [[decisions#Website as a package of the workspace]] {note: "the site and the plugin share one workspace"}

The views on the landing page stay static, see [[decisions#Website screens rendered by the plugin]]: they only show the plugin, and shipping its code for that is still too much. The demo is for operating it, so its page alone loads the script, about 0.7 MB compressed.

The start page links to the demo beside its install button and above the installation steps, and the header of all pages names it "Live demo".

The site's build makes the demo each time, so it can't fall behind the plugin and no build output is committed. It shows the state of `v2`, which can be ahead of the latest release.

The bar at the top has its own space instead of floating, so it covers none of the app's controls on a phone. It says whether the visitor's changes are kept, and has the buttons to export and to reset them.

<option outcome="rejected">

The app in an iframe below the bar: it would not know the safe areas and the on-screen keyboard of a phone, which only the page itself gets to see.

</option>

<consequence kind="bad">

Every change to the plugin or its packages that reaches `v2` publishes the site, and a pull request with such a change also builds it.

</consequence>

## Demo offered after clicks on the pictures

Who clicks, taps or drags three times on the views of the landing page is offered the live demo, in a card at the bottom of the window. Asked for by the user.

- motivated_by:: [[decisions#Website screens rendered by the plugin]] {weight: primary, note: "the views look real but can't be operated"}
- motivated_by:: [[decisions#Demo of the plugin on the website]]

All views count together, as somebody may try a different one each time. The card appears once per page load and never again after it is closed. It takes no focus; screen readers announce it.

<option outcome="rejected">

The card on top of the clicked view: the month calendar is too small for it, and on phones a part of the week board is cut off.

</option>

## Demo keeps its state in one entry

The demo saves the vault, the settings and what the plugin keeps on the device in one entry of `localStorage`, `quiet-tasks-demo/1`. Asked for by the user, instead of forgetting all with a reload.

- motivated_by:: [[decisions#Demo of the plugin on the website]]

The browser replaces an entry as a whole or not at all, so what is saved is always a state the demo really had. If saving fails, the last one stays, the visitor is told, and the next change tries again. If the browser blocks its storage, the demo runs in memory.

The example is about 17,000 characters, one with 10,000 more tasks about 870,000, saved in about 6 ms. Browsers allow about 5 million, and the plugin itself gets slow long before. Changes are collected for 0.1 s, and saved at once when the page is hidden or left.

The dates of the example are set on the first visit and saved then. After a week the plugin treats them as in any vault: it moves overdue tasks to today. A visitor who wants a fresh example resets the demo.

**Two tabs:** before a tab saves, it compares the entry with the one it knows. If another tab changed or removed it, this tab no longer saves, and a dialog leads to the latest state. So one tab at a time is in use, and neither overwrites the other.

**Unknown data:** the number in the name is the version of the format. An entry that can't be read, or only one of another version, is left alone: the demo starts with a fresh example in memory and says so.

**Reset** is up to the page and not the app, so that it also works when the app can't start. It asks if something is saved, and removes only entries whose names start with `quiet-tasks-demo/`.

<option outcome="rejected">

An entry per file: a change of several files could be saved in part when the storage is full, and tabs could mix their files.

</option>

<option outcome="rejected">

IndexedDB, which has more space: it is asynchronous, but the interface language is read while the modules load, and what changed just before the page is closed could be lost.

</option>

<option outcome="rejected">

Taking over changes from the other tab while both are open: the vault could follow changed files, but not the settings and the layout, which the plugin reads once.

</option>

<consequence kind="bad">

A change to the format needs a new number, and code that reads the old one if visitors are to keep their changes.

</consequence>

## Demo exports the visible files as ZIP

The demo's Export button gives the visitor a ZIP file with the notes in their folders, as in a vault. Hidden files and folders are left out, such as `.obsidian` and the trash. Asked for by the user.

- motivated_by:: [[decisions#Demo of the plugin on the website]]

Unpacked into a vault, the files of `.obsidian` would replace the settings there. The logs of the plugin are in that folder too, and only make sense together with it. Notes that the plugin writes in visible folders, such as the focus log, are included.

`fflate` packs the files. It is small, has no dependencies and is used by other packages here. With the code around it, it is a file of its own of about 5 KB compressed, which the demo loads when a visitor exports for the first time.

<option outcome="rejected">

Including the settings: helpful for moving everything to an own vault, but it would replace settings there without asking.

</option>

## Host names the features it supports

A program that runs the plugin outside Obsidian calls `setHostFeatures()` once with the features it supports, before it creates the plugin. Without the call all are supported, so Obsidian needs no configuration.

- motivated_by:: [[decisions#Icon renderer set by the host]] {weight: secondary}

The list names what is there, not what is missing: a feature added later is left out in other hosts until they say they support it. There is one host per program, so a single setting is enough, and code asks `hostSupports()` where it registers or shows something.

Notes that cannot be opened keep their links as plain text, because the text is part of the task. Everything else of a missing feature is left out.

<option outcome="rejected">

Checking whether the functions a feature needs exist in the host's `obsidian` module: a host has to supply stand-ins for most of them so that the plugin loads, so their existence says nothing.

</option>

<option outcome="rejected">

A user setting per feature: the user cannot know what the host supports, and a stored value would follow the vault into Obsidian.

</option>

## Web page without Obsidian's frame

On a web page the plugin's view fills the page, without ribbon, tabs, sidebars and status bar. What was only reached through them has another way in or is left out.

- motivated_by:: [[decisions#One module in place of Obsidian for tests and web pages]]
- motivated_by:: [[decisions#Host names the features it supports]]

The Today panel is left out through the host feature `sidebars`: its place is beside a note one works on, and here "My day" is always one click away and shows the same tasks. The status bar is left out too, as "My day" shows the progress and the header the focus timer. The gear in the view's sidebar opens the settings.

A note opens over the view instead of in its tab, because nothing would lead back to a view that was replaced. The back button, Escape and any command that shows the view close it.

<option outcome="rejected">

The Today panel as a drawer of the page: a second way to the tasks that the view shows anyway, with an opener that the plugin does not know.

</option>

## Bottom bar with four sections on web pages

On narrow web pages a bar at the bottom leads to "My day", "My week", "Schedule" and "All". The drawer of the sidebar has every section.

- motivated_by:: [[decisions#Web page without Obsidian's frame]]

It stands where Obsidian's mobile app has its floating toolbar, for which the plugin's phone layout already leaves room ([[view]]), so nothing in the plugin changes. The page fills the bar, and the package only draws it, because the package knows no plugin.

## Second wording for texts that name Obsidian

A text that names Obsidian has a second one under the same key with `_neutral` at the end. A host other than Obsidian turns these on with `setNeutralTexts()` before it creates the plugin.

- motivated_by:: [[decisions#Host names the features it supports]] {weight: secondary}

Translators see both next to each other, and no code that shows a text has to know the host. A test fails for a text that names Obsidian without a second wording, unless it belongs to a feature that only Obsidian has.

<option outcome="rejected">

The program's name as a placeholder in the texts: some have to say something else, such as "Default" for "Same as Obsidian".

</option>

## Interface packages in layers

Shared interface code goes into the lowest package that has what it needs: `ui-controls` with Svelte only, `ui-obsidian` with Obsidian and the interface texts, and the plugin with the task store and its views.

- motivated_by:: [[decisions#Controls in a package without dependencies]] {weight: primary}
- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: secondary}

A package may import those below it, never one above. What a lower package needs to know from above is passed in: the plugin hands `ui-obsidian` the choice for "Keep suggestion popups in place" and the full id of a command, so the package knows neither the settings nor the plugin's id.

## Imports start at the package's source folder

Imports from other folders of a package are written `#<package>/<path in src>`: in the plugin, `#obsidian-plugin/view/sections` is `src/view/sections.ts`. Decided by the user.

Files next to or below the importing one keep `./`.

- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: primary, note: "every package has its own source folder"}

The aliases are the `imports` field of each `package.json`, so they mean the same to TypeScript, svelte-check, esbuild and Vitest without settings of their own. Svelte components and JSON files are written with their extension, and a rune module `x.svelte.ts` as `x.svelte.js`.

<option outcome="chosen">

Subpath imports of `package.json`: they belong to the package a file is in. The plugin compiles the TypeScript source of the other packages, so an alias in one of them must not depend on the plugin's settings.

</option>

<option outcome="rejected">

`paths` in `tsconfig.json`: the plugin's paths would also apply to the source of the packages it imports, and esbuild and Vitest would each need the same list.

</option>

<option outcome="rejected">

Aliases without the package's name, `#tasks/model`: shorter, but an import then does not say which package it is in, unlike `@quiet-tasks/query-parser` for another package.

</option>

<option outcome="rejected">

The form `#/tasks/model`: TypeScript 5, used at the time, does not accept a subpath import that starts with `#/`.

</option>

## Task views in their own package

What decides which tasks a view shows, in which order and with which figures is the package `packages/shared/task-views/`. The main view, the Today panel, the status bar, the plugin API and the interface for apps share it.

- motivated_by:: [[decisions#Packages without Obsidian below the plugin]] {weight: primary}

It needs neither Obsidian nor Svelte. It declares the settings it reads ([[packages/shared/task-views/src/settings.ts#TaskViewSettings]]), which the plugin's settings extend. The figures name the parts of the task store they read ([[packages/shared/task-views/src/store.ts#StatsStore]], [[packages/shared/task-views/src/store.ts#GoalStore]]), because the store itself needs Obsidian.

<option outcome="rejected">

Also moving the date chips (`dateChips.ts`) and "Fit my day" (`features/planning/`): the chips configure two dialogs, and "Fit my day" proposes new times for tasks. Neither decides what a view shows, and only the plugin uses them.

</option>

## Templates in their own package

Reading the templates of the vault, filling in their placeholders and saving tasks and lists as templates is the package `packages/shared/task-templates/`. The plugin keeps the dialogs, menus and suggestions.

- motivated_by:: [[decisions#Packages without Obsidian below the plugin]] {weight: primary}

Placeholders are evaluated by a package below it ([[decisions#Template expressions in their own package]]). It lies above `packages/shared/task-store/` and needs Obsidian as the store does: [[packages/shared/task-templates/src/templates.ts#listStarter]] reads frontmatter with the store's modules, and [[packages/shared/task-templates/src/expressions.ts#evaluateTemplateExpression]] writes dates with Obsidian's Moment.js. The only setting it needs is given with each use of a template ([[packages/shared/task-templates/src/placeholders.ts#FillValues]]).

<option outcome="rejected">

Passing in the function that formats dates, so that the package does not name Obsidian: every use of a template would have to hand it on, and the package would still need Obsidian through the task store.

</option>

## Core query syntax in its own package

The package `packages/shared/query-parser/` reads the core syntax of a query without knowing what operators mean; its caller passes the known operators. Asked for by the user.

An operator definition has a name and two flags: whether it accepts a query in parentheses (`name:(…)`) and whether it accepts a single value (`name:word`, `name:"a phrase"`). A form that it does not accept is still read, and marked, so the caller decides what to report. Names that are not in the list are text, so `10:30` and `https://example.com` need no rule of their own.

- motivated_by:: [[decisions#Search query modeled after Obsidian]] {weight: secondary}
- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: secondary}

Parentheses around a single value count as the value (`list:(Work)` is `list:Work`), because `(a)` means `a` everywhere.

<option id="any-name-operator" outcome="rejected">

Read every `name:value` as an operator and let the caller turn unknown ones back into text: a link such as `https://example.com` would start an empty regular expression after its colon, and the text would have to be read twice.

</option>

## List expressions

`list:(…)` means the tasks of a list that matches the expression: names, `task:` with a query one of its tasks matches, and `tag:` for the tags in the list file's frontmatter. Decided by the user; no other operator works on lists for now.

- motivated_by:: [[decisions#Queries test one task at a time]] {weight: secondary, note: "asks about the other tasks of the list, which no other operator can"}
- motivated_by:: [[decisions#Query tree with a canonical text]] {weight: secondary}

Every part says something about the list alone, so `list:(Work OR task:call)` reads as `(list:Work OR list:(task:call))` and the tree needs no expression node. A word inside `task:` leaves out the list's name, or `list:(task:work)` would find every task of the list "Work". The tags are those Obsidian reads (`tags`, `tag`), not the default tags of new tasks.

## Unreadable terms are error nodes

A term that cannot be read becomes an `error` node in its place, holding its complete text as typed and a problem code; the terms around it are read as usual. Chosen by the user.

The node holds no position and no message, which would differ between a text and its canonical form. One error for the whole text was rejected: it would hide every readable term.

A dangling `OR` and a stray `)` cannot be such nodes, since they mean something else between other terms; they are left out silently, like an open quote is closed.

- motivated_by:: [[decisions#Query tree with a canonical text]] {weight: primary}

## Queries with problems match leniently in the view

The search box filters by the tree without its `error` nodes (and what they leave empty), so rows follow the query while a term is wrong or unfinished.

`queryTasks` for other plugins returns nothing for a query with a problem, so a plugin never acts on more tasks than its query meant.

- motivated_by:: [[decisions#Unreadable terms are error nodes]] {weight: primary}

## Exact tags in queries

`tag:#work` matches only `#work`, like a click on the tag; `tag:#work/` matches the tags nested below it. Decided by the user, so that click and query agree.

- motivated_by:: [[decisions#Query and filter controls stay separate]] {weight: secondary}
- -contradicts:: [[constraints#Obsidian search syntax]] {reason: "Obsidian's tag: includes nested tags; listed under the differences in docs/search-syntax.md"}

## Due means the deadline in queries

`due:` is `deadline:` and `scheduled:` is `date:`; the tree keeps only `deadline` and `date`. Decided by the user: in every text of the plugin "due" is the day a task must be done by.

`date:` covers the days the "Today" quick filter shows a task on: the span from start date to date, one of them alone, or the deadline of a task with neither. So `date:today` and "Today" always agree; comparisons use the last of these days. The operator was left out until the deadline existed, so no stored query changes its meaning.

- motivated_by:: [[decisions#Search query modeled after Obsidian]] {weight: secondary}
- motivated_by:: [[decisions#Deadline-only tasks sit on their deadline]] {weight: primary}

<option id="due-as-date" outcome="rejected">

`due:` as another name for `date:`, as the Tasks plugin uses it: `due:<today` would then miss a passed deadline, the one thing the word promises.

</option>

## Words match list names on every board

A plain word of a query looks at title, note, tags and the list's name on every board. Decided by the user.

Before, the planning boards, "My month", "Schedule", "Recurring", "Matrix" and the shelf left the list's name out, so the same search found a task on "All" and called it a match "in other views" on "My day".

- motivated_by:: [[decisions#Queries test one task at a time]] {weight: secondary}

<option id="never-list-names" outcome="rejected">

Never match list names, since `list:` does it exactly: typing the name of a list is the quickest way to its tasks, and "All" always worked this way.

</option>

## A filter becomes a query only where both mean the same

The whole filter of a view can be written as one search text and read back. Controls and text must show the same tasks, so a hidden tag is written as `is:(-tag:#x)`, and a typed `-tag:#x` stays in the search. Decided by the user.

A search matches when one of the task's subtasks matches, the pills look at the top-level task; `docs/internals/inconsistencies-and-limitations.md` lists the differences. Filters without an operator got one (`goal-self:`, `has:context`, `is:favorite`, `status:in-progress`, `status:waiting`), also decided by the user. The conversion never happens on a click, so the box and the controls stay separate.

- motivated_by:: [[decisions#Query and filter controls stay separate]] {weight: primary}
- motivated_by:: [[decisions#Queries test one task at a time]] {weight: primary}

<option id="readable-filter-text" outcome="rejected">

Writing `-tag:#x` for the pill `-#x`: shorter, but the text shows more tasks than the pill.

</option>

<option id="change-negated-terms" outcome="rejected">

Making `-tag:` in the search work like the pill: short and exact, but existing searches would change their results.

</option>

## Matching lists ignore task operators

"Matching lists" compares the text of a search with list names and lets `list:`, `file:` and `path:` find lists; other operators are ignored. Decided by the user.

`work status:open` still means the list "Work" to someone who wants to open it. Ignored terms are left out of the query instead of counting as true, as they do for memo names, or `work OR status:open` would find every list. A query that only leaves lists out finds none, since `-work` would show nearly all of them (chosen by the agent).

- motivated_by:: [[decisions#Words match list names on every board]] {weight: primary}

<option outcome="rejected">

Hiding the section as soon as the search has an operator.

</option>

<option outcome="rejected">

Leaving out lists the board already shows, as "Matches in other views" does for tasks: a list's card on "All" is not the list's page, and the section would come and go between boards.

</option>

## A matching list opens without the search

A click under "Matching lists" opens the list with all of its tasks: the search and the filters are removed, unlike after a click on a list in the sidebar. Decided by the user.

The search was for the list, so it has done its job once the list is open.

- motivated_by:: [[decisions#Matching lists ignore task operators]] {weight: secondary}

## Query facts come from the store

Goals, people, blockers and favorite lists are known only to the task store, so compiling a query takes functions that answer for them ([[packages/plugin/src/queryFacts.ts#queryFacts]]); `@quiet-tasks/task-query` keeps no import of the store.

`goal:` follows the goal filter and `is:actionable` the "Actionable" filter, through the same functions, so typed and clicked filters cannot drift apart.

- motivated_by:: [[decisions#The goal filter follows the tag filter]] {weight: primary}
- motivated_by:: [[decisions#One rule for actionable tasks]] {weight: secondary}

## English operator names

Operator names and their fixed values are English only; Chinese date words work as values. Decided by the user.

Inside square brackets a field name is looked up like in a task line, and the tree and canonical text hold the English operator, so stored queries do not depend on the settings.

- motivated_by:: [[decisions#Configurable field names]] {weight: secondary}
- motivated_by:: [[decisions#Configured field names shadow built-in names]] {weight: secondary}

## Context operator looks up contexts by name

`context:Work` holds the context's name, not its tags; the contexts are looked up when the query is compiled, case ignored, and a name that is no context matches nothing. Asked for by the user, case-insensitive.

A stored query thus keeps its meaning when a context's tags change, in line with [[decisions#English operator names]]. Whether subtasks count follows [[decisions#Tag and context operators reach subtasks like the tag filter]].

- motivated_by:: [[decisions#Contexts stored in the settings]] {weight: primary}

## Tag and context operators reach subtasks like the tag filter

`tag:` and `context:` match a task when it or a task below it has the tag (or is in the context), and under an odd number of `-` only the task itself, as the positive and negative tag filters do. Decided by the user.

`tag-any:` / `context-any:` always include the tasks below, `tag-self:` / `context-self:` never; the tree holds this as the node's `reach`. The display rule (a parent is shown for a matching subtask) stays separate.

- motivated_by:: [[decisions#Query and filter controls stay separate]] {weight: secondary, note: "typed tag: and a tag click agree"}
- supersedes:: [[decisions#Context operator looks up contexts by name]] {reason: "the context operator first always included subtasks, also under -"}

<option id="always-deep" outcome="rejected">

Subtasks always count (as `context:` first did): `-context:Work` then hides a project for one tagged step, unlike the negative tag filter.

</option>

<option id="always-self" outcome="rejected">

Only the task itself (as `tag:` first did): `title:call tag:#x` then misses a task whose subtask carries the tag, unlike the positive tag filter.

</option>


## Nest a task on the right half of a row's line

A top-level task row is split while another task is dragged over it: its right half makes the dragged task a subtask, the left half of its line places it as a top-level task. Hints over the line say which.

"Drop on the right half to make a subtask" turns the split off per device.

[[packages/plugin/src/view/task/splitRow.ts#splitsRow]] decides whether a row is split for the drag (the setting applies, the row is a top-level task's, the dragged tasks fit there), and [[packages/plugin/src/view/task/splitRow.ts#rowHalf]] which half the pointer is on, against the middle of the whole `.qx-task` row. On the row's own line the right half nests ([[packages/plugin/src/view/task/dragDrop.ts#nestsHere]]): [[packages/plugin/src/view/task/dragDrop.ts#subtaskDropTarget]] marks the row with the outline a dragged subtask gets and drops through [[packages/shared/task-store/src/store.ts#TaskStore#nestTasks]], which moves single tasks and batch selections in one undo step. The rest of the right half of an expanded row is its subtask area, which places any dragged task between two subtasks ([[packages/plugin/src/view/task/dragDrop.ts#subtaskArea]], [[packages/shared/task-store/src/store.ts#TaskStore#moveSubtask]] and [[packages/shared/task-store/src/store.ts#TaskStore#batchMoveSubtasks]] take top-level tasks), so the whole right half makes a subtask.

On the left half of the line a top-level task keeps the row's meaning: list or day order, or what the card around it stands for ([[decisions#A drop does what its card stands for]]). A dragged subtask becomes a top-level task before the row ([[packages/plugin/src/view/task/dragDrop.ts#topLevelHere]]): list rows move it into their list, day rows lift it to the top level of its own list right after its former top-level task and reschedule it into the day ([[packages/shared/task-store/src/store.ts#TaskStore#rescheduleIntoDay]] and [[packages/shared/task-store/src/store.ts#TaskStore#batchRescheduleIntoDay]] with `toTopLevel`, one undo step), completed list rows and those of the kanban column "All" move it before the row in the row's list ([[packages/plugin/src/view/task/dragDrop.ts#liftBefore]]), and elsewhere the card takes it. `subtaskDropTarget` gets `placesTopLevel` from the row, so it leaves the left half to the list and day targets where they exist instead of depending on the order of the listeners. The list and day targets return early on the right half, so only one place is marked.

[[packages/plugin/src/view/task/splitRow.ts#dropHints]] shows what the left half does ("Insert as top-level task", or the effect of the card) and "Insert as sub-task" over the line while the pointer is on it, and only there. The overlay is one element in the view's root, positioned over the line with `position: fixed` and `pointer-events: none`, so it never takes the drag events and Svelte's own nodes in the row stay untouched. Its listeners are capture listeners on the row, because targets inside the row stop the event with `stopImmediatePropagation`. Subtask lines are not split; that is the deferred change `deeper-subtasks`.

- motivated_by:: [[decisions#One drop mark, on the innermost target]]

<option outcome="chosen">

Split the line in halves left and right: reordering is about the vertical position, so the horizontal one is free, and the right half matches the indent a subtask gets.

## A drop does what its card stands for

A drop anywhere on a card, the left half of its rows included, sets what the card stands for: the priority of a quadrant, the repeat rule of a column, the person, the day, the shelf, the goal. The maintainer decided this on 2026-12-23.

The hint used to say "Insert as top-level task" on every board, also where a drop did nothing. A card now states its effect once ([[packages/plugin/src/view/task/dropZone.ts#setCardEffect]]: the hint and whether it refuses the dragged tasks); the hint over a row asks for the effect of the nearest card ([[packages/plugin/src/view/task/dropZone.ts#cardEffectAt]]) and the drop reaches that same card, so the two cannot disagree. The drops themselves are in `packages/plugin/src/view/task/cardDrops.ts` and change the tasks through [[packages/shared/task-store/src/store.ts#TaskStore#applyDrop]], which lifts subtasks to the top level in the same undo step. Quadrants, columns and cards have no order of their own, so such a drop gives no place and does not switch to "Manual"; the day cards and lists keep theirs.

- motivated_by:: [[decisions#Nest a task on the right half of a row's line]] {note: "the left half needs a meaning on every board"}
- motivated_by:: [[decisions#One drop mark, on the innermost target]]

<option outcome="rejected">

Notices for drops on list sections and columns, and the task's name in "Deleted": the board shows the result of a drop where the pointer is.

</option>

<option outcome="rejected">

Showing an empty shelf during a drag, as a target: the board would jump the moment a task is picked up.

</option>

"Custom" in "Recurring" stands for no single rule and takes nothing. In "Waiting for" only the person whose card the task came from is replaced, so a task that waits for several people keeps the others.

## Filter pills colored by type

An active pill of the filter bar is blue for a tag, amber for a list, purple for a context and teal for the search, next to its icon, so mixed filters can be told apart at a glance. Blue and amber were asked for by the user.

Purple and teal are the list colors of the palette furthest from blue, amber and the red of negated filters. A negated pill stays red whatever its type, since hiding tasks matters more than the type, which its icon still shows. Inactive pills stay gray, so color means "this narrows the board". Quick filters and goal pills keep the blue. The inks are darker than the palette's colors in the light theme and lighter in the dark one, to stay readable at 12 px.

## A notice only for tasks that a filter hides

After a change, one notice names a task that was shown and is now hidden by the search, a filter, the context or "Hide completed", because it otherwise seems lost. A task that left the board for another reason gives none.

[[packages/plugin/src/view/hiddenNotice.ts#watchHidden]] compares the tasks a board shows before and after each change and asks the filters why one is missing. The filter is asked again with the task's former dates and list: if it would have passed, the new day or list took the task out of view, which is what the user did. The full rule is in [[openspec:main-view#Notice when a change hides a task]]. This is one check in one place, for every action there is and every new one; the store counts changes made through the plugin (`changes`), so undo, edited files and changed filters are left out.

<option outcome="rejected">

A notice whenever a task leaves the board: completing with "Hide completed", moving to another list or postponing would each be announced.

</option>

<option outcome="rejected">

A check in every action that can hide a task: there are dozens, and the next one would be forgotten.

</option>

## Commands are available only where they act

Commands that act on the view or its selected task check, through `checkCallback`, that the Quiet Tasks view is the active tab (and that there is a task to act on); elsewhere Obsidian hides them from the palette and ignores their hotkeys.

A hotkey such as Alt+T can then mean something else in a note, and a key pressed in a note never changes a task the user is not looking at. Commands that open the view, search and copy reports work everywhere, since they make sense from a note. "Undo last change" is a view command: undoing from a note would change a file the user cannot see.

<option outcome="rejected">

Commands that are always available and show a notice ("Open the Quiet Tasks view first"): they clutter the palette in every note.

</option>

<option outcome="rejected">

A modifier key while dropping: it cannot be seen before the drop, and Obsidian's drag events give no hint of it on every platform.

</option>

<consequence kind="risk">

Nesting is on by default, so a drop near a row's right edge now makes a subtask where it used to reorder; the drop mark (outline instead of a line) shows the difference before release, and undo reverts it in one step.

</consequence>

## Top-level and whole-tree groups in queries

`is:(…)` tests its query on the top-level task alone, also when a subtask is tested, so that no subtask brings its parent in; `has:(…)` tests it on the task and each task below it, on its own. Asked for by the user, who chose "top-level only".

Inside both, `tag:` and `context:` look at the one task tested, so `has:(is:subtask context:Work)` finds tasks with a subtask in "Work" and not those only in it themselves. A word after `is:` or `has:` keeps its old meaning, so the groups are always written in parentheses.

- motivated_by:: [[decisions#Tag and context operators reach subtasks like the tag filter]] {weight: primary, note: "a way to say which task a part of the query is about"}

<option id="tested-task" outcome="rejected">

`is:(…)` on whichever task is tested: `is:(context:Work)` would still show a parent through its subtask, which is what the group is meant to rule out.

</option>

## Readable section names

The view's sections are named after what they show (`all`, `matrix`, `unscheduled`, `recurring`, `memos`) in the code and in the saved "Default view", instead of the earlier keys `list`, `quadrant`, `undated`, `repeat` and `memo`.

The plugin API, `obsidian://` links and new commands will show section names to script authors and in links, where `list` meaning "All" would be a lasting source of mistakes. Renaming once, before anything outside the plugin depends on the names, leaves one vocabulary. Old saved values are read forever and replaced on the next save, without a settings version; see [[settings#Settings and language#Settings#Section names]].

- motivated_by:: [[constraints#Hotkeys are stored per command id]] {weight: secondary}

<option outcome="rejected">

Keep the internal keys and map them to public names in the API and in links: no migration, but two vocabularies forever, and every new entry point needs the table.

</option>

<option outcome="chosen">

A single list's section keeps its key `single-list`. Renaming it to `list` would give the old value `list` ("All") a second meaning in saved settings and in readers' memory of the code.

</option>

<option outcome="chosen">

The command ids (`open-list`, `open-quadrant`, ...) stay: Obsidian stores hotkeys per command id, so renaming them would silently drop the user's hotkeys.

</option>

<option outcome="rejected">

A settings version number with one-time migrations: more machinery than one string needs. New versions never save an old name, so an old name always means the old section.

</option>

<consequence kind="risk">

A device with an older plugin version that reads a synced `data.json` with a new name does not know it and shows "My day" until it is updated.

</consequence>

## Computed list figures in the frontmatter

While "Write list figures to frontmatter" is on, every save of a list file also sets five computed `tasks-…` properties in its frontmatter, so a Bases or Dataview view of the task folder becomes a dashboard with no code.

The figures are a pure function of the list's top-level tasks ([[packages/shared/task-store/src/lists/figures.ts#listFigures]]): the same tasks give the same values on every device and every day, so nothing changes at midnight and two devices agree on the bytes. They are set with the line-level edits of [[packages/shared/task-parser/src/format/frontmatter.ts#setFrontmatterProps]] inside [[packages/shared/task-store/src/store.ts#TaskStore#persist]], so they are part of the one write the save makes anyway: undo snapshots, own-write tracking and automatic postponing need no new code. An empty date is written as `tasks-next-due:` so the set of lines and the property types stay the same. The prefix `tasks-` marks properties the plugin computes and overwrites; it never reads them back. "Update all lists" and "Remove from all lists" ([[packages/shared/task-store/src/store.ts#TaskStore#updateAllListFigures]], [[packages/shared/task-store/src/store.ts#TaskStore#removeAllListFigures]]) edit only the figure lines of each file as last read, after a confirmation, outside the undo history.

<option outcome="rejected">

Store clock-dependent figures (overdue count, days left, completions in the last 30 days): they change at midnight without a task change, so every device would rewrite many files each day. Overdue is a formula in the dashboard instead (`tasks-next-due` before `today()`).

</option>

<option outcome="rejected">

Recompute and write the figures after every re-read: a change arriving by sync would make the receiving device write, and a file open in the editor would be rewritten while the user types. Deferred to the open change `refresh-list-figures-after-edits`.

</option>

<option outcome="rejected">

Remove the date lines when there is no date: the lines would come and go, move to the end when re-added, and Bases would lose the column type for files without them.

</option>

<option outcome="rejected">

Configurable property names as for `icon` and `color`: the dashboard and users' own bases depend on the names, and a rename would leave the old lines in every file. Bases reads `tasks-open` in a formula as a subtraction, so the dashboard writes `note["tasks-open"]`.

</option>

<option outcome="rejected">

Remove the figures on the next save of each list after the toggle is turned off: files would change as a side effect of a setting, at unpredictable times. With the toggle off the lines are ordinary frontmatter, written back unchanged.

</option>

<option outcome="rejected">

No bulk actions, figures appear as lists are changed: the dashboard would stay half empty for lists that are rarely touched, and turning the feature off would leave lines only a search-and-replace removes.

</option>

<consequence kind="bad">

Figures are outdated after hand edits in the Markdown editor until the list's next save in the plugin or "Update list figures"; the setting's description says so.

</consequence>

<consequence kind="risk">

Two devices that change the same list offline both change the same frontmatter lines; a sync merge may leave a value that fits neither, or Git conflict markers, until the next save. Undoing a step from before a removal brings that file's figures back, correct for the restored tasks.

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#List appearance in the frontmatter]] {weight: secondary, note: "line-level edits; no file change without a user action"}
- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary}
- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: secondary, note: "bulk actions leave hand-written task lines alone"}

## Features report events, hints interpret them

Feature code reports plain events with `plugin.hints.events.trigger(name, data)` and never asks whether a hint should show; all pattern logic lives in `packages/plugin/src/features/hints/`, so hints can be tuned without touching features.

One event can feed several hints, and patterns can cross components (a drag in one card, a menu in another). The event map is typed, so a wrong name or data fails the build. Changes are reported right before they happen, while the task still has its old state, and name the task by its list and title as well, since ids change when a list is read again.

<option outcome="rejected">

Calling `plugin.hints.show("batch-actions")` from feature code after counting there: spreads counters and thresholds over many components and can't see patterns across them.

</option>

<option outcome="rejected">

Deriving everything from the store's `update` events: they don't say how a change was made (menu, drag, circle) and say nothing about navigation or dialogs.

</option>

<option outcome="rejected">

Obsidian's workspace events: global to the app, untyped, open to other plugins.

</option>

<consequence kind="risk">

A call site that reports nothing makes a hint blind to that path; the UI tests drive each path the hints count.

</consequence>

## Hint statuses from two saved facts and one session fact

The settings keep per hint why it was turned off (`user`, `known`, `exhausted`) and how often and when it was shown; "shown in this session" is kept in memory only. Every status a hint has is derived from these.

What the user did is never saved: the patterns span minutes, and a log of actions in `data.json`, which syncs, would be out of proportion. Telling "Don't show again" from "already known" keeps the user's choice apart from the system's.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {note: "data.json is the only other state"}

<option outcome="rejected">

Saving the event history so patterns can span sessions.

</option>

<option outcome="rejected">

One flag "dismissed": can't tell the user's choice from a known feature.

</option>

## The manager decides when a match becomes a card

A detector match only makes a hint due; the manager shows it when no other card is open, three minutes have passed since the last card closed, the hint wasn't shown this session and a host of its placement is open and free.

The keep-open hint waits for the next "New task" dialog instead of explaining a toggle the user can't see. A due hint is forgotten when the session ends. Known features are noticed while hints are off, so turning hints back on shows nothing about features already used. After three showings closed without "Don't show again" a hint retires.

<option outcome="rejected">

Showing a due hint at once anywhere, e.g. as an Obsidian notice: a hint about the dialog would appear after the dialog closed.

</option>

<option outcome="rejected">

Ignoring everything while hints are off: hints for features used in the meantime would appear when they are turned back on.

</option>

- motivated_by:: [[constraints#Obsidian notices are short-lived]]

## The batch hint doesn't retire when batch mode is used

The batch actions hint has no "known" detector: it shows also to users who used batch mode before, and a `known` saved for it by an earlier version is ignored.

Having used batch mode once doesn't mean the user thinks of it when deleting or rescheduling tasks one by one, which is exactly when the hint helps. "Don't show again", once per session, the pause between hints and the limit of three showings still keep it from nagging.

- motivated_by:: [[decisions#The manager decides when a match becomes a card]]

<option outcome="rejected">

Retiring it after one batch action on two or more tasks, like the other hints: users who tried batch mode once never heard of it again.

</option>

## Setting row with a toggle and a reset button

"Usage hints" is the last row of "General", with the toggle and a "Reset hints" button in the same row; resetting asks first in the shared confirmation dialog.

Two controls don't justify a heading of their own, and a button right next to a toggle is easy to hit by mistake. The row is a setting definition with a `render` function, so Obsidian 1.13 renders and searches it and older versions get it from the compatibility rendering.

- motivated_by:: [[decisions#Settings tab from setting definitions]]

Acting on the open but inactive view: a hotkey pressed in a note would change a task in a background tab.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}
- motivated_by:: [[constraints#Hotkeys are stored per command id]] {note: "the palette asks checkCallback"}

## Fixed keys stay next to commands

The view keeps its own keys (`N`, `/`, arrows, Space, Ctrl/Cmd+Z, Escape) in its key handler; the commands repeat their actions for users who want other keys, and add no default hotkeys.

Obsidian runs a bound hotkey on the window and stops the key before the view sees it, so an action never runs twice. Obsidian's guidelines ask plugins not to set default hotkeys, and the good keys are taken.

<option outcome="rejected">

Removing the fixed keys and shipping them as default hotkeys: bare keys as global hotkeys would need the "no text field focused" and input method checks that Obsidian's keymap does not make.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}
- motivated_by:: [[constraints#Input method editors]]

## Task commands act on the batch selection

In batch mode with tasks ticked, the task commands with a batch form act on all ticked tasks like the batch bar; those without one ("Mark failed", the flags, "Open in file") are unavailable then.

While the batch details are open, all of them, "Undo" and "Paste tasks" are unavailable, like the bar ([[decisions#Batch details in the place of the drawer]]).

The batch forms are "Complete or reopen", the date moves, "Shelve or unshelve", "Move to list…" and "Delete": one undo step and a notice with the count; batch mode stays on ([[decisions#Only the user ends batch mode]]).

The user chose this over disabling task commands in batch mode: a hotkey for "move to tomorrow" is most useful on many tasks at once. "Postpone one week" uses the batch form the batch menu already has. While batch mode is on, the task in the detail drawer is not a target, so a command never acts on a task the user did not tick.

<option outcome="rejected">

Disabling every task command in batch mode.

</option>

- motivated_by:: [[view#Commands]]

## User hotkeys named after the fixed key

A header control whose action is also a command names the first hotkey the user bound to that command after its fixed key, "New task (N, Alt+N)", or alone where it has none, "Batch (Alt+B)".

Both keys work, so both are named; a user's own hotkey is as easy to forget as a fixed one. Only the first of several hotkeys is named, to keep tooltips readable. The "Report" button of "My month" names none: it copies the shown month, its command the current one.

Hotkeys are looked up when the header draws, and again when the view's tab becomes active or the pointer or focus enters the header. Closing Obsidian's settings window fires no leaf change (checked in Obsidian 1.15.1), so the tab alone would miss a hotkey changed there.

<option outcome="rejected">

The user's hotkey replaces the fixed key: shorter, but hides a key that still works.

</option>

<option outcome="rejected">

Patching the hotkey manager's save function to learn about changes: more private API for no visible gain.

</option>

- motivated_by:: [[decisions#Shortcuts named in tooltips]] {weight: primary}
- motivated_by:: [[constraints#User hotkeys are not in Obsidian's public API]]

## Stable command ids with prefixes

Command ids never change once released. New ids take a prefix: `open-*` opens a section or panel, `view-*` acts on the view, `task-*` on the selected task, `report-*` copies a report.

The ids of the first version (`open-list`, `quick-add`, `copy-daily-report`) keep their names, and so do `update-list-figures` and `create-list-dashboard`, which were added without a prefix.

Because `open-list` ("Open All tasks") is taken, no other id ends in a bare `-list` (`task-move-to-list`). Later features add their commands under the same prefixes. A test compares the registered ids with a fixture, so renaming one fails it.

- motivated_by:: [[constraints#Hotkeys are stored per command id]] {weight: primary}

## Sidebar entries are focusable rows

Each sidebar row is one Tab stop with the role of a link, or of a button if it only expands. The pin and `⋯` buttons in it stay buttons of their own, and `↑`/`↓` move between rows.

A link may hold other controls; a button may not, and a screen reader would then hide the pin and `⋯`. A row clicked with the mouse gives the focus back to the view: otherwise `↓` after a click would walk the sidebar instead of the tasks, and the clicked row would keep showing its buttons in place of its count. The focus goes back when the button is released, not as soon as the row gets it: Chromium starts no drag once the focus moves during the press.

<option outcome="rejected">

The tree pattern (`role="tree"`, one Tab stop, Left and Right to expand): it fits one tree, but the sidebar is several groups with sort, search and `+` buttons between them, and a tree item may not hold buttons.

</option>

<option outcome="rejected">

A single Tab stop for all rows (roving tabindex): shorter to tab past, but the entries were asked to be reachable with Tab as well.

</option>

- motivated_by:: [[decisions#Menu button for every context menu]]

## Holding a drag toggles a sidebar group once

A drag held over a group's heading in the sidebar toggles the group as a click does, and the state stays after the drag. It toggles once until the pointer has left the group. Asked for by the user.

Expanding takes 0.7 seconds and collapsing 1.5 seconds, as the pointer rests on the heading of an expanded group more often without meaning it. Only the heading counts: over the entries, a list would disappear while the user aims at it. The heading and the entries are one group for "left the group", so going from the heading to the entries and back collapses nothing. When a group collapses at the end of a scrolled sidebar, another heading can slide under the resting pointer; it is ignored until the pointer moves.

<option outcome="rejected">

Restore every group when the drag ends: the first idea, dropped by the user when the details were settled. A group opened for a drop is often needed for the next one too.

</option>

<option outcome="rejected">

Let every group react to every drag: "My contexts" would open for a task, though none of its entries takes one.

</option>

## Sidebar hidden only by command

The desktop sidebar can be hidden only by the command "Toggle sidebar"; no button is added. While it is hidden, a narrow handle at the view's left edge shows it again, and the choice is saved.

The command needs a hidden state to be worth binding, but the header has no room for another button. The handle keeps a user who hid the sidebar by accident from losing it. In the phone layout the sidebar is already a drawer, so the command opens and closes the drawer and the saved state is ignored.

<option outcome="rejected">

A header button to hide the sidebar: the header already collapses its controls to fit.

</option>

- motivated_by:: [[view#Sidebar]]



## Activity beside the gear

"Activity" is opened with an icon button in the sidebar's bottom row, left of the gear, not with an entry under "Insights".

It is looked up now and then, not worked in, so it need not take a row among the boards. The bottom row is always visible, so it is as quick to reach as before. An icon without a label is enough there: the tooltip names it, and the command "Open activity" stays.

- motivated_by:: [[view#Sidebar]]

## Recently deleted as a view of Activity

"Recently deleted" is not a section with a sidebar entry, but the second view of "Activity", chosen with a switch in the header.

Both answer "what happened to my tasks?" and both are needed rarely. The switch looks like the day span buttons of "My day", as it also picks what the section shows. "Activity" opens with "Changes", not with the view used last, so the sidebar button always does the same.

The number of kept tasks is no longer shown in the sidebar: a badge on an icon that also stands for the log would be ambiguous, and nothing has to be done about deleted tasks.

- motivated_by:: [[decisions#Activity beside the gear]]
- motivated_by:: [[view#Section#Activity]]

## Keyboard moves do what a drop does

Alt+↑ and Alt+↓ give the result of dropping the task on the neighbouring row: the file order or the
day's `[order::n]` numbers change and the sort mode switches to "Manual".

The switch shows a notice. Boards without a manual order answer with a notice, except "Matrix" (see
"Alt+↑/↓ change the quadrant in the matrix").

One rule for the mouse and the keyboard means one set of store operations, one set of specs
([[openspec:task-operations#Manual order within lists]],
[[openspec:task-operations#Manual order within a day]]) and no second meaning of "order" to learn.

The keys are handled in [[packages/plugin/src/view/task/keyMove.ts#moveSelection]], which calls the same store operations as the drop targets in `dragDrop.ts`, plus [[packages/shared/task-store/src/store.ts#TaskStore#moveBlock]] and [[packages/shared/task-store/src/store.ts#TaskStore#reorderDayBlock]] for blocks.

<option outcome="rejected">

Refuse the move outside the sort mode "Manual" with a notice: safer, but the user then has to find
the sort button first, and a drop does not ask for that either.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}
- motivated_by:: [[decisions#Group headers follow the row order]]

## Alt with the arrow keys indents

Alt+→ makes the selected task a subtask of the task above, Alt+← makes a subtask a top-level task again, next to Alt+↑/↓, which move it. Only top-level tasks take subtasks, as with a drop.

The keys act whether or not a drop on the right half of a row nests: that setting is about aiming with the mouse. The task above is the one the card shows, so in "My day" a task may move to another list, as when it is dragged. Boards without rows answer with a notice.

<option outcome="rejected">

Tab and Shift+Tab by default, as in Obsidian's editor and in outliners: Tab moves the focus through the view, its sidebar and the open details, and a user of the keyboard alone would lose the way out of a row. Users who want them turn them on ([[decisions#Tab indents only when turned on]]).

</option>

<option outcome="rejected">

Ctrl/Cmd+] and Ctrl/Cmd+[, "Indent list item" in many editors: hard to type on keyboard layouts where the brackets need a modifier.

</option>

- motivated_by:: [[decisions#Keyboard moves do what a drop does]] {weight: primary}

## Tab indents only when turned on

Tab and Shift+Tab act as Alt+→ and Alt+← only while "Tab and Shift+Tab indent tasks" is on; it is off by default. The user decided this on 2026-12-29.

The setting is a `PlatformChoice` since 2026-12-30, so Tab can indent on computers and still move the focus on a phone or tablet with a keyboard, or the other way round.

People who use the keyboard alone or a screen reader need Tab to move the focus, so nobody loses it unasked. A usage hint after the first inline subtask names the Alt keys and offers to turn Tab on. While the details are open, Tab leads into them and through them, also from the selected row: their fields can't be reached otherwise. A click usually opens the details, so a selected task is indented with Tab mostly where [[decisions#Selecting without opening the details]] applies. Escape leaves a field or the selected task, after which Tab moves the focus again.

- motivated_by:: [[decisions#Alt with the arrow keys indents]] {weight: primary}

## Carrying the add field

In an "Add task" or "Add subtask" field, Alt with the arrow keys carries the typed task to another level or parent, as an outliner does; existing tasks don't change. Asked for by the user.

The text moves from field to field instead of an unsaved row, so every place adds with its own defaults and Enter needs no new rule. A text already waiting in the target field is set aside and comes back, so nothing typed is lost. Tasks expanded only on the way are collapsed again.

Unlike a move of an existing task, the field also goes into a subtask, as its "Add subtask" line takes tasks there anyway.

<option outcome="rejected">

The keys move the task whose subtasks are entered: in the field the user thinks of the task being typed.

</option>

<consequence kind="bad">

On macOS, Option with the arrow keys no longer jumps by words or paragraphs in these fields and in a title edited in its row.

</consequence>

- motivated_by:: [[decisions#Alt with the arrow keys indents]] {weight: primary}
- motivated_by:: [[decisions#Ctrl+Enter switches between tasks and subtasks]]

## The edited title belongs to the host

Which title is edited, and what is typed, is kept in `ctx.titleEdit`, not in the row: a move to another card or level renders the row anew, and the field has to open again with the text.

Removing the old row blurs its field, which would save the title; while the task is being moved, that is ignored. The row element is kept too, since a task may be shown in several cards and only one of them shows the field.

- motivated_by:: [[decisions#Keyboard moves do what a drop does]] {weight: primary}

## Alt+↑/↓ change the quadrant in the matrix

In "Matrix" Alt+↓ moves the selected task to the next quadrant in the order Ⅰ, Ⅱ, Ⅲ, Ⅳ and Alt+↑ to
the previous one, one quadrant per key press, as a drop on that quadrant would. The user decided
this on 2026-12-21.

The quadrants are the cards of this board, and moving a task to the neighbouring card is what the
keys do at a card's edge elsewhere. It gives the matrix a keyboard way to set the priority, which so
far needs the drawer or the mouse.

<option outcome="rejected">

A notice that tasks cannot be reordered here: the key would mean the same on every board, but do
nothing on this one.

</option>

<consequence kind="bad">

The same keys reorder on most boards and change an attribute on this one.

</consequence>

- motivated_by:: [[view#Section#Matrix]] {weight: primary}

## Card edges are crossed on a fresh key press

At the edge of a day card or list section a new press of Alt+↑/↓ moves the task into the next card,
as a drop on that card would. A held key stops at the edge.

Moving to tomorrow or to the next list is the most common move after reordering, and the cards are
already laid out in that order. A held key must not carry a task through a week of days, each step
changing its date and its postponed counter.

<option outcome="rejected">

Stop at the edge always: nothing surprising, but moving a task to the next day would need cut and
paste or the menu.

</option>

- motivated_by:: [[constraints#Touch devices and small screens]]

## A run of keyboard moves is one undo step

Moves of the same task or selection that follow each other extend one undo step, whose snapshot is
the one taken before the first move.

The history holds 30 steps; moving a task ten places would use a third of it and need ten undos to
take back. With snapshots this needs no new mechanism: the step keeps its first snapshot and gains
the files later moves touch.

[[packages/shared/task-store/src/store.ts#TaskStore#groupUndo]] marks the step with a group key (the sorted ids of the moved tasks); `pushUndo` extends the top step when the key matches, and `undo` clears the key of the step below, so a move after an undo starts a new step.

<option outcome="rejected">

One step per key press: simplest, and what a drag does, but a drag covers any distance in one step.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary}

## A cut changes nothing until it is pasted

Cut marks the rows and puts their text on the clipboard; the files change when the tasks are pasted,
as one move. Escape, another cut or copy, a changed clipboard or a vanished task ends the cut.

A cut that is forgotten loses nothing. The paste is a real move, so the block id, the postponed
counter, the note and the subtasks need no special care, and it is one undo step over both files.
It is the model of a file manager, which the batch selection already follows
([[task-lifecycle#Batch actions#Range selection]]).

The pending cut lives in the view context (`ctx.cut`, `ctx.cutIds`); [[packages/plugin/src/view/task/clipboard.ts#checkCut]] ends it on every store update that lost one of its tasks.

<option outcome="rejected">

Remove the task at once, as an editor does: a cut pasted into a note then leaves no copy behind,
but a cut followed by any other copy loses the task except for undo, and the task would be created
anew on paste, without its block id.

</option>

<consequence kind="bad">

A task cut in the view and pasted into a note stays in its list; the user deletes it there.

</consequence>

<consequence kind="risk">

The cut holds in-memory ids. After an outside change a task may come back under a new id; the cut
then ends instead of guessing which task was meant.

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Task identity from content]]

## The clipboard holds Markdown task lines

The only thing the plugin puts on the clipboard is text: the tasks as lines of a list file. The
plugin knows a paste is its own cut or copy by comparing the clipboard's text with what it wrote.

Plain text is what a note, another app and a phone can take, and it is the format the user already
reads in the list files. Comparing the text makes "the clipboard changed elsewhere" need no
listener: a different text is simply somebody else's.

<option outcome="rejected">

A private clipboard format next to the text: exact, but it does not survive every platform's
clipboard and gives two things that can disagree.

</option>

<option outcome="rejected">

A clipboard inside the plugin only: no bridge to notes, and Ctrl+V would paste something else than
the system clipboard holds.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}

## A copy is a new task

A pasted copy keeps what describes the task and drops what belongs to the original's history or
identity: the block id, the postponed counter, the manual order and the created date.

What it keeps: every other field, such as the title, tags, dates, time, repeat rule, priority, estimate, time spent, note, subtasks and completion.

Links such as `[[List#^id]]` must keep pointing at one task, as for the next occurrence of a
repeating task. Completion is kept because the clipboard text is what gets pasted, also into a note,
and one text with two readings would be hard to explain.

<option id="copy-reset-to-open" outcome="rejected">

Paste copies as open tasks with open subtasks, as a next occurrence is: better for "do this again",
worse for moving finished work into a note. "Duplicate" does this instead, see
[[decisions#A duplicate is the same task, open again]].

</option>

- motivated_by:: [[decisions#Next occurrence as a new copy]]

## Clipboard events instead of key handlers

Cut, copy and paste are handled in the view's `cut`, `copy` and `paste` events, not as key presses
and not as commands with default hotkeys. Text fields and a text selection keep the browser's
behavior.

The events fire for Ctrl/Cmd+X, C and V and for the system's Edit menu, give the clipboard without a
permission, and leave fields alone by themselves. A command with the default hotkey Ctrl+C would
compete with copying in every editor.

[[packages/plugin/src/view/task/clipboard.ts#onClipboardEvent]] listens on the view's root and, for events aimed at the body, on the document while the view is the active tab. Menus and buttons use the asynchronous clipboard API through [[packages/plugin/src/view/task/clipboard.ts#copyToClipboard]] and [[packages/plugin/src/view/task/clipboard.ts#pasteFromClipboard]].

<option outcome="rejected">

Key handlers that call the asynchronous clipboard API: works, but can be refused and needs its own
rule for text fields and selections.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}

## Paste lands after the selected task

Pasted tasks go right after the selected task, in its card; with nothing selected, where "New task"
would add. The card sets what a drop on it sets. A paste never changes the sort mode.

"After the cursor" is what paste means everywhere, and it makes copy and paste in place a duplicate
right below the original. Taking the target from the selection needs no pointer, so it works from
the keyboard and from a phone's menu.

[[packages/plugin/src/view/task/clipboard.ts#pasteTarget]] reads the card from the selected row (`data-list`, `data-date`, `data-quad`) and [[packages/shared/task-store/src/store.ts#TaskStore#pasteTasks]] places the tasks.

<consequence kind="bad">

A drop lands before the row it is dropped on and a paste after the selected row.

</consequence>

<option outcome="rejected">

Paste into the card under the pointer: no selection needed, but useless from a menu and on phones.

</option>

- motivated_by:: [[constraints#Touch devices and small screens]]

## Paste entries get menu buttons on day cards and quadrants

Day cards, the days of "My month" and matrix quadrants get "Paste" in their header menu and, with
it, a `⋯` button. "Schedule" takes a paste too: the shown day, and the hour of the slot the selected
task is in. The user decided both on 2026-12-21.

Without the entry an empty day or quadrant could only be pasted into from the keyboard, and not at
all on a phone. With "Paste" the menu holds an entry that is no visible button, so the rule of
[[decisions#Menu button for every context menu]] asks for the `⋯` button.

<option outcome="rejected">

"Paste" in the right-click menu only: no new button, but against the rule that a menu must be
visible.

</option>

<option outcome="rejected">

No "Paste" on these headers: nothing new in the headers, but no way to paste into an empty card
without the keyboard.

</option>

<consequence kind="bad">

Every day card and quadrant header gets one more button.

</consequence>

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

## Select all in the menus of cards

The menu of every card with batch checkboxes offers "Select all", which turns batch mode on if needed. Cards without a menu got a `⋯` for it. The user decided this on 2026-12-30.

The checkbox in the header does the same but only exists in batch mode, so selecting a card took two steps in two places. Once all rows are selected the entry reads "Deselect all", like a second click on the checkbox. The sidebar's list menu has no such entry, because the list's rows may not be on screen. The timeline has no batch mode and so no entry.

All these menus use one order, with a separator between groups: add, paste, manage the card's rows, manage the list, delete. "Paste" is named "Paste tasks from clipboard", so that the menu says what it pastes.

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: primary}
- motivated_by:: [[task-lifecycle#Batch actions]] {weight: secondary}

<option outcome="rejected">

"Select all" only while batch mode is on: it would repeat the checkbox beside it.

</option>

<option outcome="rejected">

"Reset manual order" only in the menu, without its own button: the button also shows that a day has a manual order.

</option>

## Batch button wherever rows have checkboxes

"My month" and "Schedule" have the "Batch" button too, in the header, in the phone's `⋯` menu and as the command "Toggle batch mode". The user asked for it on 2026-12-30.

Both sections already kept batch mode when the user came from another section, but offered no way to start or end it. The timeline, "Memos", "Goals", "Statistics" and the history have no rows to select and stay without. In "Schedule" the rows under "All day / no time" have checkboxes, the events in the hour grid don't.

- motivated_by:: [[task-lifecycle#Batch actions]] {weight: primary}
- motivated_by:: [[decisions#Select all in the menus of cards]] {weight: secondary}

## Checkbox lines are pasted without a preview

Clipboard text in which every top-level line is a task line with a checkbox is added as it is. Any
other text creates nothing in this change and is left to the preview of the change for pasting many
tasks.

Lines with a checkbox are already tasks: the user wrote or copied them as such, and a paste is one
undo step. A list file also reads `- text` as a task, but in a note that is an ordinary bullet, so a
paste asks for the checkbox.

- motivated_by:: [[decisions#Read leniently, write canonically]]

## Only the user ends batch mode

Batch mode and its selection last until the user leaves them with the "Batch" button, the menu, the command or Escape; actions, drops, dialogs, the clipboard and layout switches keep them.

The user asked for it: applying the batch details threw away a selection that was often needed again, for example to reschedule tasks and then move them. Deleted tasks drop out of the selection; tasks the board no longer shows stay selected but are not counted or changed. This holds for drops on the sidebar too, whose target the board often does not show.

- motivated_by:: [[task-lifecycle#Batch actions]]

<option outcome="rejected">

Ending batch mode after each action, as before: right for a single action, but every further one meant selecting the same tasks again.

</option>

<option outcome="rejected">

Ending it after cut and copy only, because a click on a row then ticks it instead of choosing where to paste: a paste in batch mode goes after the row clicked last instead.

</option>

## A goal is a note in a goal folder

Every Markdown file in the goal folder is a goal; the file name is its name, and the period, state, target and unit are frontmatter properties. The rest of the note is the user's.

<option outcome="chosen">

A note per goal: it has room to write, Obsidian lists the tasks linked to it under "Backlinks", and renaming it can update the links.

</option>

<option outcome="rejected">

A tag convention (`#goal/ship-v2`): nowhere to keep the period and target, it mixes with the "Tags" group, and a rename means editing every task.

</option>

<option outcome="rejected">

One "Goals" file with a line per goal: no backlinks, no room to write, and renaming a goal breaks its links.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[data-model#Memo]] {weight: secondary}

## Goal links are wikilinks in an inline field

A task names a goal as `[goal::[[Ship v2]]]`. Obsidian sees a normal link, so backlinks, the graph and link updates on rename work without the plugin.

A plain-text value (`[goal::Ship v2]`) is still read and written back as a wikilink. One field may hold several comma-separated links, a Dataview list value; the plugin writes one field per goal. A line may name several goals, and subtasks can name goals of their own.

<option outcome="rejected">

A plain-text value only: shorter, but it is no link, so a rename would need the plugin to rewrite list files.

</option>

<option outcome="rejected">

One goal per task: simpler counting, but a task often serves two goals.

</option>

<consequence kind="bad">

Lines get longer, and a task counts once for every goal it names.

</consequence>

- motivated_by:: [[constraints#Inline field syntax]]
- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Read leniently, write canonically]]

## Emoji shorthands on by default

A new installation writes `⏫`, `🔺`, `📑`, `🎯`, `⛔`, `🔗` and `↪️` instead of fields such as `[important::yes]`. The user decided this on 2026-12-30.

Fields that got an emoji choice later (dates, time and repeat rule) start with their emoji too. Since [[decisions#Emoji or field is chosen per field]] the choice is saved per field.

<option outcome="rejected">

Turning the setting on in existing vaults too: it would override those who turned it off on purpose, and change the form of their lists with the next save.

</option>

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[constraints#Tasks plugin task format]]

## Emoji or field is chosen per field

Every field with an emoji has its own toggle on the page "Field names". It replaced the one setting for all of them; "Use emoji shorthands" now only switches all toggles. The user decided this on 2026-12-31.

- motivated_by:: [[decisions#Emoji shorthands on by default]]
- motivated_by:: [[decisions#Date fields are named as in Dataview]] {note: "dates got fields too, which not everyone who writes [important::yes] wants"}

The choices are saved as `emojiFields`, one true or false per field; missing ones are true. The old `emojiShorthands` is read only from the settings of Shixu, where false turns off the seven fields it applied to and leaves dates as emojis ([[packages/plugin/src/features/migration/shixu.ts]]). "Reset to defaults" restores names only.

<option outcome="rejected">

Converting `emojiShorthands` in the settings of Quiet Tasks itself: the plugin was not released yet, and the user wanted the old setting handled only in the move from Shixu.

</option>

## Date fields are named as in Dataview

`[created::…]`, `[start::…]`, `[scheduled::…]`, `[due::…]` and `[completion::…]` are the names Dataview gives the Tasks plugin's emojis; `repeat` and `cancelled` come from the Tasks plugin, and `time` is our own. The user decided this on 2026-12-31.

- motivated_by:: [[constraints#Tasks plugin task format]]
- motivated_by:: [[decisions#Read leniently, write canonically]]

`[scheduled::…]` is always the date and `[due::…]` always the deadline, whichever date emoji is selected. The names are the same in every language, unlike `important` and `重要`, because other plugins read them. If the emoji and the field of one attribute stand in one line, the emoji is read and the field stays in the title, like a second `📅`. A custom repeat rule that could not be read back from a field (it holds a `]`, for example) keeps `🔁`.

<option outcome="rejected">

Reading `[due::…]` as the date while `📅` is the date emoji, as Dataview maps `📅` to `due`: the same field would mean different things depending on a setting.

</option>

## Goal emoji shorthand 🎯

With the emoji of the goal field on, each goal link is written as `🎯[[Ship v2]]`; both forms are always read, like `⏫` and `[important::yes]`.

<option outcome="rejected">

`🏁`, the first choice: the Tasks plugin uses it for its "on completion" action (`🏁 delete`), so the same emoji would mean two things in one line.

</option>

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[constraints#Tasks plugin task format]]

## Goal link text is kept as read

The plugin writes a goal link as it read it, with a path or alias, and only generates link text, the text Obsidian generates for the note, for links it adds. Saving a list never rewrites links the user or Obsidian wrote.

- motivated_by:: [[constraints#Vault files change outside the plugin]]

## Every name in a goal note is a setting

The goal field, the six goal property names and the three state words (`active`, `reached`, `dropped`) are settings, with English and Chinese built-ins that are always read.

They work like the task field names and the word for "yes": their initial values follow the saved field names and are saved at once.

<option outcome="rejected">

Date properties (`reached: 2027-03-28`) instead of state words, and fixed English words.

</option>

- motivated_by:: [[decisions#Configurable field names]] {weight: primary}
- motivated_by:: [[decisions#Freeze defaults on first launch]]

## New goal creates the note right away

"New goal" in a goal input creates the goal note at once, also in the "New task" dialog, which may be cancelled afterwards, like "New list" in the list input.

- motivated_by:: [[decisions#New lists from the list input right away]]

## Goals and projects are different things in the interface

A project is one list the user finishes by emptying it; a goal is an outcome across lists with a period, shown only in "Goals" and as chips. A goal has no tasks of its own, and a project has no period.

- motivated_by:: [[goals#Goal]]

## Linked subtasks count toward goals

A subtask that names a goal itself is a work item of that goal; a subtask without a goal link stays a step of its parent and is not counted. If a task and its subtask name the same goal, both count.

<option outcome="rejected">

Ignoring the goal field on subtasks, or counting the parent once for a subtask's goal.

</option>

<consequence kind="bad">

"N of M tasks" counts a subtask and its parent as two items when both name the goal.

</consequence>

- -contradicts:: [[decisions#Count top-level tasks in statistics]] {reason: "an exception for goal progress only; sidebar counts, statistics and list progress still count top-level tasks"}

## Open repeating tasks stay out of the bar

Each completed occurrence of a repeating task counts as done, but the open next copy is not counted as open, which would keep the bar below 100% forever. The card lists it as a `↻` line.

- motivated_by:: [[decisions#Next occurrence as a new copy]]

## The target counts completed tasks

A goal with a target shows the number of completed work items against it; no number is stored in the note. A number updated by hand is proposed separately in the deferred change `2026-12-19-goal-measure-by-hand`.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## Nothing is written when a period ends

The plugin never changes a goal note on its own: an ended goal stays active until the user marks it reached or dropped, or extends it.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]
- motivated_by:: [[decisions#Settings never rewrite list files]] {note: "the same caution: no file changes without a user action"}

## Goal properties are edited in place and undone by snapshots

A changed goal property replaces its line in the note's frontmatter and a missing one is appended; other lines stay byte for byte. The undo step holds the note as it was.

- motivated_by:: [[decisions#List appearance in the frontmatter]]
- motivated_by:: [[decisions#Undo by file snapshots]]

## Rename goal makes sure the links follow

"Rename goal", or a changed name in "Edit goal", renames the note through Obsidian, which updates links when the user allows it. The plugin then rewrites goal fields that still name the old note.

Rename and delete are not undo steps.

"Edit goal" renames before it writes the other properties, so that the undo step for those holds the note under its new name.

- motivated_by:: [[constraints#Vault files change outside the plugin]]

## Neglect is measured from the last completion

A goal is neglected without an open work item, or when its last completed work item is older than the configured number of days. Without any completion, the days count from the start of its period, else from the note's creation time.

<consequence kind="risk">

A note's creation time can change when a vault is synced or copied; it is only the last fallback.

</consequence>

## The goal filter follows the tag filter

A task is shown if it names the filtered goal or has a subtask that names it; several goal filters must all match, like several tags, because a task can name several goals. A negative goal filter hides tasks that name the goal themselves.

<option outcome="rejected">

"Any of the goals", like list filters: a task is in one list but can have several goals, so goals behave like tags.

</option>

<consequence kind="risk">

A chip click that filters instead of opening the note may surprise users who expect a link; the tooltip says what it does, and the drawer pill opens the note.

</consequence>

- motivated_by:: [[view#Task row]]

## Goals have a search text of their own

The search box of "Goals" keeps its own text, like that of "Memos"; the query of the task boards is untouched while it is shown. Decided by the user.

A query for tasks (`tag:#work invoice`) says nothing about goal names and emptied the section, and a goal's name typed there filtered every board afterwards.

- motivated_by:: [[decisions#Goals and projects are different things in the interface]] {weight: secondary}

## The sidebar badge counts active goals

The entry "Goals" shows the number of active goals, like "Memos" counts memos.

<option outcome="rejected">

Counting neglected goals: it would read as an alarm, and it is empty when the neglected mark is turned off.

</option>

## The batch bar only adds a goal

"Goal" in the batch bar links the selected tasks to one goal; tasks that already name it are skipped. Goals are removed from many tasks in the batch details, not in the menu of the selection.

- motivated_by:: [[decisions#Undo by file snapshots]] {note: "one batch action is one undo step"}

## Batch details apply at once

The details of several tasks save nothing until "Apply", which makes all changes in one undo step; the details of one task save every field as it is left.

An edit of twenty tasks is worth a look before it happens, and one undo has to take all of it back. Fields the tasks differ in read "Mixed" and are left out of the edit unless touched, so nothing is overwritten by opening and applying the details. Entries of tags, goals, blockers and people are added or removed one by one for the same reason.

<option outcome="rejected">

Saving each field at once, as the details of one task do: every field would be an undo step and an entry of the activity log, and a slip would change all tasks at once.

</option>

<option outcome="rejected">

Showing the values of the first task: the user could not see that the others differ.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary, note: "one batch action is one undo step"}

## Batch details in the place of the drawer

The details of several tasks open where the details of one task do, as a panel over the right of the board, not as a dialog in the middle. The user asked for it on 2026-12-30.

The same fields should be in the same place however many tasks are edited. "Apply" makes the changes, closing the panel any other way drops them, the backdrop included; since a stray click is enough, a notice then leads back to them. Because a stray key could lose them, the board's keys do nothing while the panel is open, unlike with the drawer.

<option outcome="rejected">

Leaving the board usable beside the panel, so the selection could change under it: the drawer covers the board with its backdrop too, and entered changes would silently apply to other tasks than those named.

</option>

<option outcome="rejected">

Asking before the panel closes with changes: a question on every "Cancel", where a notice costs nothing when the changes are not wanted.

</option>

<option outcome="rejected">

A batch bar that works below the panel: its actions, "Delete" among them, would change the tasks under entered changes. The bar stays visible so the board doesn't jump, but dimmed and without effect; phones hide it, where it would take a sixth of the screen from the fields.

</option>

- motivated_by:: [[decisions#Batch details apply at once]] {note: "unsaved changes: the board's keys stay away"}

## A list names its goals in its frontmatter

A list links to goals with `goal: "[[Ship v2]]"`, or a YAML list of such links, in its file's frontmatter. Obsidian treats a quoted wikilink in a property as a link, so backlinks and renames work as for task lines.

The property is read and written whether or not "Store list appearance in frontmatter" is on; it is written only when the user links a list in its dialog. Its name is configurable and defaults to `goal` in every language, like `icon` and `color`.

<option outcome="rejected">

Storing the link in the settings like the list appearance: a rename of the goal would not reach it, and the list would lose its goal when the file moves to another vault.

</option>

- motivated_by:: [[decisions#One file per list]]
- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## A task counts for its list's goals and its own

A top-level task of a linked list is a work item of the list's goals and of the goals it names itself; a task naming a goal its list also names counts once. Subtasks of a linked list count only for goals they name themselves.

Rows show chips only for the goals in their own line: in the list's own board every row would carry the same chip, and elsewhere the list name is already shown.

<option outcome="rejected">

The task's own goals replace its list's goals.

</option>

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {note: "only top-level tasks inherit the list's goals"}

## Today panel as a second view type

The Today panel is its own Obsidian view type with its own small root component, registered beside the Quiet Tasks view; it is neither a second Quiet Tasks view nor a section of it.

It has no sidebar, search or filters, the sort mode is a shared setting, undo belongs to the store and details open in a dialog, so nothing that "One view with sections" keeps in one place is duplicated.

<option outcome="rejected">

The Quiet Tasks view dragged into a sidebar: the whole application in 300 pixels, and since only one exists it would leave the main tab.

</option>

<option outcome="rejected">

A second Quiet Tasks view locked to "My day": two contexts with their own filters, selection and Escape handling.

</option>

- motivated_by:: [[decisions#One view with sections]] {weight: primary}
- motivated_by:: [[view#Quiet Tasks view]]

## Row host instead of the view context

Task rows, the day rows, the task menu, the "Add task" line and the detail component take a narrow row host instead of the whole view context.

The host holds the store, the revision counter and the expanded-subtask sets, and answers a few questions (batch mode, may tags filter, may rows be dragged, is the shelf offered, where do details open). The view context extends it with today's behavior; the Today panel and the details dialog use it with batch mode, dragging and tag filters off. Rows cannot reach the section or the filters of a view that is not there, and lists embedded in notes can be a third host.

<option outcome="rejected">

A full view context for the panel with most fields unused: rows would keep reading the section and filters of a view that is not there.

</option>

<option outcome="rejected">

A separate, simpler row component for the panel: two rows to keep alike in content, menus and touch behavior.

</option>

- motivated_by:: [[decisions#Svelte components for the view]] {weight: primary}
- motivated_by:: [[decisions#Cheap setup per task row]] {note: "the host is passed by reference; no per-row setup is added"}

## The panel shows the day cards of My day

A card of the Today panel is computed by the same functions as the card of that day in "My day": tasks on a day, overdue tasks on today, shelved tasks left out, the day order, group headers and the progress bar.

The panel narrows by the chosen context, a saved mode, and not by the search and filters of a session of the main view. The status bar item counts with the same functions. The panel always hides completed tasks in its cards and keeps them behind the progress bar, and its day span and whether its done list is open are its own. The done list itself is one component for both (`DoneList.svelte`): slim lines, since a finished task only needs to be recognized, and its details, one click away, reopen it. It has the areas of [[decisions#Closed tasks show on their planned day and their completion day]].

<option outcome="rejected">

A flat list of today's tasks with its own sorting: simpler to draw, but a second definition of "today".

</option>

- motivated_by:: [[decisions#Counts follow the chosen context]]
- motivated_by:: [[decisions#Chosen context as a saved filter]]

## Details open in a dialog from the panel

A click on a row of the Today panel opens the detail component in an Obsidian modal, not in the main view and not inside the panel.

The panel exists to stay in the note, and a drawer inside a 300 pixel panel has no room for dates, subtasks and tags. The modal's scope claims Escape and Ctrl/Cmd+Enter as the view's scope does for the drawer, and closing the modal saves the pending edits first.

<option outcome="rejected">

Opening the task in the main view: it changes the main view's section and selection and leaves the note.

</option>

- motivated_by:: [[constraints#Obsidian keymap runs first]]
- motivated_by:: [[view#Detail drawer]]

## Title clicks wait for a double-click

A mouse click on a task's title opens the details only after 300 ms without a second click, since the details dialog or drawer would cover the row and take the second click of a double-click.

[[packages/plugin/src/view/task/titleClick.ts#openUnlessDoubleClick]] holds the one waiting click. Pressing the pointer elsewhere ends the wait at once, so the details open before the next click acts and never replace what it opened. The rest of the row does not wait, so there is always a fast way to the details. The pointer type of the press on the title, not `Platform.isMobile`, decides whether a click may be doubled: a tap opens the details at once, while a mouse connected to a phone can double-click. The setting `doubleClickEditsTitle` turns editing off per kind of device, and the wait with it.

- motivated_by:: [[decisions#Details open in a dialog from the panel]]
- motivated_by:: [[constraints#Touch devices and small screens]]

<option outcome="rejected">

Opening the details at the first click and closing them at the second: they flash up, and in the Today panel the second click lands on the dialog's backdrop, not on the title.

</option>

## Selecting without opening the details

A setting, off by default, makes a click on a task row only select the task; a double-click or Enter opens its details. The user asked for it on 2026-12-29.

The open drawer covers the board, so keys that act on the selected task, such as Tab, could hardly be used with it. A double-click on a title still edits it where that is on, the user's choice; elsewhere the title is like the rest of the row. The host keeps one selected task and whether its details show, so everything that opens a task by setting `selectedId` still does.

A selection without details is visible only as a row, so [[packages/plugin/src/view/context.svelte.ts#QxViewContext#targetId]] gives keys and commands no task that the board doesn't show.

- motivated_by:: [[decisions#Tab indents only when turned on]]

<option outcome="rejected">

The setting in the Today panel too: nothing there acts on a selected task, so a click would do nothing useful.

</option>

## Status bar item with a chosen click action

The plugin class owns one status bar item with today's count, the next timed task and the overdue count; a setting chooses whether a click opens the Today panel (the default) or "My day".

It redraws on the store's `update` and `day-change` events, on saved settings and on the plugin's minute timer. The focus timer will add an item of its own, so each has its own click.

<option outcome="rejected">

One shared item for the count and the focus timer: one click target for two things.

</option>

- motivated_by:: [[decisions#Day rollover in the plugin]] {note: "the lists are loaded and the day is tracked without a view"}

## Phone rules follow a class on the view

The phone rules of boards, task groups and the detail drawer apply on phone windows or when the view's container has the class set for a view at most 760 pixels wide.

The size observer of the header sets the class by the view's width alone, on the parent of `.qx-root`, and the `view-phone` mixin in `packages/plugin/src/styles/_breakpoints.scss` writes each rule for both cases. Dialogs are outside the view and keep the window's width; task rows follow their own width.

<option outcome="rejected">

A CSS size container on the view's root with container queries: size containment changes how fixed and absolutely positioned children (drawers, backdrops, popups) are placed.

</option>

- motivated_by:: [[decisions#Header and sidebar switch separately]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

## API as a facade of plain copies

The plugin API is a separate object with the documented functions, returning plain copies of tasks with readable field names; the task store stays internal.

The store mutates tasks in place, re-assigns ids when files are re-read and uses internal names (`due`, `" "`, `"x"`); a script that used it would break on any refactoring. Only what `docs/plugin-api.md` documents is promised, and `version` rises when a documented call changes.

<option id="document-store" outcome="rejected">

Documenting `plugin.store`: no new code, but it would freeze `TaskNode` and every public method of the store.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {note: "the API keeps no state of its own"}

## Scripts name goals, blockers and people like the interface

The API gives a goal by its name, a blocker by its `ref` and a person or link as written, and takes the same forms back; `update` checks blockers as the drawer's suggestions do and gives a blocker its block id in the same undo step.

A value read from one task can thus be set on another. Link texts depend on the file that holds them, so scripts never build them for goals and listed tasks.

- motivated_by:: [[decisions#API as a facade of plain copies]] {weight: primary}
- motivated_by:: [[decisions#Block ids only on blockers]] {weight: secondary}

<option id="raw-links" outcome="rejected">

The links of the file for all of them (`[[Work#^k3m9q2]]`): nothing to resolve, but a script would have to know block ids and vault paths, and write them itself for a task without one.

</option>

<option id="create-goals" outcome="rejected">

Creating a goal whose name is unknown: a typing mistake would leave a note behind. It is an error, as an unknown list is.

</option>

## Task references by block id or title

A script refers to a stored task by `<list>#^<block id>` when the task line has a block id and by `<list>#<title>` otherwise; ids are only valid until the next change event.

Ids are assigned when the files are read and change after outside edits, so they cannot be stored. A title reference needs nothing written but breaks on renaming; the block id form survives it. Functions that change a task refuse an ambiguous title, because completing or deleting the wrong task is worse than an error.

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}
- motivated_by:: [[constraints#Vault files change outside the plugin]]

## Block ids only on request

The plugin writes a block id (`^qx-` and six characters) into a task line only when a script calls `pin` for that task. The one other case is [[decisions#Block ids only on blockers]].

The rejected option of [[decisions#Task identity from content]], an id in every task line, stays rejected: ids appear only on lines a script or the user asked for, short and last on the line. A pin is an undo step, because undo restores file snapshots and would otherwise drop it.

<option id="title-only" outcome="rejected">

Title references only: nothing is ever written, but a stored reference breaks on the first rename.

</option>

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

## One coarse change event

The API has one event, `change`, without a payload, fired after any change of the tasks or lists from any source, once per change step.

After an outside edit the plugin re-reads whole files and cannot tell reliably which task changed, so per-task events would be wrong exactly when they matter. Scripts ask again for what they show.

<option id="per-task-events" outcome="rejected">

Events per task (added, changed, removed) with the task as payload: precise for changes made in the plugin, unreliable after outside edits.

</option>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

## Every API function returns a promise

Every function of the API except `on` returns a promise, also those that only read.

Obsidian loads plugins in no fixed order and reads the lists asynchronously, so a script may run before they are loaded; each function reads them first. One rule is easier to remember than a list of the calls that need `await`.

## One store for the view and the API

The view, the commands and the API work on the plugin's one task store and settings object, also after the plugin was disabled and enabled with the view open.

A view made by an earlier instance of the plugin would keep that instance's store, so changes through the API would not show and settings would differ. When the plugin loads, it rebuilds open Quiet Tasks views whose store is not its own ([[packages/plugin/src/main.ts#QxPlugin#adoptOpenViews]]). The API's default list is a setting, read from that object ([[decisions#One fixed list for tasks from outside]]).

- motivated_by:: [[decisions#API as a facade of plain copies]]

## Plugin API and query functions as two objects

Scripts reach the plugin API as `plugin.api` and the query language's functions as `plugin.queries`: two objects with their own rules, not one.

The plugin API promises a stable set of functions that return promises of plain task copies ([[decisions#API as a facade of plain copies]]); `queryTasks` of the query language is synchronous and returns the store's own tasks. Keeping them apart lets each keep its rules. The user chose this.

<option outcome="rejected">

One object: the query functions added to the plugin API, with `queryTasks` returning copies and `tasks()` taking a query text. One place to look, but the query language's functions would have to follow the plugin API's promises and versioning.

</option>

<option outcome="rejected">

The query functions under `plugin.api.query`: one entry point, but a second set of rules nested inside an object whose rules say otherwise.

</option>

- motivated_by:: [[decisions#API as a facade of plain copies]] {weight: primary}
- motivated_by:: [[decisions#Every API function returns a promise]]

## Calendar periods in statistics

"Statistics" shows a calendar week (Monday to Sunday), month, quarter or year that the user pages through, or a custom range, instead of a rolling window ending today.

The period is view state for the session ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#statsShownPeriod]]); the period helpers are in [[packages/shared/task-views/src/stats.ts#periodContaining]].

Specified in [[openspec:statistics-and-reports#Statistics period]].

- motivated_by:: [[view#Report]] {weight: primary}

<option outcome="rejected">

Rolling windows (last 7, 30, 90, 365 days), as the old 14/30-day chart: they always fill the chart, but cannot show a past period, and "the last 365 days" is no year a report can be named after.

</option>

<option outcome="rejected">

Saving the period in the settings: more persisted state for a choice that is one click away.

</option>

## Running periods compare the same days

A period that contains today is compared with the same number of days from the start of the period before; a past period with the whole period before, a custom range with as many days directly before it.

[[packages/shared/task-views/src/stats.ts#comparisonRange]] computes the range. No comparison is shown when nothing was completed before the period, since "+42" against nothing says nothing.

Specified in [[openspec:statistics-and-reports#Period summary]].

<option outcome="rejected">

Always comparing with the whole period before: every running period would look like a decline until its last day.

</option>

## One completion day for every figure

A completed task counts on its completion date, and on its date when it has none, in every figure and report; the "My month" heatmap ([[openspec:planning-boards#My month heatmap]]) and the monthly report already did so.

[[packages/shared/task-views/src/stats.ts#completionDay]] is the one rule. A date after today counts once that day is reached.

Specified in [[openspec:statistics-and-reports#Completion day]].

<option outcome="rejected">

Ignoring tasks without a completion date everywhere: strictly true, but they would vanish from "My month".

</option>

<option outcome="rejected">

Keeping both rules: a year's total would differ from the sum of its monthly reports.

</option>

<consequence kind="bad">

The date is the planned day, not the day the task was done; the cards, the streak and the daily and weekly reports now count such tasks.

</consequence>

## Repeating tasks count in statistics

The completed copies of repeating tasks count in every total, chart, streak, log and report; only the "Completed by" card has a switch "Include repeating tasks" that leaves them out of its tabs.

Specified in [[openspec:statistics-and-reports#Repeating tasks in the breakdowns]].

- motivated_by:: [[decisions#Next occurrence as a new copy]] {weight: primary}

<option outcome="rejected">

A switch for the whole section: it would contradict the reason the copies exist.

</option>

<option outcome="rejected">

No switch: a daily habit makes its tag and list the top entry and flattens the weekday bars.

</option>

## Charts without a library

Bars, the stacked quadrant bar and both year heatmap layouts are grids of HTML blocks styled in `packages/plugin/src/styles/_stats.scss`; the plugin bundles no chart library and draws no SVG.

Specified in [[openspec:statistics-and-reports#Trend chart]], [[openspec:statistics-and-reports#Year heatmap]].

<option outcome="rejected">

A chart library: bundle size and theming work for five charts made of rectangles.

</option>

<option outcome="rejected">

Hand-written SVG: no gain over CSS grids for rectangles, and text in SVG does not follow the theme's font sizes.

</option>

## Two year heatmap layouts

The year heatmap has a "Months" layout (a row per month, the default on every width) and a "Weeks" layout (a column per week) that scrolls sideways inside its card on a narrow screen.

Specified in [[openspec:statistics-and-reports#Year heatmap]].

- motivated_by:: [[constraints#Touch devices and small screens]]

<option outcome="rejected">

"Weeks" on desktop and "Months" on phones only: the user asked to choose.

</option>

## Shared filters apply to statistics

The tag, list and goal filters of the task boards also filter every figure of "Statistics", with the same pills; there is no second filter model for the statistics. The search text and the copied reports stay unfiltered.

The board passes [[packages/plugin/src/view/filters.ts#matchesFilters]] to [[packages/shared/task-views/src/stats.ts#computeStats]]; rows of the "Lists" and "Tags" tabs filter through [[packages/plugin/src/view/context.svelte.ts#QxViewContext#filterBy]], like the chips of task rows.

Specified in [[openspec:statistics-and-reports#Statistics filters]], [[openspec:statistics-and-reports#Filtering from the breakdowns]].

- motivated_by:: [[decisions#One view with sections]] {weight: primary}

<option outcome="rejected">

A selector inside "Statistics" with its own state: a filter set on a board would silently not apply to the statistics.

</option>

<consequence kind="bad">

A tag picked in the sidebar no longer jumps from "Statistics" to "All".

</consequence>

## Context rows choose the context

A row of the "Contexts" tab in "Completed by" chooses its context, exactly as its entry in "My contexts" does, instead of adding a filter for the statistics alone.

The rows count tasks with [[packages/shared/task-query/src/contextTags.ts#inContext]], so a task in two contexts counts in both, as a task with two tags does on "Tags". "Unassigned" comes last and accounts for the tasks in no context.

Specified in [[openspec:statistics-and-reports#Completed by contexts]].

- motivated_by:: [[decisions#Shared filters apply to statistics]] {weight: primary}
- motivated_by:: [[decisions#Counts follow the chosen context]]

<option outcome="rejected">

Rows without a click action: list and tag rows beside them narrow the figures, so context rows would look broken.

</option>

<option outcome="rejected">

Showing the tab without any context: its only row would be "Unassigned" with every task.

</option>

## Chart selections narrow the log only

A click on a bar, a heatmap day or a weekday row selects it for the completed log alone, shown as a removable pill in the log card and cleared when the period changes.

The selection is view state ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#setStatsPeriod]] clears it).

Specified in [[openspec:statistics-and-reports#Log selection]].

<option outcome="rejected">

Jumping to "My month" on the clicked day: it leaves the section and has no place for weeks or weekdays.

</option>

<option outcome="rejected">

A selection that also narrows "Completed by": one click would change three cards, and the period selector already does that job.

</option>

## Blockers as Obsidian block links

A blocker is addressed by its Obsidian block id, and the blocked task holds a link to it (`[[Work#^inv1]]`), not the Tasks plugin's `🆔`/`⛔` ids.

The link is a real Obsidian link: it can be clicked in the editor, Obsidian rewrites it when the file is renamed, it shows in the backlinks, and it names the file, so the blocker is found without an index of every id in the vault. Block ids are already kept on task lines, so no second kind of id is needed.

<option id="block-links" outcome="chosen">

A link to the blocker's block id, in a `[blockedBy::…]` field or after `⛔`.

</option>

<option id="tasks-plugin-ids" outcome="rejected">

The Tasks plugin's `🆔 id` on the blocker and `⛔ id` on the dependent: keeps its `is blocked` queries working, but adds an id next to the block id, is not a link, and needs a search of the whole vault to find a blocker outside the lists.

</option>

<option id="both-markers" outcome="rejected">

Writing both: two markers per line that can drift apart.

</option>

<consequence kind="bad">

The Tasks plugin does not see these dependencies; its own `⛔ abc123` stays in the title, untouched, for users of both plugins.

</consequence>

- -contradicts:: [[constraints#Tasks plugin task format]] {reason: "⛔ followed by a link is not the Tasks plugin's syntax; the constraint has the strength should and the user chose links knowingly"}
- motivated_by:: [[decisions#Plain Markdown as the only data store]]
- motivated_by:: [[constraints#Vault files change outside the plugin]] {note: "a rename must not break a dependency"}

## Two written forms of blockers

Both `[blockedBy::[[a]], [[b]]]` and `⛔[[a]] ⛔[[b]]` are read; the emoji choice of the field decides which one is written, as for important, urgent and shelved.

The field form is one field with all links; the emoji form repeats `⛔` per link, without a space. A `⛔` without a link stays in the title, so a line written for the Tasks plugin is not half read. Links are kept as written, path and alias included; only links the plugin creates get the shortest link text Obsidian resolves.

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Read leniently, write canonically]]

## Block ids only on blockers

A block id (`^` and six lowercase letters or digits, unique in the file) is written only when a task without one is picked as a blocker. No other line changes.

In-memory task identity stays as it is; this only narrows the rejection of ids in every line to the lines that need one to be linked.

- motivated_by:: [[decisions#Task identity from content]] {note: "refines it: ids in every line stay rejected as clutter"}

## Blocked state is derived

A task is blocked while at least one direct blocker is open. Nothing about the state is written, so a blocker completed in the editor, by another plugin or on another device unblocks without any write.

The links stay on the line after the blocker is done: reopening it blocks again, and the drawer shows the finished blocker struck through. Completed and failed blockers unblock, as in the Tasks plugin: a failed blocker will never be done. An unknown blocker (no block id, missing file or block, a block that is not a task) does not block, so stale links never lock tasks silently; the drawer names it "Not found". Circular blockers cannot be chosen in the dialog; written by hand they block each other and the drawer says "Circular". The index of blocked tasks is computed once per change of the lists or of a linked note ([[packages/shared/task-store/src/blockers/dependencies.ts#DependencyIndex]]).

<option outcome="rejected">

Keeping a task locked until an unknown link is removed: stale links would lock tasks without the user noticing.

</option>

- motivated_by:: [[constraints#Vault files change outside the plugin]]
- motivated_by:: [[decisions#Cheap setup per task row]] {note: "one index per change, not a lookup per row"}

## Blockers outside the lists from the metadata cache

For a link into a list, the blocker is the task with that block id in the store. For a link into any other note, the plugin asks Obsidian's metadata cache for the file, its block and the list item on that line with its task character.

The plugin neither reads nor indexes other notes for their state, and it follows the cache's `changed` event to update locks. Only the title of a linked task line is read once from the file, for the chips. There is no "now unblocked" notice for changes outside the plugin: the notice answers an action the user just took in Quiet Tasks. Open means a task character other than `x`, `X` or `-`, the same rule as in the lists.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

## Only top-level tasks are offered as blockers

The dialog offers open top-level tasks; subtasks can be blocked but are not offered as blockers.

A link to a subtask's block id written by hand is still honoured, like a link to any task line in another note: reading stays lenient and one rule covers lists and notes.

- motivated_by:: [[decisions#Read leniently, write canonically]]

## One rule for actionable tasks

Actionable means open, not blocked and not waiting. The quick filter, the matrix toggle and the total of the day progress bar use the same function ([[packages/shared/task-store/src/blockers/dependencies.ts#DependencyIndex#isActionable]]).

- motivated_by:: [[decisions#Cheap setup per task row]]

## The number of a day counts all open tasks

The badge of "My day" and the heading of today's card count every open task of the day, blocked and waiting ones included, without shelved and day-off tasks. The total of the progress bar leaves blocked and waiting tasks out.

The badge used to count actionable tasks only, so it showed a smaller number than the card it opens. A number next to a name says how much is in there, and blocked and waiting tasks are rows of the card; how much of the day is done is the question of the bar. "Schedule" follows the same idea: its badge counts the overdue tasks with a time it shows on today. All of them count the rows of [[packages/shared/task-views/src/today.ts#rowsOnDay]].

<option outcome="rejected">

Counting only actionable tasks in both places: the heading would show fewer tasks than the card lists.

</option>

- motivated_by:: [[decisions#One rule for actionable tasks]]

## Blocked and waiting tasks keep their date

Auto-postpone leaves blocked and waiting tasks on their date, like shelved tasks; they show as overdue on today. A task that could not be done does not collect "postponed" days for it.

<option outcome="rejected">

Moving the date without counting: a third behavior next to "postponed" and "left alone", for little gain.

</option>

<consequence kind="bad">

Once such a task is unblocked or answered while its date is in the past, the next auto-postpone adds all those days to its counter at once, as for a task taken off the shelf.

</consequence>

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {note: "refines it with two more exceptions"}
- motivated_by:: [[decisions#Shelving keeps the date]]

## Waiting is a field, not a status

Waiting carries who and since when, which a status box cannot hold, and it is independent of the status: a task can be in progress and waiting. So it is the fields `[waiting::…]` and `[since::…]`, always written as fields.

Two fields keep both values typed for Dataview (links and a date). Several people go into one field, separated by commas; the task stops waiting when the last is removed. "Since" is set when the first person is added and "Follow up" leaves it alone, so the age on the board is the time since the first request. A completed task keeps the fields as a record but is not waiting. A `since` field alone stays in the title, so a field of the user's own with that name is not taken.

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]]
- motivated_by:: [[decisions#Configurable field names]]

## A person is a note or a name

Entries name the same person when their links resolve to the same note or their names match without case, so `[[Alice]]`, `[[People/Alice|Al]]` and `alice` share a card. Nothing about people is stored outside the task lines.

A person's note lists their tasks through Obsidian's backlinks without any work here.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## Follow up sets a date and nothing else

"Follow up" gives a waiting task a date so it shows up on that day; it keeps the people and the since date and does not add to the postponed count, which sets it apart from "Move to tomorrow". "Answer received" removes both fields.

- motivated_by:: [[decisions#Waiting is a field, not a status]]

## Waiting for counts subtasks

"Waiting for" is a section under Tasks with one card per person, ordered by the oldest task; waiting subtasks are listed and counted too.

"Ask Bob for the numbers" is typically a step of a larger task, and it is the step that someone owes. Statistics and reports still count top-level tasks.

<option outcome="rejected">

A quick filter "Waiting" on the list boards: it could not group by person.

</option>

- -contradicts:: [[decisions#Count top-level tasks in statistics]] {reason: "the sidebar count of this one section includes subtasks, by design"}

## Waiting for follows the sort mode

The rows of a "Waiting for" card follow the sort button like the rows of every other card; the waiting time decides between equal tasks. The cards stay ordered by the longest waiting person.

The header offers the sort button and "Hide completed" here, and a click changed the other boards while this one stayed as it was. Completed tasks keep the name of the person as a record, so "Hide completed" has something to show; they come in the "Completed (n)" group of the list boards and don't count in the heading.

<option outcome="rejected">

Hiding both buttons on this board, as "Schedule" hides the sort button: the fixed order hides which of a person's tasks matter most, and what they have already answered could not be looked up.

</option>

- motivated_by:: [[decisions#Waiting is a field, not a status]]
- motivated_by:: [[decisions#Waiting for counts subtasks]]

## Time fields as inline fields

A task's planned length and spent time are the inline fields `[estimate::…]` and `[spent::…]`, written after `[order::N]` and before the completion date.

They have configurable names and the built-in Chinese names `预计` and `耗时`. The Tasks plugin has no emoji for a duration, and inline fields are what Quiet Tasks uses wherever it has none. `estimate` was chosen by the user over `duration` and `planned`; the name is fixed once files contain it.

<option outcome="rejected">

An end time on the `⏰` marker (`⏰ 09:00-10:00`) for the planned length: it only works for tasks with a time, and would be a second way to write what `estimate` says.

</option>

<consequence kind="bad">

A line that already has `[spent::…]` or `[estimate::…]` with a duration as title text is read as a time field from now on.

</consequence>

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: primary}
- motivated_by:: [[constraints#Inline field syntax]] {weight: secondary}
- motivated_by:: [[decisions#Configurable field names]] {weight: secondary}

## Durations stored as time

A duration is stored in whole minutes and written as `45m`, `2h` or `1h30m`; `90m`, `1.5h`, `1h 30m`, `1:30` and `90` are read and written canonically on the next save.

`3 pomodoros` is accepted in the drawer only and converted with the focus length of that moment. Dataview reads the written form as a duration, so `[spent::1h30m]` can be summed in its queries (checked against Dataview 0.5.70: `1:30` stays text and `90` a number, which Quiet Tasks reads but never writes).

<option outcome="rejected">

Storing the number of pomodoros: the focus length is a setting, so changing it would change what every stored estimate means, without rewriting a file.

</option>

- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]] {weight: secondary}

## Total on the task line, sessions in a focus log

The task line holds the total (`[spent::1h30m]`); each session is also appended as one line to a Markdown file, the focus log, which statistics per day, list and tag read.

The field answers "how long did this task take", the log "what did I focus on that day". A log line carries the date, start time, length, list, title and tags as text: it needs no task id, stays true when the task is renamed or deleted, and appended lines merge well in sync.

<option id="total-and-log" outcome="chosen">

Total on the line plus the log file.

</option>

<option id="total-only" outcome="rejected">

The total only: smallest, but a total has no dates, so a day's focused time could only be guessed from completion dates.

</option>

<option id="sessions-in-note" outcome="rejected">

One line per session in the task's note: the note is the user's text and is shown in the drawer, it would grow without limit, and statistics would have to read every note.

</option>

<consequence kind="bad">

Two sources: the total and the log can differ after either is edited by hand or a recording is undone. Neither is repaired from the other.

</consequence>

<consequence kind="risk">

Tags are written into the log as `[tags::a, b]`, without `#`, so that Obsidian's tag pane does not count every session as a use of the tag.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Task identity from content]] {weight: secondary, note: "log lines need no task id"}

## Spent time written once, after a fresh read

Nothing is written to the vault while a session runs. When it ends, the store reads the lists again, finds the task, adds the minutes to the value found there and saves, as one undo step.

The store writes whole files from memory. A session can end minutes after a phone is unlocked or Obsidian is started, before sync has delivered other devices' edits and before the 250 ms re-read has run; reading first keeps the window for overwriting such edits as short as for any click.

<option outcome="rejected">

Writing the running total every minute: the time would survive a crash, but each write is a sync event and a chance of a conflict, for a value that is only final at the end.

</option>

<consequence kind="bad">

Undoing the recording restores the task line but leaves the log line, see [[decisions#Undo by file snapshots]].

</consequence>

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Ignore own writes when syncing]] {weight: secondary}

## Running timer kept on the device

The running session is kept in Obsidian's per-vault local storage on the device (`App.saveLocalStorage`), not in `data.json` and not in the vault.

A timer belongs to the device it was started on. In `data.json` it would travel to other devices with the settings and could be overwritten there, and in the vault it would be a file written every time the timer is paused. This amends [[decisions#Plain Markdown as the only data store]]: the running timer is a third, transient kind of state.

<option outcome="rejected">

In `data.json`: the timer would show on other devices where plugin settings are synced, but the file is last-writer-wins.

</option>

- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: primary}

## Timer finds its task by content

The timer holds the task's in-memory id while Obsidian runs and follows the store's own changes; across a restart or an outside edit it finds the task by block id, else by list, title, date and created date.

A task it cannot find gets no time; the session goes to the focus log and a notice says so.

<option outcome="rejected">

Writing a block id onto the task when focus starts: exact, but it changes a line the user did not edit, which [[decisions#Task identity from content]] rules out.

</option>

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

## Timer owned by the plugin

The timer is a service of the plugin class. The view, the status bar item and the commands show and control it; closing the view changes nothing.

- motivated_by:: [[decisions#One view with sections]] {weight: primary, note: "the one view can be closed while a session runs"}

## One status bar item for Quiet Tasks

The timer shows in the status bar item that holds today's progress: while a session or break exists, the item shows the timer, and its click and context menu act on the timer.

<option outcome="rejected">

One item per feature: two Quiet Tasks items would compete for a narrow status bar.

</option>

## Always ask after a missed end

A countdown whose end was not announced at its time, and a stopwatch found running after a restart or a long suspension, record nothing until the user answers the "While you were away" dialog.

The timer counts a countdown's end as missed when it notices it more than a minute late, and a stopwatch as suspended when two ticks are more than five minutes apart.

<option outcome="rejected">

Crediting a missed countdown in full with a notice: one click less and at most one session of error, but time would be recorded that the user never saw. Rejected by the user.

</option>

- motivated_by:: [[constraints#No background execution on phones]] {weight: primary}

## Only the header chip ticks

Rows show a static marker for the focused task, and their times only change when a file is saved. The running time is drawn in the chip, the status bar item and the drawer of the focused task.

The view keeps the timer's state in two pieces of state: one bumped on changes (start, pause, stop), read by the rows, and the time of the last tick, read only by the chip and the drawer's focus controls.

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: primary}

## Time of subtasks rolls up

A subtask has its own time fields. Its parent's row shows the parent's spent time plus the subtasks', and its own estimate or else the sum of theirs.

Statistics count a subtask's session for its top-level task's list without counting another task.

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {weight: primary}

## A finished day is derived, not stored

Whether today is complete is computed from the task lists on every render; whether the check mark of "Day complete" was drawn is kept in the view's memory for the current date only.

The line is shown only for today: a past day's completeness cannot be derived, because with auto-postpone on, open tasks leave their day and every past day would look complete. The check mark is drawn when the day turns complete while "My day" is shown, not when the board opens on a complete day and not twice on one date; after a restart the line simply appears. See [[packages/plugin/src/view/boards/days.ts#dayCompleteCount]].

<option outcome="chosen">

Derive the line from the files, remember the drawn check mark in memory.

</option>

<option outcome="rejected">

Save "celebrated on 2026-12-21" in `data.json`: user history in the settings file, for no visible gain.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {note: "past days cannot be judged, so the line is only for today"}

## Day progress leaves out what cannot be finished today

The day progress bar's total leaves out failed tasks, blocked and waiting tasks and open multi-day tasks whose date is after the day, so the bar reads 100% once everything that can be done that day is done.

Counting them made a finished day impossible to show as full: one failed task or one running multi-day task kept the bar below 100%. Both stay visible as rows, and failed tasks stay in the bar's expandable list. "Day complete" uses the same counts ([[packages/shared/task-views/src/today.ts#dayCounts]]) but looks at the whole day: a blocked or waiting task that ends today keeps the day open, although the bar reads 100% ([[decisions#The number of a day counts all open tasks]]).

<option outcome="rejected">

Keep the old total and let the bar and "Day complete" disagree (`4/5` under "Day complete").

</option>

- motivated_by:: [[data-model#Task dates#Multi-day task]] {weight: primary}

## Streak rest as a rule over days

The streak skips rest days (chosen weekdays and days off) and, with "Allow one missed day a week", one further day without a completion per Monday-to-Sunday week. Nothing is stored: the same files and settings always give the same streak.

Walking back from today, a day counts when a top-level task was completed on it; today, rest days and the week's bridged day are skipped without being counted; any other day ends the streak. The walk stops at the earliest counting day, so it has no limit in days. [[packages/shared/task-views/src/stats.ts#streakFrom]] takes the counting rule as a parameter, so the goal streak of the daily goal uses it too.

<option outcome="chosen">

A rule over the completion dates and the settings.

</option>

<option outcome="rejected">

A "freeze" the user earns and spends: it needs stored state, turns rest into a currency and differs between devices until the settings sync.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}

## Days off as tagged tasks

A day off is marked by a dated top-level task with the day-off tag chosen in the settings, e.g. `- [ ] Vacation #off 🛫 2026-12-24 📅 2026-12-31`. The tag is empty by default, so nothing changes until the user names one.

Such a task is a marker, not work: it stays on its days, is not shown on today as overdue, is never moved by auto-postpone and does not count in a day's open number, the day progress, "Day complete" or the streak. The tag has no default per language, because [[decisions#Freeze defaults on first launch]] would freeze one into every vault, where it could match tasks tagged for another reason. See [[packages/shared/task-parser/src/taskDates.ts#isDayOffTask]].

<option outcome="chosen">

A tagged task line, visible and editable in the vault.

</option>

<option outcome="rejected">

Dates saved in `data.json`, set from a day's menu: easier to enter, but the user's history outside Markdown, lost with the settings file.

</option>

<option outcome="rejected">

A property in a note's frontmatter: no board shows it and no input writes it.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[constraints#Obsidian tag syntax]] {note: "the day-off tag must be a tag Obsidian recognizes"}

## Days off are not postponed days

When auto-postpone moves a task to today, it adds only the days from the task's date up to yesterday that are not days off. A task left open through a nine-day vacation comes back with one more postponed day, not ten.

Rest weekdays still count: a task that slips over a weekend was not done on a day the user had dated it for. Moving a task by hand keeps counting calendar days ([[data-model#Postponed counter]]). The counter therefore no longer always equals the calendar days overdue, but only for users who set a day-off tag. See [[packages/shared/task-parser/src/taskDates.ts#postponedDays]].

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: primary, note: "narrows what the counter counts"}
- motivated_by:: [[decisions#Days off as tagged tasks]]

## Daily goal as a number of completions

The daily goal is a number of top-level tasks completed on a day (1 to 10, off by default). It is the only kind of goal whose past can be read from the files: a day reached it when enough tasks carry its `✅` date.

The goal is a threshold, not a score: the ring closes at the goal and shows nothing beyond it, and the heatmap marker is the same for 5 and for 15 completions. Past days follow the goal as it is set now; no history of the setting is kept. The interface calls it "Daily goal" / "每日目标", so a later feature for goals that tasks link to needs another word.

<option outcome="chosen">

A number of completed top-level tasks per day.

</option>

<option outcome="rejected">

"Clear My day" or "all of today's important tasks": not derivable for past days, because auto-postpone moves open tasks to today; a history would have to be stored.

</option>

<option outcome="rejected">

Store the goal with its start date, so past days keep the goal they had: stored history for a rarely needed distinction.

</option>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {note: "why clearing the day cannot be a goal with a history"}
- motivated_by:: [[decisions#Count top-level tasks in statistics]] {note: "subtasks earn nothing toward the goal"}

## Proposed times are marked in the task line

"Fit my day" writes `⏰ HH:MM [proposed::yes]`: the mark tells the plugin a time is a proposal it may move, while a time without it is the user's appointment. The field name is configurable like the other flags and has no emoji form.

The mark lets "Re-fit" plan the time again, a date change remove it and the next occurrence of a repeating task leave it out ([[data-model#Task dates#Proposed time]]). Setting the time by hand removes it.

<option id="no-marker" outcome="rejected">

No mark: auto-postpone keeps times, so yesterday's unfinished 16:00 proposal would be a fixed 16:00 appointment today, and the plugin would fill the day with busy time it invented itself.

</option>

<option id="plan-in-settings" outcome="rejected">

Keeping the plan in the plugin's settings: it would be state outside the vault and would not follow the file to another device.

</option>

<consequence kind="risk">

Task lines gain a new field. It is written only on "Apply" and removed by the plugin when the time stops being a proposal; an older plugin version shows it as part of the title (see the README).

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]]
- motivated_by:: [[decisions#Next occurrence as a new copy]]
- motivated_by:: [[decisions#Configurable field names]] {weight: secondary}
- motivated_by:: [[constraints#Inline field syntax]]
- motivated_by:: [[constraints#Tasks plugin task format]]

## A proposed time belongs to its day

Whenever a task's date changes, a proposed time is removed with its mark. A drop on an hour slot sets a time of the user's choice, so it keeps that time and only drops the mark.

One rule covers auto-postpone, "Today", "Tomorrow", the drawer, drops on a day and batch rescheduling, all through [[packages/shared/task-store/src/tasks/edit.ts#dropProposedTime]].

For auto-postpone this happens outside the undo history, which is accepted because the user did not choose the time.

<option id="keep-time" outcome="rejected">

Keeping the time and letting only the mark decide: the task would sit at a time computed for another day's free gaps until the user presses the button again.

</option>

- motivated_by:: [[decisions#Proposed times are marked in the task line]] {weight: primary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]]
- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary}

## The sort mode steers the timetable

"Fit my day" takes the tasks in the order "All day / no time" lists them: with "Priority first" important and urgent first, with "Manual" the day's `[order::n]` order from "My day".

No new field or control says what comes first; the user already sets the manual order by dragging in "My day".

So "All day / no time" itself follows the day's manual order in "Manual", as the day cards do.

<option id="part-of-day-field" outcome="rejected">

A saved preference per task (`[part::morning]`): it needs a field, a drawer control and quick-add words for a wish that the preview's "Morning" and "Afternoon" already serve per day.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}

## First fit for the timetable

Each task, in order, takes the earliest start on a 5-minute step at which its whole length lies in one working period and free time. A task that fits nowhere is reported, not squeezed in or split.

The break is left after every block, fixed or proposed, before the next proposed block; a block may end exactly when a fixed task starts.

Blocks the user moved are placed first and keep their place. "Morning" and "Afternoon" mean the working periods that start before or from noon, each as a whole, so `09:00-12:30` is morning. [[packages/plugin/src/features/planning/planning.ts#placeTasks]] implements the rule.

<option id="best-fit" outcome="rejected">

Packing the day as full as possible (best fit): a tighter day, but the user cannot predict where a task lands, and the rule no longer fits in a tooltip.

</option>

How long a block is, and how long a fixed task is busy, follows [[decisions#Timetable lengths from the estimate]].

- motivated_by:: [[constraints#Touch devices and small screens]] {weight: secondary, note: "every move must also be a menu item, so the rule has to be predictable"}

## Timetable lengths from the estimate

"Fit my day" plans a task with the length "What now?" gives it: its remaining estimate. Only a task without an estimate gets the "Default task length in minutes".

Both features ask how much time a task still needs, so [[packages/shared/task-views/src/whatNow.ts#taskLength]] answers for both. An estimate that is used up counts as 5 minutes there and here: the task is still open, and the preview shows it.

A fixed task is busy for its whole estimate ([[packages/shared/task-views/src/whatNow.ts#plannedLength]]), counted from its own time. Time tracked during a two-hour meeting would otherwise shorten the meeting, and "Re-fit from now" would plan work into it.

A task longer than every working period is listed under "Did not fit", as whole tasks only are placed. Moving a block keeps its length.

<option id="default-when-used-up" outcome="rejected">

The default length for a task whose estimate is used up: a guess that can be longer than the whole estimate was, and another rule than in "What now?".

</option>

<option id="split-long-tasks" outcome="rejected">

Splitting a long task over several periods: a task has one time in its line, so the parts could not be saved.

</option>

- motivated_by:: [[decisions#Length only from the estimate]] {weight: primary}
- motivated_by:: [[decisions#First fit for the timetable]]
- motivated_by:: [[data-model#Time fields]]

## Blocked and waiting tasks are not planned

"Fit my day" leaves out tasks that are blocked by an open task or wait for someone, as auto-postpone does; a proposed time such a task already has is no busy time, and "Apply" removes it.

A block in the timetable says "work on this now", which a task that cannot be done yet does not allow. Asked for by the user. The same store test decides it in both places ([[packages/shared/task-store/src/store.ts#TaskStore#onHold]]).

<option id="place-anyway" outcome="rejected">

Placing them like any other task: the timetable would fill with work that has to wait, and the user would have to take each block out by hand.

</option>

- motivated_by:: [[decisions#Blocked and waiting tasks keep their date]] {weight: primary}
- motivated_by:: [[decisions#First fit for the timetable]]

## Timeline as the board layout of My day and My week

The day-and-hour timeline is the "Board" layout of "My day" and "My week", switched with the header's layout switch and saved per board, rather than a new section or a mode of "Schedule".

- motivated_by:: [[decisions#One view with sections]] {weight: primary}

The board shows exactly the days of the list layout, so ‹, ›, "Today" / "This week" and the day spans need no new controls. Each board has its own setting, so switching "All" to the kanban does not turn "My week" into a timeline.

<option outcome="chosen">

A layout of the two existing boards, sharing filters, undo, the drawer and the shelf.

</option>

<option outcome="rejected">

A "Day" / "Week" toggle on "Schedule": it changes the time range rather than the layout, and changes what ‹ and › do.

</option>

<option outcome="rejected">

A new sidebar section "Week timeline": one more section showing the same tasks.

</option>

## Chips in the timeline

The timeline shows tasks as compact chips (circle and title, events also the time) instead of task rows, and opens the details in the drawer.

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: primary}
- motivated_by:: [[decisions#First paint before all rows]] {weight: secondary}
- motivated_by:: [[decisions#Menu button for every context menu]] {weight: secondary, note: "chips, bars and events show a ⋯ button on hover or focus"}

A column can be 120 pixels wide, too narrow for meta information, subtasks and inline editing, and seven days of full rows would be the heaviest board.

<consequence kind="bad">

No selection checkboxes and no group headers: the board layout has no "Batch" and no "Groups", and shows no batch bar; batch mode goes on in the other views and in the list layout.

</consequence>

## Hour rows grow with their events

The timeline is one CSS grid whose hour rows grow to their fullest cell, so all days stay aligned and no event is hidden.

A busy hour makes its row tall for the whole week; accepted until tasks have durations, which will bring fixed-height hours with positioned blocks.

<option outcome="rejected" id="plus-n-popover">

Fixed-height hours with a "+n" popover: closer to what durations need, but hides tasks and adds a popover.

</option>

<consequence kind="good">

The sticky hour labels and headings work by CSS alone: the board scrolls both ways and has no padding of its own, since sticky cells keep a scroll container's padding free.

</consequence>

## Timeline drops move a multi-day task as a whole

A drop in the timeline goes through one store operation that sets date and time and moves a multi-day task's start date by the same number of days, in one undo step.

- motivated_by:: [[constraints#Tasks plugin task format]] {weight: secondary, note: "a task has a start time only, no duration"}

Dragged from a day of its range, a multi-day task moves by the days between the two columns, otherwise its date becomes the drop day. A drop within the task's own hour keeps the minutes, a drop on the strip removes the time, one on a day's heading keeps it, and only a new date counts for the postponed count. "Schedule" uses the same operation for its hours and for "All day / no time", so a multi-day task keeps its length and a shelved one leaves the shelf there as well. A drop on a day card of the list layout still changes only the date; aligning the two is left to the user.

<consequence kind="risk">

Two rescheduling behaviors for multi-day tasks, board and list layout.

</consequence>

## Deleted tasks in a Markdown file

Tasks deleted in the plugin are kept in one Markdown file, by default `deleted-tasks.md` in the plugin's own folder. A setting moves it, for example into the vault so that it syncs.

The default keeps deleted tasks out of search, the graph and other plugins' queries, and creates no file among the user's notes. The plugin folder now holds this file besides `data.json`, which amends [[decisions#Plain Markdown as the only data store]].

<option id="deleted-in-data-json" outcome="rejected">

`data.json`: every deletion would rewrite the settings file, and on synced vaults a stale device could overwrite settings.

</option>

<option id="deleted-in-database" outcome="rejected">

A per-device database (IndexedDB, localStorage): not readable and not portable.

</option>

<option id="deleted-in-task-folder" outcome="rejected">

A file in the task folder by default: it would appear among the user's notes and in sync history on every installation.

</option>

<consequence kind="bad">

The default file is per device under Obsidian Sync, is removed when the plugin is uninstalled and cannot be opened in Obsidian's editor. The setting's description says so.

</consequence>

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[constraints#Plugin folder is per device]]

## Deleted tasks kept verbatim

An entry holds the task's lines as the list file codec writes them, in a fenced `markdown` code block under a heading with the time and a `list::` line (and `parent::` for a subtask).

Restoring parses the block with the normal parser, so every field survives without a second format. Inside a code block the lines are no tasks for the Tasks plugin, Dataview or Obsidian's task counts when the file lies in the vault.

<option outcome="rejected">

Task lines with extra fields such as `[deleted::…]`: deleted open tasks would show up as open tasks in other plugins.

</option>

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: primary}
- motivated_by:: [[constraints#Inline field syntax]]

## History files read on demand

The deleted tasks file and the activity log are read through `app.vault.adapter` whenever their section is shown and right before each change, and written back whole; no copy stays in memory.

Edits by the user, another device or a sync tool are never overwritten by stale state, and the same code works for paths in hidden folders and in the vault. Writes to a file inside the task or memo folder are marked as the plugin's own. Code: [[packages/shared/task-store/src/history/file.ts#AdapterFile]].

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}
- motivated_by:: [[decisions#Ignore own writes when syncing]]

## Expired history entries removed with the next write

Entries older than the retention period are hidden at once, and dropped from the file only when the plugin writes it for another reason. Opening the view never writes a file.

- motivated_by:: [[decisions#List appearance in the frontmatter]] {note: "no file changes without a user action"}

## Undo changes the deleted tasks file by entry

The undo step of a deletion remembers the entries it added and removes them if they are still there; the undo step of a restore puts the entry back. List files are still restored by snapshot.

A snapshot of the whole deleted tasks file would bring back entries the user has since removed with "Delete forever" or "Empty".

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary}

## Restored tasks go to the end of their list

"Restore" appends the task to the top-level tasks of its list; a subtask goes under the first task titled like its parent. No position is stored.

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}
- motivated_by:: [[decisions#Text outside tasks stays in place]]

## Renames are followed, not rewritten

An entry of the activity log or the deleted tasks file keeps the name its list had. "Revert" and "Restore" find the list of today through the renames logged after the entry ([[packages/shared/task-store/src/history/renames.ts#followRenames]]).

The log is a record of what happened, and it already holds every rename, so no second record is needed. Going by the entry's position in the log, not only by names, tells apart a renamed list and a new one that took its old name: entries from before the rename mean the renamed list, later ones the new list. If the followed list is gone, a list with the logged name is the next best place: a restore can be undone, and a revert only touches a task that still has the logged title and value.

<option outcome="rejected">

Rewriting the list's name in both files when it is renamed: the log would no longer say what the user saw at the time, and files the user may have placed in the vault would change as a whole.

</option>

<option outcome="rejected">

An id for each list in its frontmatter: every list file would be written for it.

</option>

<consequence kind="bad">

Renames made outside the plugin, while the log is off, or older than its retention are not followed. "Revert" then finds no task, and "Restore" creates the list under its old name, as before.

</consequence>

- motivated_by:: [[decisions#Activity log as a Markdown file]] {weight: primary}

## Missing list created again on restore

If the list of a kept task is gone, "Restore" creates it as "New list" does and says so; "Restore to list" picks another list up front.

<option outcome="rejected">

Always asking for a list: it adds a dialog to the common case.

</option>

- motivated_by:: [[decisions#New lists from the list input right away]]

## Keeping before deleting

A task is added to the deleted tasks file first and removed from its list after. If the file cannot be written, the task is still deleted, with a warning, because undo covers it in the running session.

- motivated_by:: [[decisions#Optimistic saves with rollback]]

## Activity log as a Markdown file

The activity log is a Markdown file like the deleted tasks file: the same default folder, the same kind of path setting, read on demand, with expired days dropped on the next write.

A log is written far more often than the deleted tasks file, which makes `data.json` an even worse place for it.

- motivated_by:: [[decisions#Deleted tasks in a Markdown file]] {weight: primary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]]

## Log lines in fixed English words

Each entry is a list item with the time, an English word for the kind of change, the title in double quotes (or a number of tasks) and inline fields with the values before and after. The "Activity" section translates them.

Devices with different interface languages that share the file agree, switching the language leaves no old entries in another language, and the fields carry what "Revert" needs without a second, hidden record. Titles escape `"` and `\`, field values escape `]`.

<option outcome="rejected">

Localized sentences in the file: not parsable across languages.

</option>

<option outcome="rejected">

A sentence for people plus a JSON record for the plugin: two things to keep in step.

</option>

- motivated_by:: [[constraints#Inline field syntax]] {weight: primary}

## Log entries appended in time order

Days are level-2 headings, oldest first, and entries follow in the order of the changes. Appending merges best when two devices write the same file; the section reverses the order for display.

- motivated_by:: [[constraints#Vault files change outside the plugin]]

## Activity log next to the undo steps

Every store operation that pushes an undo step also logs its change after making it: the kind, the tasks and the values before and after.

An operation names the kind and the tasks in its call of [[packages/shared/task-store/src/store.ts#TaskStore#pushUndo]], which compares the tasks before and after the change and logs it. Operations that record more (a completion's next occurrence) log by hand. A test reads the store's source and fails when an operation does neither.

The undo step keeps that description, so that undoing it can be logged as "Undone: …". A run of keyboard moves shares one step: a change equal to the last one logged for it is not logged again, and the step keeps the first, which its label names. Auto-postpone, list operations, restoring, removing for good and "Revert" log directly.

The undo labels stay the translated phrases they were. The log's phrases for "Undone:" and "Reverted:" are built from the logged kind with the same translations ([[packages/shared/task-store/src/history/describe.ts#phraseOf]]).

<option outcome="rejected">

Deriving the undo label from the structured description: it would have changed every existing label for no gain to the user.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]]

## Revert as guarded inverse operations

"Revert" sets back three kinds of change after a restart: a date (with the postponed count), a status and a list. A task is touched only when its list, from the entry, holds a task with the logged title that still has the value the change gave it.

Undo still restores file snapshots; "Revert" is a separate, smaller feature, because snapshots cannot safely be kept across restarts (deferred change `persistent-undo`). Code: [[packages/shared/task-store/src/store.ts#TaskStore#revertEntry]].

<option outcome="rejected">

Reverting every kind of entry: edits and reorders have no safe inverse once the file has changed.

</option>

<consequence kind="bad">

A task that was renamed or moved since cannot be reverted, and with two tasks of the same title in a list the first matching one is taken.

</consequence>

- -contradicts:: [[decisions#Undo by file snapshots]] {reason: "Revert is a narrow inverse operation, which that decision rejected for undo"}
- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

## Revert offered by kind

Whether an entry offers "Revert" depends on its kind and fields only ([[packages/shared/task-store/src/history/describe.ts#revertKind]]); the lists are checked when it is clicked, and the notice says how many tasks could not be reverted.

Checking every visible entry against the lists on each render would cost time for no gain.

- motivated_by:: [[decisions#Revert as guarded inverse operations]]

## Completing a repeating task is not revertible

Completing a repeating task that got its next occurrence is logged with a `next::` field and offers no "Revert"; in a batch such tasks are skipped.

Reverting would have to find and delete the copy.

- motivated_by:: [[decisions#Next occurrence as a new copy]] {weight: primary}

## Reverting auto-postpone turns it off

"Revert" on an auto-postpone entry first asks to turn off "Move overdue tasks to today", and does so before reverting.

With the setting on, the reverted tasks are overdue and would be postponed again the next time the view opens.

<option outcome="rejected">

Remembering reverted tasks so auto-postpone skips them: hidden per-task state that a task line cannot express.

</option>

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: primary}

## The log never blocks a change

A change does not wait for the log and succeeds when the log cannot be written; the first failed write of a session shows a notice.

- motivated_by:: [[decisions#Optimistic saves with rollback]]

## Date chips chosen per dialog

Which date chips "New task" and the task details show is chosen for each of the two, from every chip that existed in either. By default each shows what it always showed.

A new task is mostly planned for the coming days, while an open task is mostly put off, so one row does not fit both; which dates are used most differs from person to person.

<option outcome="chosen">

Two settings over one set of chips in a fixed order, "No date" (in the details "Clear") among them.

</option>

<option outcome="rejected">

The same chips in both dialogs: one of the two would lose chips people use, or both would show eight.

</option>

## Deadline as a second date with its own emoji

A task may carry a deadline (`🗓️`, Dataview's shorthand for `due`) next to its date (`📅` or `⏳` by "Date emoji"), which stays the day the task is planned for. No existing line changes its meaning.

- motivated_by:: [[decisions#Tasks plugin emoji syntax with inline fields]] {weight: primary}
- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: secondary}

The date keeps moving with auto-postpone and every reschedule, so a real deadline needs a place that does not. Dataview reads `🗓` with and without the variation selector, so the plugin writes `🗓️` and reads both. In the model the existing field keeps its name (`due` is the date) and the new one is `deadline` ([[packages/shared/task-parser/src/model.ts#TaskNode]]).

<option outcome="chosen">

`🗓️` for the deadline, the date unchanged.

</option>

<option outcome="rejected">

`📅` always the deadline and `⏳` always the day, as in the Tasks plugin: every file written with the default setting would stop being auto-postponed.

</option>

<option outcome="rejected">

A deadline only when both `⏳` and `📅` are on a line: a lone `📅` stays ambiguous, and a deadline without a day cannot be written.

</option>

<option outcome="rejected">

An inline field `[deadline::…]`: no other task tool reads it as a due date.

</option>

## Today and Overdue are separate filters

The filter "Today" shows the tasks planned for today and "Overdue" those whose date or deadline has passed, in the list boards and the matrix alike. Decided by the user.

The matrix's "Today" used to include overdue tasks and the list boards' did not. The boards of a day keep showing overdue tasks on today, where they are work to be done; a filter answers what is planned. "Postponed" stays as it is, since it also finds tasks that were moved and are not late.

- motivated_by:: [[data-model#Task dates#Overdue task]] {weight: primary}

<option id="today-with-overdue" outcome="rejected">

"Today" with overdue tasks in both: one click for the day's work, but no way to see only what is planned for today.

</option>

## The planned date is called Date

Every text calls the day a task is planned for "Date" (zh "日期"); "due" and "截止" always mean the deadline. The file format, frontmatter names, the API and the code keep `due` for the date.

- motivated_by:: [[decisions#Deadline as a second date with its own emoji]]

With a deadline next to the date, "Due date" on the date and "Due Fri" on the deadline used one word for two things. Names that are written to files or used by scripts stay, since renaming them would break both.

<option outcome="chosen">

"Date" and "Deadline", also in the names of the date emojis ("📅 Date").

</option>

<option outcome="rejected">

"Due date" for the date and another word for the deadline: most people read "due" as the day something must be done by, which is the deadline.

</option>

## The date follows the date emoji next to a deadline

A task with both dates writes its date with the selected emoji, `📅 2026-12-08 🗓️ 2026-12-11` by default, rather than switching the date to `⏳` whenever a deadline is present.

- -contradicts:: [[constraints#Tasks plugin task format]] {reason: "with 📅 selected the Tasks plugin sees two due dates, shows the date and drops the deadline when it rewrites the task; the Date emoji description recommends ⏳"}

One emoji means one thing in a vault, whatever else the line holds. The cost is the exception recorded under [[constraints#Tasks plugin task format]].

<option outcome="chosen">

The selected emoji for the date, always.

</option>

<option outcome="rejected">

`⏳` for the date of every task with a deadline: the same setting would write two different emojis for the date.

</option>

## Due emoji beside the scheduled emoji is the deadline

With `⏳` selected, a `📅` date next to a `⏳` date on a line without `🗓️` is read as the deadline and written back as `🗓️`, because the Tasks plugin rewrites `🗓️` as `📅` when it edits a task.

- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: primary}

With `📅` selected nothing changes: the other emoji stays in the title. The opposite reading, the same rule for both settings, is the deferred change `no-due-emoji-as-deadline`.

<option outcome="chosen">

`📅` beside `⏳` as the deadline, only with `⏳` selected.

</option>

<option outcome="rejected">

Keep the `📅` in the title, as before: a deadline edited in the Tasks plugin would turn into title text.

</option>

## Deadline-only tasks sit on their deadline

A task with a deadline and neither a date nor a start date is placed, sorted, filtered and counted by its deadline, and is not unscheduled.

It is not auto-postponed; once its deadline has passed it shows on today. Moving it to a day gives it a date and keeps the deadline.

- motivated_by:: [[data-model#Data model#Task dates#Overdue task]] {weight: primary}

One helper says which day a task is planned by, [[packages/shared/task-parser/src/taskDates.ts#planDate]]; the boards, sorts, filters, counts and reports use it in place of the date. The sidebar count of "Unscheduled" and the matrix's "No date" leave these tasks out whatever the board's toggle says, so a count never depends on a view preference.

<option outcome="chosen">

On the day of the deadline, with "Show deadline-only tasks" in "Unscheduled".

</option>

<option outcome="rejected">

Only in "Unscheduled": they would be invisible on the planning boards until planned.

</option>

<option outcome="rejected">

Let a move change the deadline of a deadline-only task: a drag could then change a real deadline.

</option>

## Completed tasks without a date sit on their completion date

A completed or failed task with neither a date, a start date nor a deadline is placed, sorted and filtered by its completion date. The maintainer asked for this on 2026-12-24.

Only "My month" and the figures showed such tasks on that day before; "My day", "My week", "Schedule", the Today panel and the filters for a day left out work done without a plan. A task with one of these dates keeps its place. The rule is in [[packages/shared/task-parser/src/taskDates.ts#undatedCompletionDay]], used by `planDate` and `taskCoversDate`, so every board, filter and count follows it, "Day complete" and the progress bar included.

The task is still unscheduled: "Unscheduled", the matrix's "No date" and `date:none` ask which dates a task has, not which day it is on. Dropping it on another day changes the completion date alone ([[packages/shared/task-store/src/tasks/edit.ts#dropOnDate]]), as a date would invent a plan it never had.

- motivated_by:: [[decisions#One completion day for every figure]] {weight: primary}
- motivated_by:: [[decisions#Deadline-only tasks sit on their deadline]] {weight: secondary, note: "the same fallback, one step further"}
- motivated_by:: [[decisions#A completed task dropped on a day is completed that day]] {weight: secondary, note: "a drop changes the completion date"}

<option outcome="rejected">

Showing every completed task on its completion date alone: tasks with a date would leave the day they were planned for. They are on both days since [[decisions#Closed tasks show on their planned day and their completion day]].

</option>

## Closed tasks show on their planned day and their completion day

A completed or failed task is on every day it was planned for and on the day it was closed. The maintainer asked for this on 2026-12-25, so that an overdue task completed today is among today's completed tasks.

Two requirements give the rule: what was done on a day is visible on that day, and what was planned for a day is visible on that day. [[packages/shared/task-parser/src/taskDates.ts#isOnDate]] states it, and `rowsOnDay` applies it, so every board, the Today panel, the status bar and external apps agree. Showing a task twice is only clear if each place says why it is there, hence the areas of [[packages/shared/task-views/src/today.ts#doneAreas]] the icons of tasks closed on another day than planned, and the tooltips of both. A tooltip is the `aria-label` ([[decisions#Tooltips from aria-label]]), so a circle with one keeps "Reopen" as its `aria-description`, and a heading is named by its text through `aria-labelledby`.

The filters for a day, the matrix and the API keep asking for the planned day ([[packages/shared/task-parser/src/taskDates.ts#taskCoversDate]]): `completed:` already asks for the other one. Statistics, the heatmap and the badges of "My month" count a task once, on its completion day.

- motivated_by:: [[decisions#One completion day for every figure]] {weight: secondary, note: "figures still count a task once"}
- motivated_by:: [[decisions#Completed tasks without a date sit on their completion date]] {weight: secondary, note: "the same for tasks with a plan"}

<option outcome="chosen">

Both days, with the completed tasks of a day in three areas: planned earlier, of the day, completed on another day.

</option>

<option outcome="rejected">

Only the completion date: every task is in one place, but a past day no longer shows what was planned for it.

</option>

<option outcome="rejected">

Both days in one list with a mark and a date on each row: shorter, but the reader has to work out per row why it is there.

</option>

<option outcome="rejected">

Only adding late completions to today: they would leave the day again at midnight, and past days would follow another rule than today.

</option>

<option outcome="rejected">

Moving the date to the completion date on completing: one place without a new rule, but the plan is lost from the file.

</option>

## Deadline shown as a row mark only

The deadline appears as a mark in the task's row ("Due Fri", "Overdue 3 days"), highlighted a settable number of days before it; the task appears once, on its date, with no second entry on the deadline's day.

The warning period is "Warn N days before deadline" (2 days, 0 turns it off). A date after the deadline is highlighted too, since the plan already misses it. [[packages/plugin/src/view/task/row.ts#deadlineMark]] computes the mark.

<option outcome="chosen">

A mark in the row.

</option>

<option outcome="deferred">

A marker on the deadline's day in the planning boards.

</option>

## Repeats keep the distance to the deadline

The next occurrence moves the date by the repeat rule and puts the deadline as many days from it as on the completed task; a deadline-only task repeats from its deadline and stays deadline-only.

- motivated_by:: [[decisions#Next occurrence as a new copy]] {weight: primary}

The distance is taken from the completed task's date, so a task postponed before completion gets its next deadline counted from the date it was done on. Richer repeat rules may later choose which date a rule counts from.

## Quick-add deadline keywords only next to a date

Quick add reads `due`, `by`, `deadline`; `截止`, `前`, `之前`; `bis`, `fällig (am)`, `frist` as a deadline only when a date directly follows the keyword (or, for `截止`, `前`, `之前`, directly precedes it).

Elsewhere the word stays in the title, so `Stand by the door` keeps its `by`.

The keyword's neighbor counts as a date only when the whole text is a date in a form quick add already knows, with nothing else in it ([[packages/shared/task-parser/src/quickAdd/quickAdd.ts#takeDeadline]]); the rest of the text is parsed as before, so one text may give both a date and a deadline. A time belongs to the task.

## Tab goes round inside the details

While the details of a task are open, Tab stays among their controls. They cover the board, so focus moving to the sidebar behind them would act on something the user cannot see.

Only the two ends are handled ([[packages/plugin/src/view/task/keepTab.ts#keepTab]]). Between them the browser moves the focus, because Tab also goes through the parts of a date field, which a plugin cannot see.

<option outcome="rejected">

`inert` on everything behind the drawer: after the last control, Tab would still leave the view for Obsidian's own controls.

</option>

## Quick-add fields by keyword or written form

Quick add reads an estimate, people, blockers and links after a keyword (`est 2h`, `waiting for Alice`) and in the form of a task line (`[estimate::2h]`), which works in every language setting. The "New task" dialog gets no inputs for them.

- motivated_by:: [[decisions#Links are opaque to quick add and tags]] {weight: secondary}

The keyword counts only next to a value of the right kind, as with deadlines: a duration with its unit, a link, or a name. A plain name counts only at the end of the text, because `Waiting for Bob to reply` is a title. Links need the colon of `link:`, since "link" and `[[Note]]` often stand next to each other in a title.

German takes plain names by the same rule as English, one or more words with a capital letter. Every German noun has one, which is why German took only wikilinks at first; the user decided on 2026-12-30 that it takes names too, except for a list of excluded words.

The list in [[packages/shared/task-parser/src/quickAdd/quickFields.ts]] has common things to wait for (`Antwort`, `Freigabe`, `Lieferung`). Most count as endings, so that compounds like `Baugenehmigung` are covered; words that end a name (`mail` in "Ismail") count only as whole words. One such word keeps the whole phrase in the title. A noun missing from the list becomes a person, which the preview shows, and a click on its chip keeps the words in the title. `[[Antwort]]` always counts.

A blocker is typed by the title of the other task ([[packages/shared/task-store/src/blockers/blockerByTitle.ts#findBlockerByTitle]]), since nobody knows block ids by heart. Part of a title counts only if one task has it, so a wrong task never blocks silently; the preview shows which task was found.

<option outcome="rejected">

More fields in the "New task" dialog: it stays small, and the details have inputs for all of them.

</option>

<option outcome="rejected">

Only wikilinks in German: no noun is taken for a person, but `wartet auf Anna` silently stays in the title although the same works in English and Chinese.

</option>

## Quick add in an edited title reads its end

A title edited in its row is read with quick add, but only `#tags` count anywhere: dates, priority and the other keywords count after the last word kept from the old title. Decided by the user on 2026-12-29.

- motivated_by:: [[decisions#Quick-add fields by keyword or written form]] {weight: secondary}

An old title can hold a keyword on purpose (`Plan today panel`), and fixing a typo next to it must not date the task. A tag has a `#`, so it is never typed by accident. The kept words are the longest common subsequence of both titles ([[packages/shared/task-parser/src/quickAdd/titleEdit.ts#parseTitleEdit]]); a title that keeps no word is a new one and is read as a whole. The preview below the field shows what counts before it is saved.

A corrected last word counts as new text, so `Review mondy` changed to `Review monday` dates the task.

<option outcome="rejected">

Read the whole title as for a new task: every edit of a title with a keyword in it would change the task's date or priority.

</option>

<option outcome="rejected">

Read all new words wherever they are: one rule for tags and keywords, but a word put into the middle of a sentence is rarely meant as a keyword.

</option>

## Preview chips switched off keep their words

A click on a chip of the quick-add preview switches it off, and the words it was read from stay in the title. Decided by the user on 2026-12-29.

- motivated_by:: [[decisions#Quick add in an edited title reads its end]] {weight: secondary}

A chip is switched off mostly because a word was read that was meant as text. What is off is remembered by kind (any date) or, for tags, blockers and links, by value, until the task is saved ([[packages/shared/task-parser/src/quickAdd/parts.ts#withoutParts]]). The text is still read as if nothing was off, and [[packages/shared/task-parser/src/quickAdd/parts.ts#Cuts]] puts the words back, so that switching one chip never changes the others.

A `#tag` or `[estimate::2h]` left in a title would be read as an attribute again with the next load of the file, so only the word or value stays (`phone`, `2h`).

<option outcome="rejected">

Drop the words with the chip: the typed text would vanish without any effect.

</option>

<option outcome="rejected">

Remember the exact value only: changing `tomorrow` to `friday` would switch the date on again.

</option>

## Links are opaque to quick add and tags

Quick add parses only the text around wikilinks, Markdown links and addresses. A keyword inside a link is part of the note's name or of the link's text, and taking it out would point the link at another note.

- motivated_by:: [[constraints#Wikilink target syntax]] {weight: secondary}

Links are hidden from the parser before it runs ([[packages/shared/task-parser/src/text/links.ts#maskLinks]]) instead of each pattern avoiding them, so a new keyword or format cannot reach into a link. The character that stands for a link is not whitespace and cannot be in a tag, so words next to a link are recognized as they are next to a `[`.

Reading a task line hides what is inside links too, before any attribute is read ([[packages/shared/task-parser/src/text/links.ts#hideInLinks]]). Otherwise a link like `[[Note #Heading]]` or `[[Plan 📅 2026-12-03]]` would survive quick add and break when the file is read again.

There a link keeps its form, such as `[[…]]`, because it can be the value of a field or an emoji (`🎯[[Ship v2]]`). A Markdown link that can't be such a value becomes a pair of brackets. Quick add reads the written fields of a task line the same way ([[packages/shared/task-parser/src/format/taskLine.ts#takeWrittenFields]]).

An incomplete link, such as an unclosed `[[`, is ordinary text.

## Unread inline fields are opaque

A field `[name::value]` that Quiet Tasks does not read belongs to the user or another plugin: it stays in the title as written, and nothing is read from inside it. Taking a `⏰ 09:00` out of it would change the user's file on the next save.

- motivated_by:: [[constraints#Inline field syntax]] {weight: primary}

[[packages/shared/task-parser/src/text/fields.ts#maskFields]] hides fields behind placeholders before the parsers run, as links are hidden ([[decisions#Links are opaque to quick add and tags]]). A placeholder is still a pair of brackets, so text next to a field is read as it was next to the field itself: a custom repeat rule, a tag or an address ends there.

- **Task lines** hide only the fields that are not read: an unknown name, or a value the field does not accept ([[packages/shared/task-parser/src/format/taskLine.ts#isReadField]]). Known fields stay visible to the code that reads them.
- **Quick add** reads the fields of an estimate, people, blockers and links ([[decisions#Quick-add fields by keyword or written form]]) and hides all others, known ones too. The file is read back with the known ones.

Brackets in a value count in pairs, as in Dataview, so a value may hold wikilinks. A field inside another field belongs to the outer one. A field without its closing bracket is ordinary text.

## Placeholders are kept beside the values

A template placeholder `{{…}}` read as the value of an attribute is stored in the task's `placeholders`, by attribute, while the attribute itself stays unset. Only using a template fills placeholders in.

- motivated_by:: [[decisions#Read leniently, write canonically]]

<option outcome="chosen">

A map beside the typed values. Dates, times and numbers stay valid everywhere, so sorting, calendars and repeats need no checks, and such a task behaves like one without the attribute.

</option>

<option outcome="rejected">

The placeholder in the attribute itself, e.g. `{{time+5m}}` as the task's time. Every comparison and calculation with dates and times would have to expect it, and flags and numbers could not hold it.

</option>

Placeholders are hidden from the parsers before links and fields ([[packages/shared/task-parser/src/text/placeholders.ts#maskPlaceholders]]), as they may hold brackets of any kind. Only a placeholder that is the whole value counts; `⏰ {{hour}}:30` stays in the title.

A save forgets the placeholder of an attribute that has a value ([[packages/shared/task-parser/src/text/placeholders.ts#settlePlaceholders]]), so it does not come back when the value is removed. Quick add only leaves placeholders alone: like fields, they are read from the written line.

## Template expressions in their own package

The package `packages/shared/expression-parser/` reads and evaluates the text inside a placeholder `{{…}}`. The syntax tree, the parser and the evaluator are in separate folders, and it knows nothing about tasks or Obsidian. Asked for by the user.

- motivated_by:: [[decisions#Placeholders are kept beside the values]] {weight: primary}
- motivated_by:: [[decisions#One pnpm workspace for all packages]] {weight: secondary}

Evaluation is pure. An expression sees its surroundings only through the accessor `fields.get(name)`, so even the current date has to be passed as a field, and the first day of the week as an option. The same input always gives the same value.

It is not built on the search query's parser: a query is a list of words and operators where nearly any text is valid, while an expression has precedence, types and units, and most wrong texts deserve a message.

Dates, times and durations are `Temporal` values. Engines without `Temporal`, which include most phones, get it from `temporal-polyfill`, which uses the engine's own where there is one.

<option id="expressions-with-date" outcome="rejected">

JavaScript's `Date`: it has no type for a date without a time, a time without a date or a duration, and none with a time zone of its own, which the rules for subtracting dates need.

</option>

## Formats are written by the caller

The format after an expression, as in `date:D MMM`, is read by the expression package but written by a function that the caller passes. The plugin passes Obsidian's Moment.js.

- motivated_by:: [[decisions#Template expressions in their own package]] {weight: primary}

So formats and the names of months match Obsidian's Templates plugin, and the package neither bundles a date library for them nor reads the language from its environment.

A time in the format of a date is refused instead of written with some day ([[packages/shared/expression-parser/src/eval/format.ts#applyFormat]]). The package does not know the format's letters, so it writes the time on two different days and compares.

## Durations in expressions have two parts

A duration in a template expression is an exact number of months plus an exact length of time, with a week of 7 and a day of 24 hours. Whatever would need the length of a month is refused with a message.

- motivated_by:: [[decisions#Template expressions in their own package]] {weight: primary}

So `1y / 1M` is 12 and `7d = 1w`, but `1M - 1d` and `1M / 2` have no value. Two durations are ordered only when the order holds for any months they may fall into: `1M > 27d` is true, `1M < 30d` is refused. Fractions are calculated exactly, so `0.1h` is 6 minutes ([[packages/shared/expression-parser/src/eval/duration.ts]]).

<option id="average-month" outcome="rejected">

Count a month as 30 or 30.44 days: every calculation would have a value, but `date + 1M / 2` would land on a day nobody expects.

</option>

## What now as a layer of the view

The "What now?" screen is a layer inside the one Quiet Tasks view that covers the sidebar, the header and the board. It is not a section, a modal or a view of its own.

The board below keeps its section, filters, selection and scroll position, so closing the screen returns to exactly what was shown. The view's key handler, undo and the detail drawer serve the screen as they serve a board.

<option outcome="chosen">

A layer of the Quiet Tasks view, with two new levels at the top of the Escape order (the drawer opened from the screen, then the screen).

</option>

<option outcome="rejected">

An Obsidian modal: simpler and available without the view, but it dims the board instead of replacing it, cannot hold the detail drawer and gets its own key handling.

</option>

<option outcome="rejected">

A "Now" section in the sidebar: easy to find, but the sidebar and header stay visible, which is the clutter the screen is meant to take away, and Escape would have nothing to return to.

</option>

- motivated_by:: [[decisions#One view with sections]] {weight: primary}
- motivated_by:: [[constraints#Obsidian keymap runs first]]

## Suggestions ordered by rules, not scores

Candidates are ordered by a fixed list of rules, each deciding only between tasks the earlier rules leave equal. The order is separate from the boards' sort modes.

Every rule is a reason that fits in two or three words, so the why line can name exactly what decided. A user can predict the next suggestion from the task rows.

<option outcome="chosen">

Lexicographic rules: focused task, due time, near deadline, priority, postponed days, last day of a multi-day task, manual order, time, file order.

</option>

<option outcome="rejected">

A weighted score (points for importance, urgency, each postponed day): it can balance signals, but no short sentence explains why 37 beat 35, and the weights would need tuning or settings.

</option>

<option outcome="rejected">

Reusing "Priority first": no new order to learn, but it ignores the time of day, deadlines of dated tasks, postponed days and the manual order, which are the signals that matter for "now".

</option>

<consequence kind="bad">

A fourth order exists next to the three sort modes. The first task of today's card and the first suggestion can differ; the why line is what explains it.

</consequence>

- motivated_by:: [[view#Sort mode]]
- motivated_by:: [[data-model#Postponed counter]]

## Manual order as a setting

Whether the day's manual order (`[order::N]`) comes before every other rule or only breaks ties is the setting "Manual order", initially "Only as a tie-breaker".

The user asked for a global setting between these two. The tie-breaker is the initial value because order numbers stay on tasks after the sort mode leaves "Manual", so "Always first" could follow an order the user no longer sees.

<option outcome="rejected">

Following the manual order only while the sort mode is "Manual": no setting, but the suggestions would change when the user switches the sort of a board.

</option>

- motivated_by:: [[data-model#Manual order]] {weight: primary}

## Skips saved with the settings

Tasks skipped with "Not now" and "Later today" are saved in `data.json`, each with the day and, for "Later today", the time it ends. They are dropped when the day changes.

The user chose `data.json` so that skips survive a restart, which matters on phones, where Obsidian is closed often. They also reach the user's other devices. A skip written on one device can be lost to a settings change on another; the only effect is that the task is offered again.

<option outcome="chosen">

In the settings file, outside the settings tab.

</option>

<option outcome="rejected">

Memory only: nothing new is stored, but every restart of Obsidian offers the skipped tasks again.

</option>

<option id="skips-on-device" outcome="rejected">

Device storage, as the running focus timer uses: survives a restart and cannot be overwritten by sync, but a task skipped on the phone is offered again on the desktop. It remains the fallback if skips turn out to be lost too often.

</option>

<option outcome="rejected">

A field on the task line (`[skipped::2026-12-22]`): exact and synced with the task, but every skip would write a list file and leave a mark in the vault for a passing "not now".

</option>

<consequence kind="bad">

`data.json` now holds a third kind of state besides settings and view preferences. The text of [[decisions#Plain Markdown as the only data store]] names it.

</consequence>

- -contradicts:: [[decisions#Plain Markdown as the only data store]] {reason: "skips are neither settings nor view preferences"}
- motivated_by:: [[constraints#Plugin settings sync as one file]]

## Skipped tasks found by content

A skip names its task by block id if the task has one, otherwise by list, title, date and created date, the way the focus timer finds its task. The plugin writes no block id for a skip.

Task ids exist in memory only. Writing an id into the line would make skipping change the file.

<consequence kind="bad">

A skipped task without a block id that is renamed, moved or re-dated is offered again.

</consequence>

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}

## Skipping never changes the task

"Not now" and "Later today" change no task line, add nothing to the postponed count and are no undo step. Moving a task to another day stays a deliberate act in the `⋯` menu.

A skip says "not at this moment", which is different from "not today". If skipping postponed the task, a hesitant minute would raise the count that the screen itself uses as a reason.

<option outcome="rejected">

"Not now" as "Move to tomorrow": honest about the plan, but it turns a look at a task into a change to it.

</option>

- motivated_by:: [[data-model#Postponed counter]]

## Top-level tasks with a next step

The screen suggests top-level tasks and marks the first open, actionable subtask as "Next step". Subtasks are never suggested on their own, also when they have a date.

Boards, counts and the matrix place only top-level tasks; a subtask shown alone would lose the task it belongs to.

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {weight: primary}

## Length only from the estimate

For the time hint a task's length is its remaining estimate; without an estimate it is unknown. Tasks of unknown length are not hidden, only ranked after those known to fit.

The estimate is the plugin's field for a planned length and is already entered in the drawer. Hiding tasks of unknown length would empty the screen for anyone who estimates nothing. Code: [[packages/shared/task-views/src/whatNow.ts#taskLength]].

<option id="duration-tags" outcome="rejected">

Tags with a length, such as `#5min` for 5 minutes, declared in a setting "Duration tags" and read for tasks without an estimate. The plugin had them until the user removed them on 2027-01-01: they were a second way to write what the estimate says. Such tags are ordinary tags now. No task line is rewritten ([[decisions#Settings never rewrite list files]]), and a saved `durationTags` stays in `data.json` unused, as in [[decisions#Removed settings keep their default]].

</option>

<option outcome="rejected">

"Default task length in minutes" of the day planning settings for tasks without an estimate: every such task would count as 30 minutes and vanish under "15 min".

</option>

- motivated_by:: [[data-model#Time fields]] {weight: primary}

## Context chips are the sidebar's choice

The context chips on the screen choose the same context the sidebar chooses, and the choice stays after the screen closes.

One choice of contexts narrows every board and count. A second, screen-only context would be a filter the user cannot see anywhere else.

- motivated_by:: [[decisions#Chosen context as a saved filter]] {weight: primary}

## A pause after Done

After "Done" the screen shows "Done. Another?" and waits. The next suggestion comes only on "Next".

The screen is meant to make starting easy, not to become a queue to clear. The pause is also where "Undo" sits.

<option outcome="rejected">

Showing the next task at once: one click less, but finishing a task is answered with more work, and a mis-click on "Done" is harder to notice.

</option>

## Source link as a link type

A task captured from a note gets a link of the type `source` back to it, `[source::[[Note#Heading]]]` or `↪️[[Note#Heading]]`, instead of text in its title or note.

Links already have a place and a type, and an ordinary wikilink is updated by Obsidian when the note is renamed. The source link is shown with a vertically flipped `redo-2` icon and the tooltip "Source", and source links are written before the other links ([[packages/shared/task-parser/src/format/taskLine.ts#linkText]]).

<option id="source-in-title" outcome="rejected">

`↪️ [[Note]]` at the end of the title: no format change, but the link would show in reports, search and the title used for task identity, and renaming the note would change the title.

</option>

<option id="source-in-note" outcome="rejected">

A note line `From [[Note]]`: notes don't render links.

</option>

- motivated_by:: [[decisions#Links among the subtasks]] {weight: primary, note: "links already have a place and a type"}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: secondary}
- motivated_by:: [[decisions#Task identity from content]] {weight: secondary, note: "the title stays free of the link"}

## Source link to the nearest heading

The source link points at the nearest heading above the captured text, or at the note when there is none or the heading can't be linked; its link text is the shortest unambiguous one, always a wikilink.

Task links read Markdown links only to web addresses, so Obsidian's "Use Wikilinks" setting is ignored here ([[packages/plugin/src/features/capture/capture.ts#nearestHeading]], [[packages/plugin/src/features/capture/captureUi.ts#shortestLinktext]]).

<option id="block-in-note" outcome="rejected">

A block id in the source note for an exact link: it would write into the user's note even when they didn't ask to change it.

</option>

- motivated_by:: [[constraints#Wikilink target syntax]] {weight: primary}

## Block id for a replaced selection

"Replace selection with link" writes a block id into the new task and replaces the captured text with `[[<list link>#^<id>|<title>]]`, in the editor so Ctrl+Z in the note undoes it.

This is the second case of [[decisions#Block ids only on request]]: the user asked for something that links to the task, in the same `List#^id` form as API references. A captured list item keeps its marker and indentation and loses its checkbox, so the Tasks plugin doesn't count the task twice ([[packages/plugin/src/features/capture/capture.ts#replaceWithLink]]).

- motivated_by:: [[decisions#Block ids only on request]] {weight: primary, note: "extends it to a user request"}
- motivated_by:: [[decisions#Task references by block id or title]] {weight: secondary}
- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary, note: "Quiet Tasks' undo covers only the list file"}

## Several list items without a dialog

A selection of two or more list items asks only for a list and adds one task per top-level item at once, nested items becoming subtasks and notes, in one undo step.

The items are read like task lines pasted from outside ([[packages/plugin/src/features/capture/capture.ts#captureItems]]); a preview is left to a later change.

<option id="dialog-per-item" outcome="rejected">

One "New task" dialog per item: slow for long lists.

</option>

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: secondary, note: "one paste, one undo step"}

## Links ask before adding

An `obsidian://quiet-tasks` link that adds a task opens the prefilled "New task" dialog unless "Add tasks from links without asking" is on; the first such link asks once and its answer sets the option.

"Add without asking" adds the task at hand, "Always ask" opens the dialog; closing the confirmation records nothing ([[packages/plugin/src/features/obsidian-links/uri.ts#handleQxLink]]).

<option id="always-dialog" outcome="rejected">

Always the dialog: phone shortcuts would need a second tap every time.

</option>

<option id="silent-default" outcome="rejected">

Silent by default, like Obsidian's own `new` action: any web page could fill the vault.

</option>

- motivated_by:: [[constraints#Obsidian URIs come from anywhere]] {weight: primary}
- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: secondary, note: "the option rarely changes, so syncing it is harmless"}

## One-time dialogs on their own page

Dialogs shown only once keep their answers in the `dialogs` setting, and the settings page "One-time questions" lists each with its answer and an "Ask again" toggle, like "Field names".

Turning "Ask again" on forgets the answer but keeps the setting it chose; "Reset all" forgets every answer. Usage hints keep their own settings ([[packages/plugin/src/settings/index.ts#ONE_TIME_DIALOGS]]).

- motivated_by:: [[decisions#Setting row with a toggle and a reset button]] {weight: secondary}

## Capture not offered in list files

"Add to Quiet Tasks" and "Add task about this note" are not offered for Markdown files inside the task folder, since capturing a task line of a list file would duplicate a task the plugin already knows.

The check is [[packages/plugin/src/features/capture/captureUi.ts#canCaptureFrom]].

- motivated_by:: [[decisions#Task identity from content]] {weight: secondary}

## Calendar events are not tasks

Events from calendar feeds live in their own store next to the task store and never become task nodes, so every count, report, sort, batch action and drag reads tasks only.

- motivated_by:: [[decisions#Count top-level tasks in statistics]] {weight: secondary}
- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary, note: "an event must never be written to a list file"}

<option id="virtual-list" outcome="rejected">

Events as read-only tasks in a virtual list: every feature that reads tasks would need a check, and one missed check would try to write an event to a file.

</option>

<consequence kind="bad">

Each board renders events with its own component (`packages/plugin/src/view/calendar/EventRow.svelte`, `EventLine.svelte`) and places them itself.

</consequence>

## Feeds are settings, events a disposable cache

The list of feeds (name, source, color, enabled) is saved in `data.json`; the text of each feed as fetched last is a JSON file per feed in the plugin folder's `calendar-cache/`, with the time of the fetch.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary, note: "amended for disposable caches"}
- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: secondary}

<option id="no-cache" outcome="rejected">

No cache: no events on a train or a plane, which is when a phone user looks at the day.

</option>

<option id="vault-ics" outcome="rejected">

Feeds saved as `.ics` files in the vault: meeting data would land in the notes, in other tools' search results and in the sync history, rewritten every 30 minutes.

</option>

<option id="cache-in-settings" outcome="rejected">

The cache inside `data.json`: a large calendar rewritten with every settings change and synced with the settings.

</option>

## Parse feeds with ical.js

`ical.js` reads the feeds and expands recurring events with their exceptions; the bundle grew by about 117 KB minified.

- motivated_by:: [[constraints#Calendar feed format]] {weight: primary}
- motivated_by:: [[decisions#First paint before all rows]] {weight: secondary, note: "parsed after the first paint, expanded only for the shown days"}

<option id="own-parser" outcome="rejected">

A hand-written parser: reading single events is easy, but recurrence rules with exceptions, daylight saving changes and Outlook's zone names are where a small parser is silently wrong.

</option>

<option id="node-ical" outcome="rejected">

`node-ical`: it needs Node modules and pulls in a time zone database.

</option>

## Feed addresses where the user chooses

The toggle "Keep addresses out of the settings file" (off by default) moves feed addresses into Obsidian's secret storage, leaving only each secret's name in `data.json`; vault paths stay in the settings.

- motivated_by:: [[constraints#Secret storage per device and version]] {weight: primary}
- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: secondary}

Off by default, so feeds work on every device after a sync; the description says that `data.json` may be synced or committed. An address is never shown in full: rows show the host, errors and notices name the feed and the error, and nothing is logged ([[packages/plugin/src/calendar/store.ts#CalendarStore]]).

<option id="always-settings" outcome="rejected">

Always in `data.json`: simple and synced, but the token ends up in git for users who commit `.obsidian`.

</option>

<option id="always-secrets" outcome="rejected">

Always in secret storage: drops Obsidian before 1.11.4 or needs a silent fallback that hides where the secret is.

</option>

## An event sits in the row of its start hour

In "Schedule" an event from 09:00 to 11:00 sits in the 09:00 row and reads `09:00–11:00`; events before 07:00 and after 23:00 follow the rule for tasks.

<option id="every-hour" outcome="rejected">

Repeating the event in every hour it covers: busy hours become visible, but the same event appears several times.

</option>

<option id="proportional" outcome="deferred">

A proportional timeline (change `schedule-proportional-timeline`): changes the whole board and raises the question of task durations.

</option>

## The search filters events, tag and list filters do not

Events have a title and a location but no tags and no list: the search text matches title and location, while tag, list and quick filters leave events visible; the events button hides them.

Terms that say nothing about text (a tag, a date, a status) neither keep nor hide an event ([[packages/plugin/src/view/calendar/events.ts#eventMatch]]).

<option id="hide-under-filters" outcome="rejected">

Hiding events whenever a tag or list filter is active: picking a list to plan its tasks is exactly when the meetings matter.

</option>

## Event times in the device's time zone

Timed events are converted to the device's time zone and all-day events keep their dates; events without a zone ("floating") are shown at the time written.

- motivated_by:: [[constraints#Calendar feed format]] {weight: primary}

ical.js treats an unregistered zone as floating, so the plugin converts named zones itself with `Intl` ([[packages/shared/calendar/src/zones.ts#zonedToEpoch]]), maps Outlook's Windows zone names to IANA names ([[packages/shared/calendar/src/zones.ts#ianaZone]]) and falls back to the feed's own `VTIMEZONE`.

## Refresh without background work

Feeds refresh at start, at the chosen interval while a Quiet Tasks view is open or on return to the window, by command and when a vault `.ics` file changes; only a refresh the user asked for shows a notice.

- motivated_by:: [[constraints#No background execution on phones]] {weight: primary}
- motivated_by:: [[constraints#Obsidian notices are short-lived]] {weight: secondary}

The interval is a setting since 2026-12-30, asked for by the user: 30 minutes by default, 30 seconds to 24 hours, or no refresh except at start or by hand. A check every 5 seconds compares the age of the last refresh with the setting, so a changed or synced setting needs no new timer, and no refresh starts while a slow one is running. Vault files are read on every change with any choice, since that needs no network.

## Swipes follow the pointer, not the width

Swipes on task rows are on when the primary pointer is coarse, whatever the window's width, so a row is either draggable or swipeable, never both.

- motivated_by:: [[constraints#Touch devices and small screens]] {weight: primary}

It is the test that turns dragging off ([[packages/shared/ui-controls/src/touch.ts#isCoarsePointer]], used by `packages/plugin/src/view/task/dragDrop.ts`); [[packages/plugin/src/view/context.svelte.ts#QxViewContext#swipesOn]] adds the setting and batch mode. Tablets in the wide layout get swipes; a narrow desktop window does not.

<option outcome="rejected">

By width (the phone layout below 760 pixels): a narrow desktop window would get a gesture a mouse makes badly and that fights dragging, and tablets would get nothing.

</option>

## One gesture recognizer per board

The view listens for touches once on the board, finds the row under the finger and builds the strip or the tray only when a swipe starts.

- motivated_by:: [[decisions#Cheap setup per task row]] {weight: primary}

Rows are mounted by the hundred, and per-row listeners were a measurable part of rendering. [[packages/plugin/src/view/task/swipe.ts#rowSwipes]] is attached to `.qx-board` in `Body.svelte`; rows of such a board get `touch-action: pan-y`, so the browser keeps vertical scrolling and hands sideways movement to the view. The long press keeps its per-row timer, which a recognized swipe cancels through [[packages/shared/ui-controls/src/touch.ts#cancelPendingLongPress]], since the board keeps the swipe's later touch events from the row.

<option outcome="rejected">

Listeners and a hidden tray in every row: simple, but paid for by every row on every board, on desktop too.

</option>

## A swipe is decided at 10 pixels by its direction

After 10 pixels of movement a touch on a row becomes a swipe if it moved more than 1.5 times further sideways than vertically; otherwise it is left to scrolling for good.

- motivated_by:: [[decisions#One gesture recognizer per board]]

The ratio is the drawers' ([[openspec:mobile#Touch gestures]]), so "clearly sideways" means the same everywhere; deciding once keeps a scroll from turning into a swipe halfway. See [[packages/plugin/src/view/mobile.ts#decideSwipe]].

## Right completes at once, left only reveals

A right swipe released past 72 pixels completes or reopens the task; a left swipe only reveals a tray and changes nothing.

Completing is the most frequent action, is shown under the finger before it happens and is undone with one tap. Everything else stays behind a tap, so a stray swipe cannot reschedule or delete. The release goes through [[packages/plugin/src/view/task/checkPop.ts#toggleFromCircle]], so a swipe acts exactly like the circle.

<option outcome="rejected">

A left swipe that reschedules to tomorrow at once: faster, but one action only, and safe only as long as the undo notice is seen.

</option>

<option outcome="rejected">

Complete by a long swipe only: safer, but slow for the most common action.

</option>

## The tray holds the menu button

The tray's only button is `⋯`, which opens the task menu.

- motivated_by:: [[decisions#Menu button for every context menu]] {weight: primary}

Phones hide the row's `⋯` button because a tap would leave a sticky hover, which made the long press the only way to the menu; the tray gives the menu a visible button again. Action buttons in the tray are the deferred change `swipe-tray-actions`; every one of them will also be in the menu. The tray is built in `tray()` inside [[packages/plugin/src/view/task/swipe.ts#rowSwipes]], so more buttons go next to `⋯` there.

## Edge guard and keeping swipes from Obsidian

A touch that starts within 24 pixels of the left or right edge of the screen never starts a row swipe, and once a row swipe is recognized its touch events don't reach Obsidian.

- motivated_by:: [[constraints#Obsidian Mobile's sidebar swipe]] {weight: primary, note: "unconfirmed until tested on a device"}

The edges belong to the system's back gesture and, as far as known, to Obsidian's sidebars. [[packages/plugin/src/view/mobile.ts#nearScreenEdge]] is the guard; the recognizer stops the propagation of the swipe's `touchmove` and `touchend` at the board and cancels their default. If Obsidian Mobile opens a sidebar despite this, the fallback is to let a right swipe complete only when it starts in the left half of the row, or to drop the right swipe and keep the tray.

## Swipes are off where the board scrolls sideways

Rows inside a container that scrolls horizontally, the calendar of "My month", tasks on a timeline and the Today panel get no swipe; the long press works everywhere.

- motivated_by:: [[constraints#Obsidian Mobile's sidebar swipe]] {note: "the Today panel sits in Obsidian's sidebar drawer on phones"}

A sideways drag there scrolls the board or moves a block, and in the Today panel it closes Obsidian's sidebar drawer on phones. [[packages/plugin/src/view/task/swipe.ts#lineSwipeable]] checks the row's containers when a touch starts; Kanban columns that scroll sideways also keep their pan in CSS.

<option outcome="rejected">

Swipe when the board is at its scroll end: the same movement would do two things depending on the scroll position.

</option>

## Undo notice is an Obsidian notice with a button

On touch devices the notice after an action is an Obsidian `Notice` with an "Undo" button added to its message, shown for 6 seconds.

- motivated_by:: [[constraints#Obsidian notices are short-lived]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]
- motivated_by:: [[decisions#Saving indicator as an Obsidian notice]] {note: "where users look for the plugin's messages"}

One helper, [[packages/plugin/src/view/undoNotice.ts#withUndoNotice]], wraps the circle, the swipe, the task menu's actions and the batch actions; it shows the notice only when the action left a new undo step, and the batch bar's message becomes the notice's text. The button undoes the latest step, so a newer notice replaces an older one. Undo stays in the header's `⋯` menu, since a notice is easy to miss.

<option outcome="rejected">

A bar of the plugin's own at the bottom of the view: under the thumb, but the hint card and the batch bar already use that place on phones.

</option>

<option outcome="rejected">

The notice on desktop too: Ctrl/Cmd+Z and the header's "Undo" button are at hand there.

</option>

## The hint follows taps on circles

The swipe is taught by a usage hint shown after the user completed three tasks with the circle within 10 minutes on rows where swipes apply, and retired by the first swipe.

- motivated_by:: [[decisions#Features report events, hints interpret them]] {weight: primary}

A swipe is invisible, and a first-run tour is a separate change. The row reports `row.circleCompleted` with whether swipes apply to it, the recognizer reports `row.swiped`; the hint in [[packages/plugin/src/features/hints/definitions.ts#HINTS]] counts them with [[packages/plugin/src/features/hints/detectors.ts#countWithin]].

## Named Quiet Tasks, prefixed Qx

The plugin originally named "Shixu" is now named "Quiet Tasks", with the id `quiet-tasks`, `Qx` as the prefix of classes and types and `qx-` as the prefix of CSS classes and variables. The old names have no fallback.

- motivated_by:: [[constraints#Hotkeys are stored per command id]] {note: "the new id costs users their hotkeys once"}

The name is the same in every interface language. New vaults get the folders `Projects/Tasks`, `Projects/Goals` and `Projects/Memos` in English and `项目/事项`, `项目/目标` and `项目/备忘录` in Chinese; saved folders and the older Chinese folders under `时序/` stay in use. The list figures are named after what they count (`tasks-open`), not after the plugin.

<option outcome="rejected">

Keep handling `obsidian://shixu` links and replacing `shixu_…` figures: more code to carry for names users can change once.

</option>

<option outcome="rejected">

Keep the id `shixu` under a new display name: no migration, but the old name would stay in links, scripts, hotkeys and the settings folder.

</option>

## Shixu migration in one removable module

Everything that knows the plugin's former names is in one module with one call at the start of `onload`, so it can be deleted once installations have moved over.

- motivated_by:: [[decisions#Named Quiet Tasks, prefixed Qx]] {weight: primary}

[[packages/plugin/src/features/migration/shixu.ts#migrateFromShixu]] runs only while no settings are saved under the new id. It copies files instead of moving them, so the old plugin keeps working if the user goes back, and saves the settings last, so an interrupted copy runs again. Its file header lists what to delete with it.

## A duplicate is the same task, open again

"Duplicate" inserts a copy right after the task that keeps everything the user planned and drops what records the original's history: status, completion date, postponed counter, time spent, created date and block id.

Kept: the title, tags, note, start date, date, deadline, time, repeat rule, flags, shelf mark, day order, estimate, blockers, people waited for, goals, links and the subtasks with their attributes. The created date is set as for a new task. The user decided that a duplicate of a repeating task repeats.

- motivated_by:: [[data-model#Task]] {weight: primary}
- motivated_by:: [[decisions#A copy is a new task]] {weight: secondary, note: "the same split of kept and dropped fields, but reset to open"}

<option id="reset-subtask-dates" outcome="rejected">

Reset the subtasks' dates as the next occurrence does: there the dates belong to the finished occurrence, a duplicate is made of a plan the user still wants as it is.

</option>

<option id="drop-repeat" outcome="rejected">

Drop the repeat rule: decided against by the user.

</option>

<option id="copy-suffix" outcome="rejected">

A "(copy)" suffix in the title: the user would remove it almost every time.

</option>

<option id="append-to-list" outcome="rejected">

Append the copy to the end of the list, as "Move to list" does: it would be out of sight in a long list.

</option>

The block id goes because `[[List#^id]]` links must point at one task. "Duplicate" has no second place in the task menu, so it fits [[decisions#Task menu without a second way to do things]]. Paste would place every copy after one anchor, so [[packages/shared/task-store/src/store.ts#TaskStore#duplicateTasks]] places each copy after its own original.

## List picker instead of a submenu

"Move to list…" in the task menu opens the list picker of the command "Move selected task to list…", where typing narrows the lists. The user asked for a dialog with autocomplete.

- motivated_by:: [[view#Commands]] {weight: secondary, note: "the menu and the command pick a list the same way"}

The menu of a batch selection does the same. The picker is [[packages/plugin/src/view/modals/listPicker.ts#MoveToListModal]], built on Obsidian's own fuzzy picker. The user asked for the line that names the task and for Shift+Enter to create a list. The picker for captured list items ([[packages/plugin/src/view/modals/listPicker.ts#ListPickerModal]]) has neither.

<option outcome="rejected">

Keep a submenu with one entry per list: it can't be searched and gets long with many lists.

</option>

## Task menu without a second way to do things

The menu of a single task has no "Cut", "Copy", "Paste", "Move up", "Move down", "Goals", "Blocked by…" or "Waiting for…". The user decided this on 2026-12-23, to make the menu shorter.

- motivated_by:: [[decisions#Keyboard moves do what a drop does]] {weight: secondary, note: "Alt+↑/↓ and dragging cover the moves"}

Each of them has another place: the keys and the commands, dragging, and the rows of the detail drawer for goals, blockers and people. "Follow up" and "Answer received" stay, since they act on a task that already waits. The menu of a batch selection keeps "Cut" and "Copy". [[packages/plugin/src/view/task/row.ts#openTaskMenu]] builds both menus.

<option outcome="rejected">

Keep "Move up" and "Move down" on touch devices only: the user prefers one menu everywhere and a touch gesture for moving tasks later.

</option>

<consequence kind="bad">

Until that gesture exists, tasks are reordered on phones and tablets only with the commands "Move selected task up" and "down" ([[constraints#Touch devices and small screens]]).

</consequence>

## Tags dialog in the task menu

"Modify tags…" opens the tags in a dialog that saves on "Apply", the same one for a single task and for a batch selection. The user asked for an entry that shows, adds and removes tags with autocompletion.

As in [[decisions#Batch details apply at once]], nothing changes before "Apply". It is an exception from [[decisions#Task menu without a second way to do things]], as the detail drawer edits tags too. A single task could save each tag at once, as the drawer does, but then the same dialog would behave in two ways, and each tag would be an undo step.

<option outcome="rejected">

A submenu that checks and unchecks tags: it has no field to type in, so no autocompletion and no new tags.

</option>

## Tags edited in their chips

A double-click on a tag chip changes the tag of the tasks or context being edited, in its place. It does not rename the tag elsewhere. The user asked for editing by double-click.

For several tasks, the new name goes only to the tasks that have the old one. Removing one tag and adding another would give it to every task, so `SetEdit` has `replace` besides `add` and `remove`.

While the field has the focus it pushes a key scope of its own: Obsidian's keymap would otherwise close the dialog on Escape before the field sees the key. The field offers no suggestions until the name is changed, so that Enter right after the double-click can't swap the tag for a similar one.

- motivated_by:: [[decisions#Tags dialog in the task menu]]
- motivated_by:: [[decisions#Context tags as badges]]

<option outcome="rejected">

An empty name removes the tag: the chip has a `×` for that, and leaving a field that was emptied by mistake would lose the tag.

</option>

## Choosing an older action undoes the newer ones too

In the list at the header's "Undo" button, choosing an action undoes it and every action above it, as the undo lists of word processors do. The list highlights them and counts them before the click.

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary, note: "a step restores whole files, so skipping newer steps would lose their changes"}
- motivated_by:: [[decisions#Activity log next to the undo steps]] {note: "Activity reverts a single older change"}

[[packages/shared/task-store/src/store.ts#TaskStore#undoThrough]] takes the step itself, not its position, so a change made while the list is open can't shift the choice to another action. Each step is undone and logged on its own; only the notice is shared.

<option outcome="rejected">

Undo only the chosen action: it needs an inverse for each kind of change. "Revert" in "Activity" does that for dates, statuses and lists, and the list links there.

</option>

<option outcome="rejected">

A menu from a separate arrow button next to "Undo": one more control in a header that already collapses to stay on one line.

</option>

## Templates are list-format files in a template folder

A template is a Markdown file in the list file format in a folder of its own, read with the list parser. Only the folder setting is kept in `data.json`.

- motivated_by:: [[decisions#Plain Markdown as the only data store]] {weight: primary}
- motivated_by:: [[decisions#A goal is a note in a goal folder]]

<option outcome="chosen">

A "Template folder" setting, `Projects/Templates` by default, whose files are never lists, memos or goals.

</option>

<option outcome="rejected">

The folder of Obsidian's core Templates plugin. "Insert template" would list the plugin's templates, the plugin's pickers would list unrelated notes, and the folder can only be read through an undocumented API.

</option>

<option outcome="rejected">

Templates in the settings file: not editable by hand, and synced as one blob.

</option>

Code: [[packages/shared/task-store/src/store.ts#TaskStore#templateFiles]].

## Task templates and list templates in two subfolders

Task templates and list templates are separate kinds in the subfolders `Tasks` and `Lists`, and each picker shows only its kind, so "New task" never lists project skeletons.

- motivated_by:: [[decisions#Freeze defaults on first launch]]

The subfolder names are saved on first launch like the folder defaults, so a later change of the interface language does not hide the templates. A list template cannot be inserted into an existing list.

## Relative dates as date placeholders

A date in a template is written as `{{date}}`, `{{date+3d}}` or `{{date-1d}}` after the usual date marker and filled in when the template is used.

- motivated_by:: [[decisions#Read leniently, write canonically]]
- motivated_by:: [[decisions#Placeholders are kept beside the values]]
- -contradicts:: [[constraints#Tasks plugin task format]] {reason: "placeholders occur only in template files"}

<option outcome="chosen">

Placeholders, in the notation of Obsidian's core Templates, which has `{{date}}`, `{{date:FORMAT}}`, `{{time}}` and `{{title}}` but no offsets; the offset is this plugin's extension.

</option>

<option outcome="rejected">

Bare offsets such as `📅 +3d`: shorter, but a second notation next to the text placeholders.

</option>

<option outcome="rejected">

Real dates plus an anchor date in the frontmatter: "3 days after" cannot be read off the line, and other tools show the template's tasks as overdue.

</option>

`📅 {{date}}` is not a date the Tasks plugin reads; this is accepted because it only occurs in template files. In a list file the placeholder is kept and never filled in.

## The template's day is the task's date

For a task template the given day becomes the date of the template's task, and its other dates and subtasks move with it, so the task lands on the day picked or the card it was typed in.

- motivated_by:: [[decisions#Relative dates as date placeholders]]

List templates have no task to anchor on, so their prompt asks for a "Start" day.

The task's own date can be any expression, such as `{{date+1M}}` or `{{endofmonth(date)}}`, which cannot be turned around. As a later day never gives an earlier date, [[packages/shared/task-templates/src/placeholders.ts#dayThatGives]] finds the template's day by halving a range of days. Today comes first where it gives the date, as the "New task" dialog fills in its date from today.

## Placeholders of templates are expressions

A placeholder in a template is a template expression with the fields `date`, `time` and `title`. One without a value stays as written, and a notice says why. Asked for by the user.

- motivated_by:: [[decisions#Template expressions in their own package]] {weight: primary}
- motivated_by:: [[decisions#Relative dates as date placeholders]] {weight: secondary}

Field names ignore case here, unlike in the package, as `{{Date + 3D}}` was accepted before. A date with a time is refused in place of a date instead of cut off: `{{date+1m}}` adds a minute, and most likely a month was meant.

The notice is shown for unknown names too. They may be meant to be filled in by hand, but a mistyped name looks the same, and nothing is lost by the notice.

The template's `time` has no date, so `{{time:YYYY-MM-DD}}`, which Obsidian's Templates plugin accepts, is refused with a message; `{{date ~ time:YYYY-MM-DD HH:mm}}` writes both.

## Placeholders are replaced when the task is created

The "New task" dialog shows `{{date}}` and `{{title}}` in the title and note as written and fills them in on "Create task", since the date and the list can still change in the dialog.

- motivated_by:: [[decisions#Relative dates as date placeholders]]

## A slash opens the template suggestions

A title or "Add task" text that starts with `/` suggests task templates; with no matching template the text stays an ordinary title, so paths like `/etc` still work.

- motivated_by:: [[constraints#Input method editors]]
- motivated_by:: [[constraints#Touch devices and small screens]]

Suggesting templates for any prefix would open a popup on ordinary titles. In Chinese input mode `/` gives `、`; the dialog's "Template" button and the command work with any input method.

## A list template's appearance is read from its frontmatter

A list template always carries the list's color and icon in its frontmatter, applied to the new list even while "Store list appearance in frontmatter" is off, then into the settings.

- motivated_by:: [[decisions#List appearance in the frontmatter]]

A template file is not a list file, so the opt-in does not apply to it; in the new list's file the copied lines are ignored while the setting is off.

## Templates are managed as files

There is no template editor: "Open template…" opens the file, and renaming and deleting happen in Obsidian's file explorer.

- motivated_by:: [[decisions#Plain Markdown as the only data store]]

A "Templates" group in the sidebar was rejected: the drawer's date inputs cannot show placeholders.

## Creating templates and lists is outside undo

Saving a template and creating a list from one create files, which stay outside the undo history like creating a list; inserting a task from a template is an ordinary undo step.

- motivated_by:: [[decisions#Undo by file snapshots]]

## Store split by subject

What the task store needs but can do without its state lives in modules by subject: `tasks/` for the task itself, `tasks/format/` for tasks as text and `lists/` for lists. The store stays one class with the operations.

The operations share private steps, such as finding tasks by id, closing tasks, moving blocker links along and saving the changed lists, instead of repeating them.

<option outcome="chosen">

Folders by subject, next to `features/`: parsers and features import what they need without the store.

</option>

<option outcome="rejected">

Splitting the class too, one class or mixin per group of operations: they all share the lists, undo steps, log and saving, so each part would need nearly the whole store.

</option>

## Statuses defined by the user, each with a type

A status has boxes, a symbol, an ID, a label and a type, and is defined on the settings page "Task statuses". The plugin's behavior depends on the type only, so a status of the user's own works everywhere at once.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary, note: "vaults already hold boxes the plugin cannot foresee"}
- motivated_by:: [[decisions#Read leniently, write canonically]]

The types are Open, In progress, Waiting/Blocked, Completed, Failed, Non-task and Other, matching the Tasks plugin's `TODO`, `IN_PROGRESS`, `ON_HOLD`, `DONE`, `CANCELLED` and `NON_TASK`, so a status set can be carried over. Unknown is the type of a box no status defines; it cannot be chosen.

<option id="fixed-four" outcome="rejected">

A fixed set of four (open, in progress, completed, failed), or five with "waiting": small, but every other box stays a mark the plugin cannot name or set.

</option>

<option id="on-hold" outcome="rejected">

"On hold" as the name of the third type: the plugin already says "Waiting for" and "Blocked by", and users look for those words.

</option>

<consequence kind="bad">

A settings page with validation, and a type-based rule in every place that compared a status with `" "`, `"x"` or `"-"`; [[packages/shared/task-parser/src/statuses.ts]] answers these questions in one place.

</consequence>

## Completed and Failed keep their names

The closed statuses are still called "Completed" and "Failed", the words of the interface ("Completed (n)", "Hide completed") and of [[data-model#Task status]]. A user who prefers another word changes the label; the ID and the box stay.

- motivated_by:: [[data-model#Task status]] {weight: primary}

<option id="done" outcome="rejected">

"Done", as in Tasks, Task Status and Checkbox Style Menu: "done" already means "completed, not failed" in progress bars and statistics.

</option>

<option id="cancelled" outcome="rejected">

"Cancelled", "Abandoned" or "Irrelevant" for `[-]`: closer to some plugins, but it renames a status users know, and "failed" also covers a task that was tried and not achieved.

</option>

## Seven default statuses with Waiting as [&]

The defaults are `[ ]` To do, `[/]` In progress, `[&]` Waiting, `[<]` Scheduled, `[?]` Unclear, `[x]` Completed (also read from `[X]`) and `[-]` Failed.

`[ ]`, `[/]`, `[x]` and `[-]` mean the same in every plugin surveyed; Scheduled and Unclear have the type Open, since they describe an open task, not a step of the work.

- motivated_by:: [[constraints#Tasks plugin task format]] {weight: primary, note: "the shared boxes keep their meaning"}

<option id="waiting-h" outcome="rejected">

`[h]` for Waiting, the "on hold" example of the Tasks plugin's documentation: no plugin defines it. `[<]`, `[?]` and `[>]` are taken by other meanings in most status sets.

</option>

<option id="question" outcome="rejected">

"Question" or "Planned" for `[?]`: the first names the mark, not the task's state; the second means the opposite.

</option>

<consequence kind="bad">

No theme draws an icon for `[&]`; in the editor it looks like a checked box.

</consequence>

## Unknown boxes are kept and show their character

A box that no status defines is written back unchanged, its task counts as open, and its circle shows the character, with the label "Unknown".

Deleting a status turns its boxes into unknown ones and changes no file.

- motivated_by:: [[decisions#Read leniently, write canonically]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]]

<option id="unknown-as-open" outcome="rejected">

Writing unknown boxes as `[ ]`: it destroys what another plugin wrote, which is what versions before statuses did to `- [/] x`.

</option>

<option id="theme-presets" outcome="deferred">

Presets that import the status sets of themes: showing the character covers the need for now.

</option>

## Status menu on the circle

A click on the circle completes or reopens the task as before; holding the mouse button on it for half a second, a long press and a right-click open the status menu. The rest of the row keeps the task menu, which has the same statuses under "Status".

- motivated_by:: [[constraints#Touch devices and small screens]] {weight: primary}
- motivated_by:: [[decisions#Menu button for every context menu]] {note: "the task menu reaches the statuses too, so the circle needs no button of its own"}

<option id="cycle" outcome="rejected">

A click cycles To do → In progress → Completed: completing, the most common action, would take two clicks.

</option>

<option id="next-status" outcome="rejected">

A "next status" per status, as in the Tasks plugin: one more thing to configure while the menu is one hold away.

</option>

<option id="one-menu" outcome="rejected">

One menu for the whole row with the statuses at its top: the task menu would grow by seven entries.

</option>

## Waiting actions set the status

Adding a person under "Waiting for" in the plugin also sets the first status of the type Waiting/Blocked of an open task; "Answer received" and removing the last person set To do again, in the same undo step.

A waiting field or a box typed in the file is left as it is.

- motivated_by:: [[decisions#Settings never rewrite list files]] {note: "in spirit: the plugin changes a line only where the user acts on it"}

<option id="independent" outcome="rejected">

Field and status independent: two marks for one fact after every action.

</option>

<option id="derive-on-read" outcome="rejected">

Deriving the status from the field on every read: it rewrites lines the user did not touch. Bringing old lines in step is left to the deferred change `vault-data-cleanup`.

</option>

## A waiting status is postponed like any open task

Auto-postpone moves a task with only a Waiting status like any open task; only the waiting field exempts a task ([[decisions#Blocked and waiting tasks keep their date]]). "Priority first" puts waiting tasks after the other open ones.

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: primary}

<option id="exempt-status" outcome="rejected">

Exempting the status too, as for shelved tasks: a task set to "Waiting" by hand has no since date and nobody to follow up with, so it should stay in view on today.

</option>

<consequence kind="risk">

A task with the field and one with only the status behave differently under auto-postpone.

</consequence>

## Non-task lines are kept, Other is never overdue

A line of the type Non-task stays in the file and is shown and counted nowhere, as in the Tasks plugin.

At the top level it is text between the tasks; under a task it is kept among its subtasks, and it is written back as it was ([[packages/shared/task-parser/src/format/listFile.ts#parseTaskSection]]).

A task of the type Other counts as open but is never overdue and never auto-postponed: marks such as "idea" have no deadline.

- motivated_by:: [[decisions#Read leniently, write canonically]]

<option id="non-task-row" outcome="rejected">

A row for Non-task lines that is shown but not counted.

</option>

<option id="non-task-note" outcome="rejected">

Reading a nested Non-task line as a note line of its task: simpler, but the next save writes it as a `>` line.

</option>

<consequence kind="bad">

Lines under a task keep their place relative to the subtasks before them; a subtask moved past one changes the order around it.

</consequence>

## Status symbols are icon names or SVG

The symbol of a status is the name of an icon of Obsidian's icon set or SVG text, pasted or loaded from a file. SVG is shown without scripts, event handlers and outside references ([[packages/plugin/src/statuses.ts#sanitizeSvg]]).

- motivated_by:: [[constraints#Vault files change outside the plugin]] {note: "data.json can be edited or synced from elsewhere, so a symbol is untrusted"}

<option id="emoji" outcome="rejected">

A plain character or emoji as a third form: unknown boxes already show their character.

</option>

## Status ID in the plugin API

In the plugin API (version 2), a task's `status` is the ID of its status and `statusType` names its type; `setStatus` takes an ID.

- motivated_by:: [[decisions#Statuses defined by the user, each with a type]] {weight: primary}

<option id="keep-done" outcome="rejected">

Keeping `"open" | "done" | "failed"` for the types and adding `statusId`: no script breaks, but the API would use other words than the interface and the settings.

</option>

<consequence kind="bad">

Scripts that compare `status` with `"done"` must change to `"completed"` or to `statusType`.

</consequence>

## Own local server for external apps

The plugin runs an HTTP server of its own on `127.0.0.1`, off by default, and every app uses the same interface: JSON requests and a stream of changes.

Browser extensions, GNOME Shell and scripts can all speak HTTP without anything else installed.

<option id="own-server" outcome="chosen">

A server in the plugin: nothing else to install, a token for each app, and the rules for who gets in are ours.

</option>

<option id="local-rest-api" outcome="deferred">

Routes in the community plugin "Local REST API": a second plugin to install, with one key for the whole vault. Recorded in the change `external-apps-through-local-rest-api`.

</option>

<option id="obsidian-links" outcome="rejected">

`obsidian://` links only: they cannot answer, so an app could neither show tasks nor know whether one was added.

</option>

<option id="vault-files" outcome="rejected">

Reading the list files directly: browser extensions cannot, and each app would need the parsers and its own idea of today.

</option>

<consequence kind="risk">

An open port is reachable for web pages and other users of the computer, so each request is checked.

</consequence>

- motivated_by:: [[constraints#Obsidian URIs come from anywhere]] {weight: secondary, note: "links are one-way and anyone can open them"}
- motivated_by:: [[decisions#The panel shows the day cards of My day]] {weight: secondary, note: "one definition of today"}

## Web pages refused by what browsers send

The server for apps answers only requests to `127.0.0.1` by that address, with an extension's origin or none, and with `Sec-Fetch-Site` absent, `none` or `same-origin`; it sends no CORS headers.

Chrome extensions send `none`, Thunderbird add-ons `same-origin`, other programs nothing. Web pages always send `cross-site` or `same-site`, even where `Origin` is missing.

<option id="token-only" outcome="rejected">

Only the token: any page could then find out that the plugin is there and open connection dialogs.

</option>

- motivated_by:: [[constraints#Web pages can reach local servers]] {weight: primary}

## Mock server checks requests on its own

The mock server of `app-client` and the plugin's server in `app-server` share the contract and the error a request is refused with, but each checks senders, tokens, pairing and bodies with code of its own.

- motivated_by:: [[constraints#Web pages can reach local servers]] {weight: secondary, note: "a mistake in these checks opens the tasks to web pages"}

The conformance tests run against both. A mistake in a check that both use would pass them twice; a second reading of the contract finds it. The mock server's checks are few and rarely change.

<option outcome="rejected">

Building the mock server on `packages/integrations/app-server/`: less code, but the client's package would need the server's, and the tests would compare the server with itself.

</option>

## One package for what the browser extensions share

The extensions for Chrome and Thunderbird take the saved connection, the alarm for waiting tasks and the cleaning of captured text from `packages/integrations/webextension-client/`. Asked for by the user.

- motivated_by:: [[chrome#Chrome stops the background worker]] {weight: secondary, note: "why both need the alarm"}
- motivated_by:: [[thunderbird#Background page ends when idle]] {weight: secondary, note: "why both need the alarm"}

Both had a copy of each, and the copies had drifted apart: only Thunderbird took hidden characters out. Where they differed, the stricter one is shared, so Chrome now cleans text as Thunderbird does. The plugin cleans what it gets once more. Titles and notes are cut by UTF-16 code units, as the plugin counts them, so that it never cuts a note again and takes the "…" away.

Three things stay different on purpose:

- Spaces: pages use them for their layout, so Chrome evens them out; mails indent lists with them, so Thunderbird keeps them.
- Lost access: Thunderbird forgets the connection, Chrome keeps it and asks the user to connect again.
- Sending: Chrome sends until nothing waits, Thunderbird needs the answer to one task.

<option outcome="rejected">

Putting all of it into `packages/integrations/app-client/`: the client has to run in every app, and the GNOME Shell extension and the plugin have neither alarms nor an extension's storage.

</option>

## Apps confirmed in Obsidian with a code

An app is connected by a dialog in Obsidian that shows the app's name and the code the app shows too. The app makes up the code, so that all open vaults show the same one.

<option id="copy-token" outcome="rejected">

Copying a token from the settings into the app: more steps, and a password in the clipboard.

</option>

<option id="server-code" outcome="rejected">

A code made up by the server: with several vaults open, each would show another one.

</option>

<consequence kind="risk">

A program that takes the port while an app is being connected can pose as Obsidian. It has to run on the computer at that moment.

</consequence>

- motivated_by:: [[constraints#Any program can take a local port]] {weight: primary}

## Server proves itself before the token is sent

`GET /v1/hello` returns a value that only a server knowing the app's token can compute from the app's random text and the port, and the client checks it before it sends the token.

The key is the SHA-256 hash of the token, the only thing the plugin keeps of it. The client checks again after a failed request or 30 seconds without an answer.

<option id="tls" outcome="rejected">

HTTPS: the certificate would be self-made, which browsers refuse until the user installs it.

</option>

<option id="signed-requests" outcome="rejected">

Signing every request instead of sending a token: safer, but hard to use from a script or `curl`.

</option>

- motivated_by:: [[constraints#Any program can take a local port]] {weight: primary}

## Ports in a fixed range

The server for apps takes the first free port from 27184 to 27193, and apps ask all ten. The range cannot be changed in the settings.

Each open vault needs a port of its own, so apps have to search anyway.

<option id="setting" outcome="rejected">

A port in the settings: the user would have to enter it in every app, once per vault.

</option>

<option id="port-file" outcome="rejected">

Any free port, written to a file: browser extensions cannot read files.

</option>

- motivated_by:: [[constraints#Any program can take a local port]] {weight: primary}

## Changes announced without their content

The change stream of the server for apps only says that something has changed and gives a revision; apps then load the views they show.

The revision has a counter of its own, since views also change with the chosen context and some settings, not only with tasks.

It uses Server-Sent Events read with `fetch`. An app that was away compares the revision of `ready` with that of its views, so nothing has to be sent again.

<option id="websocket" outcome="rejected">

WebSocket: needs a protocol implementation in the plugin, and nothing has to go the other way.

</option>

<option id="polling" outcome="rejected">

Asking regularly: slow to notice changes, or a constant load.

</option>

- motivated_by:: [[decisions#One coarse change event]] {weight: primary}

## Captures from apps open the dialog

Text selected in an app opens Obsidian's prefilled "New task" dialog, one after another when there are several. Forms inside the apps are a second step, in the change `task-forms-in-external-apps`.

A subject or page title is sent as `title` and stays as it is until the user edits it: a mail about "Meeting tomorrow" is not due tomorrow. Text the user wrote for the task is sent as `text` and read as quick add.

Captures wait in one queue that is saved before the server answers, so an app can forget a capture once it has an answer.

<option id="stacked-dialogs" outcome="rejected">

All dialogs on top of each other: the last capture would be on top.

</option>

The server also adds tasks directly, for quick add in GNOME Shell now and for the forms later, so these need no other interface.

- motivated_by:: [[decisions#Links ask before adding]] {weight: secondary, note: "the same prefilled dialog"}

## Task ids for apps

The id by which an app names a task holds what is needed to find it again: the task's id in this run of the plugin, and its list, block id or title, and date for the time after a restart.

- motivated_by:: [[decisions#Task identity from content]] {weight: primary}
- motivated_by:: [[decisions#Task references by block id or title]] {weight: primary}

A random value for the run is part of it, because the store numbers its tasks anew at each start and an old number would name another task. The old id of a repeating task keeps naming the occurrence that was completed, not the next one, so sending "complete" twice does not complete two days.

<option id="api-ref" outcome="rejected">

The `ref` of the plugin API: a new one after each renaming, and two tasks with the same title cannot be told apart.

</option>

<option id="block-ids" outcome="rejected">

A block id written to each task an app reads: reading must not change files.

</option>

## Undo from apps only for the last step

An app gets an undo id for each task it completes or reopens. It works only while that is still the last thing that can be undone in the plugin.

- motivated_by:: [[decisions#Undo by file snapshots]] {weight: primary, note: "undoing an older step would take back everything after it"}

## Window focus attempted and reported

When an app's request opens something in Obsidian, the plugin tries to bring the window to the front and tells the app whether that worked. If not, the app opens an `obsidian://` link, which counts as an action of the user.

The plugin uses the window's `electronWindow`, which Obsidian does not document; without it, it reports whether the page has the focus.

- motivated_by:: [[constraints#Node only in desktop Obsidian]] {weight: secondary, note: "a desktop such as Wayland may refuse the focus"}

## New tasks sent with a key

Every request that adds a task or capture has a random key made with the task. The plugin remembers keys for 30 days, so an app can send a request again when it doesn't know whether the first one arrived.

The app removes a waiting task only after the plugin's answer. Lost answers are normal here: Obsidian or a browser's background worker can stop at any time.

<option id="compare-content" outcome="rejected">

Comparing titles: two equal tasks can be meant, and the user may have changed the first one already.

</option>

- motivated_by:: [[constraints#Any program can take a local port]] {weight: secondary, note: "an answer may be missing because the server moved or stopped"}

## Access of other applications kept on the device

Whether the local server is on, and the connected applications with the SHA-256 hash of their tokens, are kept in Obsidian's local storage per vault and device, not in `data.json`.

- motivated_by:: [[constraints#Plugin settings sync as one file]]
- motivated_by:: [[constraints#Secret storage per device and version]]

A token is 32 random bytes, so a plain hash is enough: it cannot be guessed, and what is stored gives no access.

<option outcome="chosen">

Hashes in local storage: works in every supported Obsidian version, and a server turned on here does not open a port on the other devices.

</option>

<option outcome="rejected">

Tokens in Obsidian's secret storage: needs Obsidian 1.11.4, and on Linux without a keyring it stores them unencrypted.

</option>

<option outcome="rejected">

`data.json`: synced to other devices and often shared or committed with the vault.

</option>

## Node modules loaded only on desktop

The plugin runs on phones too, where Node's modules do not exist, so they are loaded with `window.require` when the local server is created on desktop, never by an `import` at the top of a file.

- motivated_by:: [[constraints#Node only in desktop Obsidian]]

Whether this is a desktop is asked with `Platform.isMobile`, which is also right while Obsidian emulates a phone.

The classes get the modules passed in; type-only imports of them are fine, because they leave nothing in the build.

## Numbered backups next to the settings file

Copies of `data.json` are kept beside it as `data.json.backup<N>`, at most one every 3 hours, and the newest readable one is restored on start when `data.json` is missing or damaged. The scheme is that of the plugin Iconic.

- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: primary, note: "another program can leave the file damaged or overwrite it"}
- motivated_by:: [[constraints#Plugin folder is per device]] {weight: secondary}

The backup is written from the settings in memory, not copied from `data.json`: Obsidian's `saveData()` hides a failed write, and a damaged file must not become a backup. The time of the newest backup is the time of its file, so nothing else is saved for it. The first missing number is filled before the oldest backup is dropped, which also repairs an interrupted rotation.

<option id="backup-every-save" outcome="rejected">

A backup with every save: view preferences are saved so often that all backups would be minutes old.

</option>

<option id="backup-in-vault" outcome="rejected">

Backups in the vault: they would sync and survive an uninstall, but put technical files among the user's notes.

</option>

<consequence kind="bad">

Deleting only `data.json` no longer resets the plugin: the backups must be deleted too, or turned off first.

</consequence>

## One layout control for every section

The header has one layout button that every section with more than one layout uses: "All" and each list go through "List", "Board" and "Matrix", "My day" and "My week" switch between the list and the timeline. It shows the current layout.

- motivated_by:: [[decisions#Header steps at measured breakpoints]]

How the List and the Board layout group their tasks is a second button next to it, "By status" or "By list", not more layouts. The Matrix layout has no grouping and no such button. The user decided this with `kanban-columns` (2026-12-19 to 2026-12-24): first as a "Columns" choice of the Board (List, Status, Quadrant), then as layouts and groupings. The quadrants became the Matrix layout, which shows the matrix board itself. Code: [[packages/plugin/src/view/header/actions.ts#toggleBoardLayout]], [[packages/plugin/src/view/header/actions.ts#setGrouping]].

<option outcome="rejected">

A layout per column kind ("Board by list", "Board by status", ...): the layout button would become a long menu, and a single list would offer one layout fewer than "All".

</option>

<option outcome="rejected">

Quadrant columns on the Board: a second, weaker copy of the matrix, without its filters and its zoom.

</option>

## A grouping per layout

The List and the Board layout of "All" and of each list keep their own grouping, so switching the layout brings back the grouping the user last chose for it.

- motivated_by:: [[decisions#One layout control for every section]]

The List layouts start by list, as before this change. The Board of "All" starts by list, the familiar kanban board, and the Board of a list by status, since a board with one list column is little use. The user asked for this on 2026-12-24. Code: [[packages/plugin/src/view/context.svelte.ts#QxViewContext#grouping]], [[packages/shared/task-store/src/store.ts#TaskStore#listLayoutOf]].

## Hold a mode button for its menu

The header buttons that cycle modes (layout, grouping, sort, "Groups") go to the next mode on a click and offer all modes in a menu when held for half a second, long-pressed on touch or right-clicked.

- motivated_by:: [[decisions#One layout control for every section]]
- motivated_by:: [[constraints#Touch devices and small screens]]

A click stays a single step for the common case of two modes, and with three or more the menu reaches any mode at once. The click that ends a hold does not cycle. The user asked for this on 2026-12-24. Code: [[packages/shared/ui-controls/src/attach.ts#holdMenu]], [[packages/plugin/src/view/header/actions.ts#openModeMenu]].

## Groups button cycles through groupings

The header button "Groups" goes through "No grouping", "Group by context", "Group by list" and "Group by grouping rules" instead of only turning the rules on and off. One choice applies to all boards.

- motivated_by:: [[decisions#Hold a mode button for its menu]]
- motivated_by:: [[decisions#Group headers follow the row order]]

Headers by context and by list follow the row order too, so a header can repeat. The button keeps its icon and label; the modes have icons of their own in the menus, different from those of "By status" and "By list" beside them in the phone's `⋯` menu. The setting keeps its key `groupTasks`, so an earlier version reads the new values as off. The user asked for the four modes on 2026-12-30.

The button's menu has a separator after "No grouping" and ends with "Edit rules", also asked for by the user, which opens the settings page "Task groups" through Obsidian's undocumented `openPagePath`; without it, the plugin's settings tab opens. The phone's `⋯` menu leaves it out, where "Edit rules" would not say which rules. Code: [[packages/plugin/src/main.ts#QxPlugin#openSettings]], [[packages/plugin/src/view/header/actions.ts#fillGroupsMenu]], [[packages/plugin/src/view/header/actions.ts#cycleTaskGrouping]], [[packages/shared/task-views/src/grouping.ts#groupByContext]].

## Notice names the grouping after a click

A click on "Groups" shows a notice with the new mode, such as "Switched to 'No grouping'". The next click replaces it, and a choice in a menu shows none.

- motivated_by:: [[decisions#Groups button cycles through groupings]] {weight: primary}

The button keeps its icon and label in every mode, and two modes can look the same on a board, for example when no rule matches, so a click could seem to do nothing. In a menu the user has just read the mode's name. The layout, grouping and sort buttons show their mode themselves and need no notice. The user asked for the notice on 2026-12-30. Code: [[packages/plugin/src/view/header/actions.ts#cycleTaskGrouping]].

## Menus on the other header buttons

The show/hide buttons, "Report", "Batch", "What now?" and "Undo" in the header open a menu when held, long-pressed or right-clicked, like the mode buttons. Each menu is only about its own button.

- motivated_by:: [[decisions#Hold a mode button for its menu]] {weight: primary}
- motivated_by:: [[constraints#Touch devices and small screens]]

A show/hide button offers its two states with the current one ticked, as the mode buttons do; the others offer what belongs to their action, such as the other reports or a time hint for "What now?". There is no `⋯`: the header has no width for one per button, and a click already does the common thing. "Empty" and "Clear log" have no menu, since it would only repeat their one action. The user chose this on 2026-12-30.

<option outcome="rejected">

One menu with ticks for all show/hide buttons: several could be changed from one place, but each button would open a menu that is mostly about the others.

</option>

## Columns per status type

Grouped by status, a board has one group (column or section) per status type, not per status: "To do" (Open and Unknown), "In progress", "Waiting", "Other" while it holds tasks, and "Done" (Completed and Failed).

- motivated_by:: [[decisions#Statuses defined by the user, each with a type]] {weight: primary}

User-defined statuses fall into the column of their type, so the board needs no settings of its own; "Scheduled" and "Unclear" are in "To do". A drop sets the first status of the column's type, and a task already in the column keeps its status, so dropping `[?]` among the open tasks leaves it unclear. A drop on "Done" completes and never fails. Columns per status, and their drop areas and groups, are the deferred changes `custom-kanban-status-columns`, `custom-kanban-status-drop-areas` and `custom-kanban-status-groups`. Code: [[packages/plugin/src/view/boards/columns.ts#statusColumns]].

## Layout written to the frontmatter when switched

While "Store list appearance in frontmatter" is on, a list's layout and groupings are written to its file as soon as the user switches them, as `layout:`, `list-group-by:` and `board-group-by:`.

- motivated_by:: [[decisions#List appearance in the frontmatter]] {weight: primary}
- motivated_by:: [[decisions#Settings never rewrite list files]]

This amends [[decisions#List appearance in the frontmatter]], where only "Apply" in "Edit list" wrote to the frontmatter: switching is the user's action on that list, and a separate "Apply" for a header button would be odd. Only the property that changed is written, the rest of the frontmatter stays, and turning the setting on or off still moves no value. The choice of "All" belongs to no file and stays in the settings. Code: [[packages/shared/task-store/src/store.ts#TaskStore#setListLayout]].

## Done ignores Hide completed

Grouped by status, the "Done" group always lists completed and failed tasks, and the header hides "Hide completed" there.

- motivated_by:: [[decisions#Columns per status type]]

Hiding them would leave the "Done" column empty and useless as a drop target's feedback. The column shows the newest completions first, 20 at a time, so it stays short. The saved "Hide completed" choice is left as it is and applies again when grouped by list. Code: [[packages/plugin/src/view/context.svelte.ts#QxViewContext#hideDone]].

## Removed settings keep their default

A setting that hardly anybody needs to change goes, and the plugin then behaves for everybody as the setting's default did. The user decided this on 2026-12-25, to make the settings shorter.

A value saved for a removed setting stays in `data.json` and is ignored: it causes no error, and an older version of the plugin on another device still finds it.

- "Fill checkboxes in the list color": a checked batch checkbox always has its list's color, as the completion circle does, so the colors mean the same in and out of batch mode (see [[view#The Quiet Tasks view#Task row]]).
- "Default sort order": only the row went, since the header's sort button (the `⋯` menu on phones) changes and saves the same value for all boards (see [[view#Sort mode]]). No choice was lost or reset.

<option outcome="rejected">

Keep the settings and move them to a page for rare ones: each still has to be described, translated, tested and read past, for a choice hardly anybody makes.

</option>

<consequence kind="bad">

Who had changed one of these settings gets the default's behavior after the update and cannot turn it back.

</consequence>

- motivated_by:: [[decisions#One page per settings area]] {weight: secondary, note: "the settings are long even when spread over pages"}

## Heading menus beside the heading buttons

The headings of "My contexts", "My lists" and "Tags" have a context menu and keep all their buttons, without a `⋯`. The menu lists every sort order below the header "Sort mode".

- motivated_by:: [[decisions#Menu button for every context menu]]
- motivated_by:: [[decisions#Hold a mode button for its menu]]

The sort button still goes to the next order on a click; the menu reaches any order at once. Every entry is also a button of the heading, so the rule for `⋯` buttons doesn't ask for one, and a fifth button would take width from the group's name. Decided by the user on 2026-12-28.

<option outcome="rejected">

A `⋯` in place of the sort button, or of the sort and tree display buttons: the current order would no longer be visible in the heading.

</option>

## One fixed list for tasks from outside

New tasks from external apps, `obsidian://quiet-tasks` links and the plugin API that name no list go to one list from the synced settings, "Inbox" by default, not to the list of the previous new task.

Whoever adds a task from a browser or a phone shortcut doesn't see which list was used last in Obsidian, so tasks ended up in changing lists. Decided by the user on 2026-12-29: one setting for all apps, links and scripts; the list is created when it is needed; clearing the setting means "Inbox" again.

The setting is on "Adding & editing tasks" and not on "External apps", because that page exists on computers only and links work on phones too. Tasks that land there leave the previous list alone, so that a capture in the background doesn't redirect the user's next task in the view.

<option id="list-per-app" outcome="rejected">

A list for each connected app: more to set up, and links and scripts have no identity to attach it to.

</option>

<option id="same-as-previous" outcome="rejected">

A choice "Same as the previous new task" that keeps the old behavior: the setting would no longer always name one list.

</option>

- motivated_by:: [[decisions#Captures from apps open the dialog]] {weight: secondary}
- motivated_by:: [[decisions#Links ask before adding]] {weight: secondary}

## Ctrl+F focuses the view's search

Ctrl/Cmd+F focuses the search box of the shown section, next to `/`, and also from a text field. It is a fixed key of the view, not a default hotkey of the "Search tasks" command.

- motivated_by:: [[constraints#Obsidian keymap runs first]] {weight: primary}
- motivated_by:: [[decisions#Fixed keys stay next to commands]]

The user asked for the key people know from browsers and Obsidian's own editor. Obsidian's "Search current file" has nothing to search in this view, so the view's Scope takes the key there and nowhere else. `/` has to stay a character in text fields; Ctrl+F types nothing, so it works from them as well.

The Scope comes before the user's hotkeys: a command bound to Ctrl/Cmd+F does not run while the view is active, except where the view leaves the key alone ("Statistics", "What now?").

<option outcome="rejected">

A default hotkey on "Search tasks": it would act everywhere in Obsidian, clash with "Search current file" in notes, and leave "Memos" and "Goals" for "All" instead of using their own search.

</option>

## The auto-postpone hint confirms in its card

After three overdue tasks moved to today by hand, a usage hint offers to turn on "Move overdue tasks to today". A click on "Turn on" shows a second step in the same card, with "Revert" and "Got it".

- motivated_by:: [[decisions#Auto-postpone overdue tasks]] {weight: primary}
- motivated_by:: [[decisions#Features report events, hints interpret them]]

The setting acts later, at the next start or midnight, so the click itself changes nothing the user could see. The card says what will happen and where to turn it off; the user asked for this second step.

"Revert" turns off only the setting and goes back to the hint, as if "Turn on" had not been clicked: its buttons then decide whether the hint may show in a later session. The tasks moved by hand before are the user's own changes and stay in the undo history. The button is not named "Undo", which in this view means the last change to the tasks. Name and way back were asked for by the user.

Only tasks that automatic postponing would move count, so the hint never promises more than the setting does. The setting is on by default, so "on when loaded" does not retire the hint, unlike the setting of the typing hint; that would retire it for everyone before they turn the setting off.

It comes before the batch hint, whose pattern three moves to today match as well: turning the setting on saves the moves altogether.

<option outcome="rejected">

An Obsidian notice after the click, as the typing hint shows: it goes away by itself and appears elsewhere on the screen.

</option>

## Hidden tags stay usable

Hiding a tag only takes it out of the sidebar's "Tags" and off the task rows. It stays in "My favorites", the filter bar, the task details, tag suggestions, filters and the search.

The user asked for these two places, where tags meant for other tools or for grouping only add noise, and left tag suggestions for later. A pinned tag was put into the favorites on purpose, and the details must show what the task's line holds, or a hidden tag could not be removed there.

A tag is hidden alone or with the tags nested below it, chosen per tag as in a context ("Include sub-tags").

- motivated_by:: [[view#Sidebar]]

## Most used spelling of a tag

Tags that differ only in case are one tag. The sidebar, filters, statistics and suggestions show it in the spelling the tasks use most; a task keeps its own spelling.

- motivated_by:: [[constraints#Obsidian tag syntax]] {weight: primary}

The rule is the one Obsidian uses for its tag pane (seen in the code of 1.15.1): the most frequent spelling, the first on a tie, decided for each path of a nested tag. Only the tags in the task lists are counted, so the spelling follows what the user sees in Quiet Tasks and can differ from the tag pane. The user chose this over the tag pane's spelling.

Notes are never rewritten to one spelling. Pinned tags stay in the settings as they were saved and are compared without case, so nothing has to be migrated.

<option outcome="rejected">

The tag pane's spelling from `metadataCache.getTags()`: both would always agree, but the method is not documented, and tags in unrelated notes would decide how the tags of tasks look.

</option>

## Web app on a folder

At `quiet-tasks.md/app/` the plugin opens an Obsidian vault from the visitor's computer and works on its real files, without a server. Asked for by the user.

- motivated_by:: [[decisions#Demo of the plugin on the website]] {weight: primary, note: "the plugin already runs on a page of the site"}
- motivated_by:: [[decisions#Host names the features it supports]] {note: "notes, vault files and notifications work here"}

Not damaging the notes comes before everything else: what can't be checked is not written, and the start page asks for a backup. A folder without `.obsidian` is refused and nothing is written into it, so nobody opens their documents by mistake.

The page is marked as a preview, is not linked from any other page, and is kept out of the sitemap and of search engines. The coordinator of the work packets assumed both this and the refusal of other folders; the user has not confirmed them.

A vault is opened again from a list on the start page, one click and the browser's question away. The page keeps the folder's handle in IndexedDB until the user forgets the vault.

<consequence kind="bad">

The site is built from `v2`, so whoever merges into it publishes the web app too.

</consequence>

## The web app needs Obsidian closed

The first version of the web app on a folder requires that Obsidian doesn't have the vault open at the same time. Decided by the user on 2026-12-31; more exhaustive testing is planned.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

The check for changed files before a save was built for the editor and sync tools, not for a second Quiet Tasks that also postpones tasks, logs activity and saves settings by itself. `docs/internals/inconsistencies-and-limitations.md` lists what is untested.

The user confirms on each opening that Obsidian is closed; nothing but the settings folder is read before. Obsidian leaves one sign that a web page can see: it writes `.obsidian/workspace.json` whenever a tab or panel changes. If the file is less than a minute old, or changes while the vault is open, the app asks. It asks once, as a sync service writes the file as well.

<option outcome="deferred">

Both open side by side: more convenient, but it needs tests of overlapping writes, undo, automatic changes, the logs and the settings first.

</option>

## Web app only in desktop browsers with folder access

The web app needs `showDirectoryPicker`, which desktop Chrome, Edge and other Chromium browsers have. Firefox, Safari and phones get an explanation with links to the demo and the installation.

- motivated_by:: [[constraints#Browsers replace files only as a whole]] {weight: primary}

Chrome on Android has the function too, but the app was neither made nor tried for phones, so it is refused there by what the browser says about itself.

## Checks right before the file is exchanged

A write to a folder on disk goes into a new file beside the old one, and the browser puts it in place at the end. The size and time of the old file are compared right before that.

- motivated_by:: [[constraints#Browsers replace files only as a whole]] {weight: primary}
- motivated_by:: [[constraints#Vault files change outside the plugin]]

So a write that fails, or a page that is closed or crashes during it, leaves the old file whole. If the file changed since it was read, the write fails with `changed` and the store reads it again.

<consequence kind="risk">

Between the last look and the exchange, which the browser does by itself, a change by another program is overwritten. No function of the browser closes this gap of a few milliseconds.

</consequence>

<option outcome="rejected">

Writing in place with `keepExistingData`: the browser copies the file first and exchanges it just the same, so nothing is gained.

</option>

## Files keep their form

A file keeps its byte order mark, its line endings and a last line without an end when the web app changes it. A file that is not UTF-8 is never written.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

The app works with lines that end in `\n`, as the plugin does. On writing, lines before and after the change take their endings from the old file, so a file with both kinds is not made uniform. In another encoding, characters are already lost in the text that was read, and writing it back would destroy them.

## Text replaces only the text it came from

Where the plugin writes a whole text, such as an undo step, a goal note or a memo, the web app's vault checks that the file still has the text the new one was made from.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

Obsidian's `modify` has no such check, so there it stays as it was: [[packages/shared/task-store/src/checkedWrites.ts#replaceText]] falls back to it. The demo and the plugin's tests go the same way as Obsidian; only the web app turns the check on. An undo step of several files is written to all of them or to none.

A memo whose file was changed meanwhile is not lost: what was typed goes into a new memo beside it, and a notice says so. If the memo can't be written because its file is in use, the app tries again until it can, also after the user left the memo, and the browser asks before the page closes.

## Outside changes end the undo steps of a file

When another program changes a file in the web app, the undo steps that hold this file are dropped, and so are older steps on the other files of those steps.

- motivated_by:: [[decisions#Text replaces only the text it came from]] {weight: primary}
- -contradicts:: [[openspec:task-operations#Undo]] {reason: "in the web app a step whose file another program changed is dropped instead of staying the next one to undo"}
- -contradicts:: [[openspec:task-lists#Failed saves]] {reason: "in the web app a save that finds its file changed drops the list's older undo steps too, not only the unsaved ones"}

Undoing would bring back a text without the other program's change. The vault tells the store also when it comes across such a change while it writes itself, such as links to a renamed note. Older steps on the other files go as well, because undoing them would take back only a part, such as one end of a task moved between two lists.

If only the undo itself finds the change, a notice says that the step can't be undone anymore, as trying again would undo another step. The store tells this with the second argument of `undo-failed`.

The change is also read when it comes right after the app's own write. In Obsidian the plugin ignores a file for about a second after it wrote it, as it can't tell whose change it sees; the web app's vault can.

## Steps that are saved by half are taken back

If a step changes two lists and one of them can't be saved because another program changed it, the web app undoes the part that was saved and says so.

- motivated_by:: [[decisions#Text replaces only the text it came from]] {weight: primary}
- -contradicts:: [[openspec:task-lists#Failed saves]] {reason: "in the web app the other lists of the change do not stay as they were written"}

Otherwise a task moved from one list to another could be missing in both. The store only reports the case, with the event `half-saved`. Inside Obsidian nothing reacts to it yet: the undo step is still there, and undoing brings the task back.

## Outside changes come from the browser's observer

The web app learns of changes by other programs from the browser's `FileSystemObserver`, usually within a second. Without it, the app looks through all files again and again.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

If the observer can't tell what changed, and after the page was hidden for more than a minute, all files are looked at once. The time between two looks grows with the time one takes, so a large vault doesn't keep the computer busy.

## Deleted files stay in the vault's trash

The web app moves deleted files to the folder `.trash` of the vault, whatever Obsidian is set to do with them. The start page says so.

- motivated_by:: [[constraints#Trash follows Obsidian]] {weight: primary}

A web page can't reach the trash of the system. For a vault set to delete for good, keeping the file is the safe side.

Files that the browser doesn't show, such as links or names that Windows doesn't allow, stay where they are: a folder is moved or deleted entry by entry and never with everything in it, so the user keeps a folder rather than losing a file nobody saw.

## Links follow a renamed note in every form

Renaming a list, a folder of lists or a goal in the web app changes the links to it in all notes: wiki links, embeds, Markdown links, properties and canvases. Links in code are left alone.

- motivated_by:: [[constraints#Wikilink target syntax]]

Obsidian does this by itself; outside it nobody else would. If a file can't be changed, a notice names it. So it does if a link could mean another note of the same name: which one Obsidian takes is not documented, and guessing would lead the link to the wrong note. With Obsidian's setting to update links turned off, they are left as they are. Obsidian asks if the setting was never touched; the web app then updates them.

## Web app writes only the settings that changed

The web app puts only the settings the user changed into the vault's `data.json` and leaves everything else in the file as it is, also what it doesn't know.

- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: primary}
- motivated_by:: [[decisions#Web app keeps settings usable for the installed version]]

The file is read again right before, so a setting that another program changed meanwhile stays. Nothing is saved before the first click or key, so that opening a vault changes nothing in it. The numbered backups are made as in Obsidian.

If the settings can't be read at the start although they were there a moment before, the vault is not opened. With the defaults instead, the app would write into other folders and delete old entries of the activity log.

A vault without settings gets all of them together with the first change of a file. They hold the names and signs that tasks are written with, and the plugin in Obsidian might choose others by its language and not understand the tasks.

<option outcome="rejected">

Saving all settings as the plugin does: a setting added in a newer version of the plugin would be kept, but one changed by another program would be reset.

</option>

## Web app keeps settings usable for the installed version

The site can be ahead of the plugin installed in the vault, or behind it. Before opening, the web app compares both versions and reads how the vault's tasks are written.

- motivated_by:: [[constraints#Plugin settings sync as one file]] {weight: primary}

| In the vault | What the app does |
| --- | --- |
| The same version, or no plugin | Opens it |
| An older version | Opens it after a warning |
| A newer version with the same first number | Opens it after a warning |
| A first number that is higher, or no readable version | Read-only |
| Settings with a way to write tasks that the app doesn't know | Read-only |
| Settings that can't be read, without a backup | Read-only |
| Missing or damaged settings with a backup, or those of the former plugin id | Not opened: Obsidian restores them |

If another program saves settings with an unknown way to write tasks while the vault is open, it becomes read-only from then on.

Read-only is enforced below the vault, in [[packages/plugin/dev/guardedStorage.ts#GuardedStorage]], so no part of the plugin can get around it. This assumes that the plugin changes its files in ways older versions can't read only together with the first number; the check of the settings covers new ways to write tasks in between.

## One tab per vault

A vault can be open in only one tab of the browser. A second tab says so, also for a folder inside or above one that is open.

- motivated_by:: [[constraints#Vault files change outside the plugin]] {weight: primary}

Two tabs would be two programs on the same files, as with Obsidian. The tab holds a Web Lock, which the browser releases when the tab closes or crashes. Another browser on the same computer is not noticed.
