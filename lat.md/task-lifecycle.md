---
type: Concept
openspec: [task-statuses, task-operations, task-rows, commands, quick-add-parsing, new-task-dialog, task-capture, obsidian-links, inline-add-row, task-clipboard, task-dependencies, waiting-for, recently-deleted, activity-log, templates]
---
# Task lifecycle

What can happen to a task from its creation to its deletion, and what each step writes to the list file.

Every operation here changes one or more list files through the task store and, unless stated otherwise, becomes one undo step. See [[architecture#Task store]].

## Creating a task

A task is created from the "New task" dialog, a card's "Add task" line, a subtask input or an import. Its text is parsed with quick add first; recognized values win over the dialog's and the context's values, and tags from both are combined.

The new task is appended to the end of its list (or of its parent's subtasks). "Create as done" adds it as completed, for logging work already done. With the "Keep open" toggle (infinity icon) on, the dialog stays open after saving, with the title and note cleared, for entering several tasks in a row. The "Add task" line of a card does the same without a dialog: Enter adds the task and keeps the field open, Shift+Enter adds it as done ([[view#Add task line]]).

The dialog can also collect subtasks before the task exists, with the same rows as the detail drawer. They are kept in the dialog until it is submitted and are then written with the task in one change and one undo step, each parsed with quick add. They can be reordered there like in the drawer, and are written in the order shown. The dialog opens with the "Subtasks" section collapsed; collapsing keeps the collected subtasks and the input's text. Typing on the focused heading expands it and continues in the subtask input.

- defines:: [[openspec:task-operations#Adding a task]]
- defines:: [[openspec:new-task-dialog#Creating the task]]
- defines:: [[openspec:new-task-dialog#Create as done]]
- defines:: [[openspec:new-task-dialog#Subtasks in the dialog]]
- defines:: [[openspec:new-task-dialog#Collapsible subtasks section]]
- defines:: [[openspec:new-task-dialog#Keep open]]
- defines:: [[openspec:inline-add-row#Adding a task]]

### From a template

A task can start from a [[data-model#Template#Task template]]: picked with the "Template" button or a `/` title in "New task", typed as `/name` in a card's "Add task" line, or with the command "New task from template…".

In the dialog the template fills in the title, note, tags, priority, repeat, time, links, dates and subtasks, which stay editable; placeholders are filled in on "Create task". In the "Add task" line, picking a template adds the task at once with the card's day, as one undo step ([[packages/shared/task-store/src/store.ts#TaskStore#addTemplateTask]]). Every task made from a template is open and gets a new creation date.

- defines:: [[openspec:templates#Tasks made from a template]]
- defines:: [[openspec:templates#Template suggestions]]
- defines:: [[openspec:templates#The template's day]]

### Capture from notes

"Add to Quiet Tasks", in a note's editor menu and as a command, opens the "New task" dialog with the selected text or the current line, and a source link back to the note.

A checkbox line keeps its attributes and a checked one is preset to "Create as done". Two or more selected list items skip the dialog: the list picker asks where to, and one task per item is added at once ([[decisions#Several list items without a dialog]]). With "Replace selection with link" checked, the text in the note becomes a link to the new task ([[decisions#Block id for a replaced selection]]). "Add task about this note", in the file menu and as a command, opens the dialog with only the source link. Neither is offered in list files. Code: [[packages/plugin/src/features/capture/capture.ts]] turns text into tasks, [[packages/plugin/src/features/capture/captureUi.ts]] wires the menus and the dialog.

- defines:: [[openspec:task-capture#Add to Quiet Tasks]]
- defines:: [[openspec:task-capture#Text taken from the note]]
- defines:: [[openspec:task-capture#Several list items]]
- defines:: [[openspec:task-capture#Source link]]
- defines:: [[openspec:task-capture#Replace selection with link]]
- defines:: [[openspec:task-capture#Add task about this note]]
- defines:: [[openspec:task-clipboard#Dropping text on the view]]
- defines:: [[openspec:obsidian-links#Dropping a task on a note]]

Dragging does the same in both directions. Text from a note dropped on the view goes through the clipboard's paste with the place under the pointer as its target ([[packages/plugin/src/view/task/textDrop.ts#takeTextDrops]]). A task dropped on a note inserts the link that replacing a selection writes, through Obsidian's `editor-drop` event ([[packages/plugin/src/noteDrop.ts#dropTasksOnNote]]).
- defines:: [[openspec:task-capture#Not offered in list files]]
- defines:: [[openspec:task-capture#Capture on phones]]

### Links that add tasks

`obsidian://quiet-tasks` links open a section, a list, a task or a tag filter, or add a task from quick-add text, for phone shortcuts, launchers and bookmarklets.

`?add=` with `list`, `note` and `link` opens the prefilled dialog, or adds the task at once when "Add tasks from links without asking" is on and the list exists; the first adding link asks ([[decisions#Links ask before adding]]). Texts are cleaned of line breaks and trailing block ids, and only web addresses and wikilinks are taken as links ([[packages/plugin/src/features/obsidian-links/uri.ts#cleanLinkTarget]]).

- defines:: [[openspec:obsidian-links#Link action]]
- defines:: [[openspec:obsidian-links#Opening from a link]]
- defines:: [[openspec:obsidian-links#Adding from a link]]
- defines:: [[openspec:obsidian-links#Adding without asking]]
- defines:: [[openspec:obsidian-links#First link that adds a task]]
- defines:: [[openspec:obsidian-links#Text from links]]

### Default list for incoming tasks

Tasks from external apps, links and the plugin API that name no list go to the one list chosen in the settings (`incomingTaskList`), "Inbox" at first. Its file is created with the first such task.

[[packages/shared/task-store/src/store.ts#TaskStore#incomingList]] reads the setting, [[packages/shared/task-store/src/store.ts#TaskStore#ensureList]] creates the list once even for tasks arriving together, and [[packages/plugin/src/entry.ts#outsideList]] decides between it and a named list. The "New task" dialog shows a list that does not exist yet and creates it on "Create task" only. Reasons: [[decisions#One fixed list for tasks from outside]].

- defines:: [[openspec:task-lists#Default list for incoming tasks]]

### Quick add

Natural-language parsing of a new task's text: tags, dates, weekdays, times, repeat rules and priority words are recognized, removed from the title and applied to the task.

Keywords exist in English, Chinese and German (German is opt-in) and only count as whole words; numeric dates, `HH:MM` times and `#tags` work in every language setting, while `3pm`, `下午3点`, `15 Uhr` and `9.12.` need their language. The "New task" dialog previews what was recognized as chips while the user types. If only keywords were typed, the whole input is the title.

A click on a chip switches it off, so that its words stay in the title, or on again ([[decisions#Preview chips switched off keep their words]]). The field holds what is off and passes it on when the task is saved.

Weekday names take a prefix: `this friday` / `本周五` / `diesen Freitag` is the coming Friday, today included; `coming friday` / `kommenden Freitag` the next one after today; `next friday` / `下周五` / `nächsten Freitag` the Friday of the next Monday-to-Sunday week.

`每周一` or `every monday` makes a weekly task on that weekday: it sets the rule `every week` and the date to the next such weekday, today included.

Links stay in the title untouched, and only the text around them is parsed: `Call [[Plan 12/9 review|plan]] tomorrow` is dated tomorrow, not December 9. See [[decisions#Links are opaque to quick add and tags]].

Other inline fields such as `[slot:: tomorrow 9:00]` stay untouched the same way ([[decisions#Unread inline fields are opaque]]), and so do template placeholders `{{…}}` ([[decisions#Placeholders are kept beside the values]]).

An estimate (`est 2h`, `预计2小时`), people (`waiting for Alice`), blockers (`blocked by [[Plan slides]]`) and links (`link: [[Note]]`) are recognized after a keyword or in their written form. A blocker without a block id names an open task by its title; adding the task gives that task a block id in the same undo step. See [[decisions#Quick-add fields by keyword or written form]].

- defines:: [[openspec:quick-add-parsing#Recognized languages]]
- defines:: [[openspec:quick-add-parsing#Whole-word keywords]]
- defines:: [[openspec:quick-add-parsing#Title fallback]]
- defines:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
- defines:: [[openspec:quick-add-parsing#Blockers by title]]
- defines:: [[openspec:quick-add-parsing#Live preview]]
- defines:: [[openspec:quick-add-parsing#Switching chips off]]
- defines:: [[openspec:quick-add-parsing#Parts switched off]]
- defines:: [[openspec:quick-add-parsing#Weekly repeat on a weekday]]
- defines:: [[openspec:quick-add-parsing#German keywords and formats]]
- defines:: [[openspec:quick-add-parsing#Links in the text]]
- defines:: [[openspec:quick-add-parsing#Inline fields in the text]]
- defines:: [[openspec:quick-add-parsing#Template placeholders in the text]]

### Context defaults

The values a new task starts with, taken from where it was created: the shown day, list, quadrant, hour slot, repeat column or active tag, otherwise the list used for the previous new task.

Tasks from outside the plugin's own views start with [[task-lifecycle#Task lifecycle#Creating a task#Default list for incoming tasks]] instead.

In the timeline, an empty hour gives its day and hour, the empty part of a day's "All day" strip its day without a time.

The "Add task" line takes its card's list or day and the active tag. On a day card the list is the one its chip shows: an active list filter's, otherwise the previous new task's, otherwise the first list ([[packages/plugin/src/view/context.svelte.ts#QxViewContext#filterOrLastList]]). Values typed in the text win, and tags are combined.

"New task" in the menu of a context takes the context's default list and, if needed, its first tag; see [[view#Contexts]].

A deadline typed in the text (`due friday`, `周五前`) is the task's deadline and leaves the place's date in place: `Report due friday` on Monday's card is dated Monday with the deadline on Friday. In the "New task" dialog it wins over the "Deadline" input, which the date presets don't change.

Then the chosen list's defaults apply ([[data-model#List#List defaults]]): its default date when neither the text nor the place gives one and the place is not "Unscheduled", and its default tags, combined ignoring case. The "New task" dialog fills them into its fields, where the user can remove them, and takes out what it filled in when another list is chosen; elsewhere [[packages/shared/task-store/src/store.ts#TaskStore#addTask]] applies them. They act once, on new top-level tasks: moving, subtasks, next occurrences, imports and lines typed into the file get none.

- defines:: [[openspec:main-view#Context defaults for new tasks]]
- defines:: [[openspec:new-task-dialog#Presets from the context]]
- defines:: [[openspec:matrix-board#New task in a quadrant]]
- defines:: [[openspec:inline-add-row#Defaults from the card]]
- defines:: [[openspec:new-task-dialog#List defaults in the dialog]]
- defines:: [[openspec:task-operations#Adding a task]]
- defines:: [[openspec:task-operations#List defaults apply to new top-level tasks only]]
- defines:: [[openspec:quick-add-parsing#Deadlines]]
- defines:: [[openspec:new-task-dialog#Deadline in the dialog]]

## Editing a task

Changing any attribute in the detail drawer, by renaming a row in place or from a menu saves the list file at once. An empty title is ignored.

Date and time inputs save only when they are left, so a half-typed date is never written.

A title edited in its row understands quick add: tags anywhere, the rest in the text added at the end. [[packages/shared/task-parser/src/quickAdd/titleEdit.ts#parseTitleEdit]] reads it and [[packages/shared/task-store/src/store.ts#TaskStore#editTitle]] applies it as one undo step. The title in the details stays plain text. See [[decisions#Quick add in an edited title reads its end]].

- defines:: [[openspec:task-operations#Editing a task]]
- defines:: [[openspec:task-operations#Quick add in an edited title]]
- defines:: [[openspec:quick-add-parsing#Editing a title]]
- defines:: [[openspec:task-detail#Saving date and time inputs]]

## Closing and reopening

Completing sets `[x]` and today's `✅` date; failing sets `[-]` and today's `❌` date. Reopening removes the status and the date. Completing (not failing) a repeating task also creates its next occurrence.

A click on the circle completes any task that counts as open, whatever its status, and reopens a closed one as `[ ]`. Any other status is set from the status menu ([[view#Task row#Status menu]]): only a status of the type Completed writes `✅` and creates the next occurrence, only Failed writes `❌`, any other removes the date. Moving between two closed statuses keeps the date; setting the status a task has changes nothing.

Adding a person under "Waiting for" in the plugin also sets the first Waiting status of an open task; "Answer received" and removing the last person set `[ ]` again, in the same undo step ([[decisions#Waiting actions set the status]]).

The next occurrence keeps the distance between date and deadline; a deadline-only task repeats from its deadline. A multi-day task keeps its length, and subtasks their priority.

Completing or failing the task of a running focus session ends the session and adds its time to the task in the same step; deleting it keeps the session in the focus log only.

- defines:: [[openspec:task-operations#Completing, failing and reopening]]
- defines:: [[openspec:task-statuses#Setting a status]]
- defines:: [[openspec:waiting-for#Waiting status from the waiting actions]]
- defines:: [[openspec:task-operations#Next occurrence of repeating tasks]]
- defines:: [[openspec:task-operations#Deadline of the next occurrence]]
- defines:: [[openspec:focus-timer#Closing or deleting the focused task]]

## Rescheduling

Giving a task another date: from the task menu, the drawer's quick date buttons, a drop on a day, a task of a day, a calendar day or an hour slot, or a batch action. Moving later adds to the postponed counter; moving earlier resets it.

From the task menu, a command or a batch action, a completed or failed task gets the day as its completion date instead ([[decisions#Date moves of completed tasks change the completion date]]). So does one dropped on a day ([[decisions#A completed task dropped on a day is completed that day]]).

None of them moves a [[data-model#Task dates#Deadline]], also when the new date is after it. A deadline-only task gets the day as its date and keeps its deadline; as for any first date, this is no postponement.

Every one of them removes a [[data-model#Task dates#Proposed time]] together with its mark; a chosen time stays. A drop on an hour slot sets a time of the user's choice, so it keeps the time it sets and only drops the mark.

- defines:: [[openspec:task-operations#Postponed counter on rescheduling]]
- defines:: [[openspec:task-operations#Proposed times belong to their day]]
- defines:: [[openspec:task-detail#Quick date buttons]]
- defines:: [[openspec:planning-boards#Schedule interactions]]
- defines:: [[openspec:task-operations#Deadlines are never moved by rescheduling]]
- defines:: [[openspec:task-operations#Planning a deadline-only task]]
- defines:: [[openspec:task-operations#Dropping a completed task on a day]]

"This weekend" means the coming Saturday, or today on a Saturday, wherever it is offered: the drawer's "Weekend" button and the quick-add word `weekend` / `周末` both use [[packages/shared/utilities/src/dates.ts#nextSaturday]], so they always pick the same day.

Quick add also knows `next weekend` / `下周末`, the same day as `next saturday`: the Saturday of the next Monday-to-Sunday week. `coming weekend` is the next Saturday after today (1–7 days ahead). On a Saturday both give the Saturday a week later, while `weekend` gives today; on a Sunday all three give the coming Saturday.

`this weekend` / `本周末` / `这周末` in quick add differs from `weekend` only on a Sunday: Sunday still belongs to this weekend, so it gives today, while `weekend` gives the next Saturday.

### Auto-postpone

When the lists first load after Obsidian starts and when the day changes, every open overdue task, subtasks included, gets today's date and its overdue days are added to its postponed counter.

Shelved, blocked and waiting tasks keep their date: a task that could not be done collects no postponed days for it ([[decisions#Blocked and waiting tasks keep their date]]). Only the waiting field counts here: a task with just a Waiting status is postponed like any open task ([[decisions#A waiting status is postponed like any open task]]). A task of the type Other is never overdue and keeps its date.

Day-off tasks keep their dates, and days off are not added to a moved task's counter ([[decisions#Days off are not postponed days]]).

Only the date moves: a task keeps its deadline, also once the date passes it, and a deadline-only task is never moved.

It runs in the plugin, so it does not need the view to be open, and a notice says how many tasks were moved. It is on by default and can be turned off in the settings. It is not an undo step, but it is logged, and "Revert" on its entry sets the dates back after turning the setting off ([[decisions#Reverting auto-postpone turns it off]]). A proposed time of a moved task is removed with its mark, also outside the undo history, since the user did not choose it; a chosen time stays. See [[decisions#Auto-postpone overdue tasks]] and [[decisions#Day rollover in the plugin]].

Because the plugin postpones overdue tasks as it starts, an overdue repeating task already has today's date when it is completed, so its next occurrence is counted from today, not from its old date. The recurrence spec's scenarios for overdue tasks hold only with auto-postpone off.

- defines:: [[openspec:task-operations#Automatic postponing of overdue tasks]]
- defines:: [[openspec:main-view#Day rollover]]
- -contradicts:: [[openspec:recurrence#Next occurrence date]] {reason: "overdue repeating tasks are moved to today before completion, so their next date is counted from today", ticket: "bugs-to-fix.md"}

## Blockers and waiting

The rows "Blocked by" and "Waiting for" of the detail drawer make an open task wait for another task or for people; "Follow up" and "Answer received" in its menu handle waiting tasks.

Picking a blocker writes its block id, if it has none, and the link in one undo step, also across two lists ([[packages/shared/task-store/src/store.ts#TaskStore#addBlocker]]). The suggestions are the open top-level tasks, the task's own list first, without the task, its parent, its blockers and the tasks it blocks ([[packages/shared/task-store/src/store.ts#TaskStore#blockerCandidates]]). The first person sets the since date to today; "Follow up" gives a date and nothing else, "Answer received" removes both fields. Completing, failing or deleting the last open blocker of a task shows "… is now unblocked" ([[decisions#Follow up sets a date and nothing else]]).

- defines:: [[openspec:task-dependencies#Choosing blockers]]
- defines:: [[openspec:task-dependencies#Notice when a task is unblocked]]
- defines:: [[openspec:waiting-for#Marking a task as waiting]]
- defines:: [[openspec:waiting-for#Follow up and answer received]]

## Moving and reordering

A task moves to another list with its subtasks and note, from the menu, the drawer's list selector, a drop on a list or column, or a batch action. Dropping it on a row or a day places it in manual order.

A task of another day (or a shelved one) dropped on a row of a day card is also rescheduled to that day, in the same undo step: [[packages/shared/task-store/src/store.ts#TaskStore#rescheduleIntoDay]] gives it the date as [[packages/shared/task-store/src/store.ts#TaskStore#postpone]] does and numbers the day with it before that row.

Dropping on a matrix quadrant, a column of "Recurring", a card of "Waiting for" or the shelf is also a move in this sense: it rewrites the task's fields ([[decisions#A drop does what its card stands for]]). On every board a subtask can be dragged before another subtask, or onto a task to become its last subtask, also into another task or list. A top-level task dropped on the right half of another top-level task's row, or among its shown subtasks, becomes its subtask in the same way ([[packages/shared/task-store/src/store.ts#TaskStore#nestTasks]], see [[decisions#Nest a task on the right half of a row's line]]). Drag and drop makes a subtask a top-level task on the left half of a top-level task's line and on cards that are not lists, such as a day or a quadrant; the menu and the drawer can too. "Move to new task" in a subtask's menu ([[packages/shared/task-store/src/store.ts#TaskStore#moveToNewTask]]) wraps it in a copy of its parent, inserted right after its top-level task; the copy leaves out the estimate, time spent, links, blockers and people waited for.

- defines:: [[openspec:task-operations#Moving tasks between lists]]
- defines:: [[openspec:task-operations#Manual order within lists]]
- defines:: [[openspec:task-operations#Manual order within a day]]
- defines:: [[openspec:task-operations#Manual order of subtasks]]
- defines:: [[openspec:task-operations#Making a task a subtask by drag and drop]]
- defines:: [[openspec:task-operations#Dropping a task among subtasks]]
- defines:: [[openspec:task-operations#Drops that set what a card stands for]]
- defines:: [[openspec:task-operations#Notice of the switch to manual sorting]]
- defines:: [[openspec:task-rows#Drop area hints]]
- defines:: [[openspec:task-operations#Moving a subtask to a new task]]
- defines:: [[openspec:matrix-board#Changing priority by drag and drop]]

### Keyboard moves

Alt+↑ and Alt+↓ move the selected task one place in its card, as a drop on the neighbouring row does; see [[decisions#Keyboard moves do what a drop does]].

At the edge of a card a fresh key press moves the task into the next day card, list section, kanban column or "Unscheduled" group ([[decisions#Card edges are crossed on a fresh key press]]); a held key stops there. Subtasks move among their open siblings on every board. In batch mode the selected tasks of one card move as a block and batch mode stays on. In "Matrix" the keys move the task to the next or previous quadrant ([[decisions#Alt+↑/↓ change the quadrant in the matrix]]). "Recurring", "My month", "Schedule", "Waiting for", "Goals" and the timeline answer with a notice. The commands "Move selected task up" and "down" do the same, for hotkeys of the user's choice ([[view#Commands]]). [[packages/plugin/src/view/task/keyMove.ts#moveSelection]] finds the card and the neighbours from the shown rows and calls [[packages/shared/task-store/src/store.ts#TaskStore#moveBlock]], [[packages/shared/task-store/src/store.ts#TaskStore#reorderDayBlock]], `rescheduleIntoDay`, `reorderSibling` or [[packages/shared/task-store/src/store.ts#TaskStore#batchSetPriority]].

- defines:: [[openspec:task-operations#Moving tasks with the keyboard]]
- defines:: [[openspec:task-operations#Keyboard moves across cards]]
- defines:: [[openspec:task-operations#Keyboard moves of subtasks]]
- defines:: [[openspec:task-operations#Keyboard moves of a batch selection]]
- defines:: [[openspec:matrix-board#Changing priority with the keyboard]]

### Indenting with the keyboard

Alt+→ makes the selected task the last subtask of the task shown above it in its card, Alt+← puts a subtask right after the task it belongs to. See [[decisions#Alt with the arrow keys indents]].

[[packages/plugin/src/view/task/keyIndent.ts#indentSelection]] calls the store's `nestTasks`, [[packages/plugin/src/view/task/keyIndent.ts#unindentSelection]] the operations of a drop on a day card or in a list, so both follow the rules of dragging. They act on a batch selection of one card, or of one task's subtasks, too.

- defines:: [[openspec:task-operations#Indenting tasks with the keyboard]]
- defines:: [[openspec:task-operations#Unindenting subtasks with the keyboard]]

### Moving while typing

The same keys move the task whose title is edited in its row, and in an "Add task" or "Add subtask" field the place where the typed task is added.

[[packages/plugin/src/view/inlineKeys.ts#onInlineMoveKey]] decides which of the two a key is for; the Scopes of the Quiet Tasks view and the Today panel and the fields themselves call it. [[packages/plugin/src/view/host.svelte.ts#TaskHost#moveTitleEdit]] moves the edited task and puts the field back ([[decisions#The edited title belongs to the host]]), [[packages/plugin/src/view/host.svelte.ts#TaskHost#carryAddRow]] finds the next add field from the shown rows ([[decisions#Carrying the add field]]).

Where "Tab and Shift+Tab indent tasks" is on for the device, Tab and Shift+Tab act as Alt+→ and Alt+← here and on selected tasks ([[packages/plugin/src/view/inlineKeys.ts#tabMoveOf]], [[packages/plugin/src/view/keyboard.ts#onTabKey]]; see [[decisions#Tab indents only when turned on]]).

- defines:: [[openspec:task-operations#Tab as an indent key]]
- defines:: [[openspec:task-operations#Moving a task while its title is edited]]
- defines:: [[openspec:inline-add-row#Moving the field with the keyboard]]

## Clipboard

Ctrl/Cmd+X, C and V cut, copy and paste the selected task or the batch selection; the clipboard holds them as task lines of a list file, so they can go into a note and come back.

A copy leaves out the block id, the postponed counter, the manual order and the created date ([[decisions#A copy is a new task]]); [[packages/shared/task-parser/src/format/clipboard.ts#clipboardText]] writes it. A cut only marks the rows until the paste moves the tasks ([[decisions#A cut changes nothing until it is pasted]]); Escape, another cut or copy, a changed clipboard or a vanished task ends it. A paste goes right after the selected task, in its card, and the card sets the date, list, flags or hour as a drop there does ([[decisions#Paste lands after the selected task]]); [[packages/shared/task-store/src/store.ts#TaskStore#pasteTasks]] does it in one undo step. Text from outside is pasted only when every top-level line has a checkbox ([[packages/shared/task-parser/src/format/clipboard.ts#parseClipboardTasks]], [[decisions#Checkbox lines are pasted without a preview]]). The keys go through the view's clipboard events ([[decisions#Clipboard events instead of key handlers]]); the menus and the batch bar use the asynchronous clipboard API, see [[constraints#System clipboard access]].

- defines:: [[openspec:task-clipboard#Copying tasks]]
- defines:: [[openspec:task-clipboard#Clipboard text of tasks]]
- defines:: [[openspec:task-clipboard#Cutting tasks]]
- defines:: [[openspec:task-clipboard#Pasting cut tasks]]
- defines:: [[openspec:task-clipboard#Pasting copied tasks]]
- defines:: [[openspec:task-clipboard#Paste target]]
- defines:: [[openspec:task-clipboard#Paste position]]
- defines:: [[openspec:task-clipboard#Pasting task lines from outside]]
- defines:: [[openspec:task-clipboard#Browser clipboard keys kept]]
- defines:: [[openspec:task-clipboard#Clipboard controls]]
- defines:: [[openspec:task-clipboard#Clipboard failures]]

## Duplicating a task

"Duplicate" in the task menu, the menu of a batch selection, the batch bar and the command "Duplicate selected task" puts an open copy of each task right after it, as one undo step.

The copy keeps what was planned and drops what happened to the original ([[decisions#A duplicate is the same task, open again]]): [[packages/shared/task-store/src/tasks/edit.ts#copyForDuplicate]] makes it next to the clipboard's copy, and [[packages/shared/task-store/src/store.ts#TaskStore#duplicateTasks]] inserts each copy after its original, a subtask's copy under the same parent. A selected subtask of a selected task is copied with its parent only, by the same rule as moving and deleting. The menu, the bar and the command share [[packages/plugin/src/view/task/actions.ts#duplicateTask]] and [[packages/plugin/src/view/task/actions.ts#batchDuplicate]]; the activity log records the step as "Duplicated".

- defines:: [[openspec:task-operations#Duplicating tasks]]
- defines:: [[openspec:commands#Selected task commands]]
- defines:: [[openspec:commands#Task commands in batch mode]]

## Deleting a task

Deleting removes the task's lines, subtasks and note included, without asking; undo and "Recently deleted" are the safety nets.

Before the lines are removed, the task is added to the [[data-model#Deleted tasks file]] (unless "Keep deleted tasks" is "Off"), one entry per task also for a batch delete; see [[decisions#Keeping before deleting]]. Tasks removed outside the plugin and the tasks of a deleted list are not kept.

- defines:: [[openspec:task-operations#Deleting tasks]]
- defines:: [[openspec:recently-deleted#Keeping deleted tasks]]

### Restoring a deleted task

"Restore" in "Recently deleted" appends a kept task to the end of its list, creating the list again if it is gone; a subtask goes under the first task titled like its parent. "Restore to list" picks the list.

The entry leaves the deleted tasks file, and restoring is an undo step of its own. "Delete forever" and "Empty" remove entries for good and are not undoable. See [[decisions#Restored tasks go to the end of their list]] and [[decisions#Missing list created again on restore]]. Code: [[packages/shared/task-store/src/store.ts#TaskStore#restoreDeleted]], [[packages/shared/task-store/src/store.ts#TaskStore#purgeDeleted]].

- defines:: [[openspec:recently-deleted#Restoring a deleted task]]
- defines:: [[openspec:recently-deleted#Removing deleted tasks for good]]

## Batch actions

In batch mode the user selects several tasks, subtasks included, and completes, reschedules ("Today", "Tomorrow"), moves, duplicates, cuts, copies or deletes them at once, as a single undo step.

Actions, drops, cut, copy and paste keep batch mode and the selection, so several can follow each other; only the user ends it ([[decisions#Only the user ends batch mode]]).

- defines:: [[openspec:task-operations#Batch actions]]
- defines:: [[openspec:task-rows#Batch mode]]
- defines:: [[openspec:task-rows#Leaving batch mode]]
- defines:: [[openspec:task-rows#Select all tasks of a card]]
- defines:: [[openspec:task-rows#Select all from a card's menu]]

A checkbox in each card header (day card, "Shelved tasks" card, list section, column, quadrant) selects or deselects every row the card shows at once, or would show when expanded if the card is collapsed. Completed tasks in a collapsed completed group are left out; [[packages/plugin/src/view/task/group.ts#groupRowIds]] computes them with the same rules the card uses to render its rows.

"Select all" in the card's menu does the same and turns batch mode on first if needed ([[decisions#Select all in the menus of cards]]); in the menu of a list's title it takes all rows of the page ([[packages/plugin/src/view/boards/listPage.ts#listPageRowIds]]).

### Task menu of a selection

In batch mode, the task menu of a selected row acts on the whole selection, like the batch bar; the menu of an unselected row, or of the only selected one, stays the usual one.

- defines:: [[openspec:task-rows#Task menu of a batch selection]]
- defines:: [[openspec:task-operations#Batch bar menu]]

[[packages/plugin/src/view/task/row.ts#openTaskMenu]] asks [[packages/plugin/src/view/task/batchSelect.ts#menuActsOnBatch]] which menu to build. The batch bar's `⋯` opens the batch menu for any selection. It leaves out "Open file", offers "Duplicate" for the whole selection, opens [[task-lifecycle#Batch actions#Details of a selection]] with "Edit details" and the tags of the selection with "Modify tags…" ([[view#Task row#Modify tags]]), and adds "Reopen" next to "Mark complete" and "Mark failed" when the selection mixes open and closed tasks, backed by the store's `batchFail` and `batchReopen`. The batch menu and the bar run their actions through [[packages/plugin/src/view/task/batchSelect.ts#runBatch]], so each is one undo step, ends batch mode and reports a count. The usual menu never ends batch mode, so a single selected task can be edited or rescheduled without losing the selection; deleting it only drops it from the selection of every view.

"Edit details" in the usual menu opens the detail drawer in batch mode too, over the kept selection.

- defines:: [[openspec:task-rows#Edit details in batch mode]]

Turning batch mode on closes the drawer ([[packages/plugin/src/view/task/batchSelect.ts#setBatchMode]]); the drawer itself no longer checks batch mode, only whether a task is open. In batch mode rows are highlighted by `ctx.batchIds` alone, `↑`/`↓` don't open tasks, and Escape closes the drawer before it leaves batch mode.

### Details of a selection

"Edit details" in the batch bar and the batch menu opens a panel, in the place of the detail drawer, with the fields of the task details for all selected tasks; "Apply" changes them in one undo step. See [[decisions#Batch details apply at once]].

[[packages/plugin/src/view/task/actions.ts#batchEditDetails]] puts the ids into `ctx.batchDetail`, for which `Body.svelte` shows `BatchDetail.svelte`. The panel collects only the fields the user changed into a [[packages/shared/task-store/src/batchEdit.ts#BatchEdit]]. [[packages/shared/task-store/src/store.ts#TaskStore#batchEdit]] computes each task's new fields on a copy with [[packages/shared/task-store/src/batchEdit.ts#editedCopy]], which uses the same `applyPatch` and `rescheduleTask` as single edits, then records one step for the tasks that differ.

Setting `ctx.selectedId` clears `ctx.batchDetail`, so the drawer and the panel are never open together; `QxApp.svelte` clears it when the view's batch selection is another one. `keyboard.ts` and `clipboard.ts` keep the board's keys away while it is set, and [[packages/plugin/src/commands.ts#taskTarget]] leaves the task commands without a target: a dialog did that by itself. See [[decisions#Batch details in the place of the drawer]].

However the panel closes, `BatchDetail.svelte` hands what was entered to [[packages/plugin/src/view/task/batchDraft.ts#showDiscardNotice]] as it is torn down, unless it was applied. A click on that notice sets `ctx.batchDetail` again with the draft, from which the new panel starts.

- defines:: [[openspec:task-detail#One details panel at a time]]
- defines:: [[openspec:task-detail#Returning to discarded batch changes]]
- defines:: [[openspec:task-operations#Editing several tasks at once]]
- defines:: [[openspec:task-detail#Batch details panel]]
- defines:: [[openspec:task-detail#Mixed fields in the batch details]]
- defines:: [[openspec:task-detail#Tags, goals, blockers and people of several tasks]]
- defines:: [[openspec:task-detail#Applying the batch details]]

### Dragging a selection

In batch mode rows stay draggable. A selected row drags the whole selection, with the same rule as the task menu; an unselected row, or the only selected one, drags alone and batch mode stays on.

- defines:: [[openspec:task-rows#Dragging a batch selection]]
- defines:: [[openspec:task-operations#Dragging a batch selection]]

The drops are those of [[task-lifecycle#Task lifecycle#Moving and reordering]], applied to every task the menu would act on ([[task-lifecycle#Task lifecycle#Batch actions#Task menu of a selection]]). At `dragstart` the drag attachments ask [[packages/plugin/src/view/task/batchSelect.ts#menuActsOnBatch]] and keep the selection in `ctx.draggingGroup`: outermost tasks only ([[packages/shared/task-store/src/store.ts#TaskStore#outermostIds]]), in display order, since a selected subtask of a selected task travels with it. Only tags and contexts in the sidebar take the whole selection instead, those subtasks included ([[decisions#A task dropped on a context gets its first tag]]). Each drop target that takes a task hands the group to one store operation, run through [[packages/plugin/src/view/task/batchSelect.ts#runBatchOn]], so a drop is one undo step. A drop on the board or the sidebar keeps batch mode and the selection, so the same tasks can be dragged on. The operations: [[packages/shared/task-store/src/store.ts#TaskStore#batchMoveTo]] for lists and list order, [[packages/shared/task-store/src/store.ts#TaskStore#batchRescheduleIntoDay]] for day cards, [[packages/shared/task-store/src/store.ts#TaskStore#batchMoveSubtasks]] for subtask targets, and [[packages/shared/task-store/src/store.ts#TaskStore#applyDrop]] for cards that set a field (quadrants, columns of "Recurring", cards of "Waiting for", the shelf, sidebar tags and contexts) and [[packages/shared/task-store/src/store.ts#TaskStore#dropInTimeline]] for hours. A group dropped next to one of its own tasks lands before the first task after it that is not in the group.

A single dragged subtask is refused by lists, except on the left half of a top-level task's line; days, hours and the other cards make it a top-level task ([[decisions#A drop does what its card stands for]]). A group is taken there ([[packages/plugin/src/view/task/dragDrop.ts#refusesTopLevelDrop]]); [[packages/plugin/src/view/task/dragDrop.ts#dropGroupInList]] first asks in a dialog (`SubtasksToTopLevel.svelte`, via `SubtasksToTopLevelModal`) that lists the subtasks it would turn into top-level tasks, unless the setting `confirmSubtasksToTopLevel` is off. On a task row a group of nothing but subtasks keeps the subtask meaning (made a subtask of that task, or placed among its subtasks), except on the left half of a top-level task's line, where it becomes top-level tasks after the same dialog. A group with a top-level task is placed among the subtasks of a task like a group of subtasks.

### Range selection

Batch selection follows the Nautilus file manager: Ctrl+Click toggles a row and makes it the anchor, Shift+Click selects only the rows from the anchor to the clicked row.

- defines:: [[openspec:task-rows#Batch range selection]]

Outside batch mode, Shift+Click or Ctrl+Click on a row, top-level task or subtask, turns batch mode on and selects that row as a plain Click would, making it the anchor, so a second Shift+Click already selects a range ([[packages/plugin/src/view/task/batchSelect.ts#enterBatchWith]]).

- defines:: [[openspec:task-rows#Enter batch mode with Shift+click or Ctrl+click]]
- defines:: [[openspec:task-rows#Enter batch mode from a card header]]

The same clicks on a card's header turn batch mode on and select the rows of its "select all" checkbox. The attachment [[packages/plugin/src/view/task/batchSelect.ts#batchHead]] listens on the header element itself, so it runs before Svelte's delegated handlers and can keep the card from collapsing; clicks on controls in the header, and on cards without rows, pass through. It sets no anchor.

Ctrl+Shift+Click gives that range the anchor's state and leaves the other rows alone, so it adds a range when the anchor is selected and removes one when it isn't. Range clicks keep the anchor, Cmd stands in for Ctrl on macOS, and a range click without an anchor on the board is a plain toggle. A plain Click toggles like Ctrl+Click (the default on phones), so single rows can be picked without a modifier key; the setting "Click selects a single task in batch mode" ([[settings#Settings and language#Settings]]), where it is on for the device (by default on desktop), makes it select only the clicked row, as in Nautilus. Clicks on a row's checkbox always toggle, and so do clicks in the area around it (from the row's left edge to 20 px past the left edge of the title text, [[packages/plugin/src/view/task/batchSelect.ts#inCheckboxArea]]), so a click that just misses the small checkbox doesn't select only that row. The anchor lives in `ctx.batchRange`; rows are taken from the DOM, so a range follows whatever the board shows. See [[packages/plugin/src/view/task/batchSelect.ts#batchClick]], called from `TaskRow.svelte`.

### Subtasks in a selection

Subtask rows get batch checkboxes too and are selected one by one; a selected subtask moved or deleted with its selected parent stays under it.

- defines:: [[openspec:task-rows#Batch selection of subtasks]]
- defines:: [[openspec:task-operations#Batch actions on subtasks]]

A range ([[task-lifecycle#Batch actions#Range selection]]) takes in rows of the kind of its ends: only top-level rows between two top-level rows (as before subtasks were selectable), only shown subtasks between two subtasks, and every shown row when one end is a top-level row and the other a subtask; [[packages/plugin/src/view/task/batchSelect.ts#batchClick]] picks the rows from the DOM. The card header's checkbox still selects top-level rows only. The store's `batchMove` and `batchDelete` first drop selected tasks that lie inside another selected task ([[packages/shared/task-store/src/store.ts#TaskStore#outermostHits]]), so they travel with it and count once; the other batch actions change each selected task on its own. Shelving skips subtasks: the bar and the batch menu offer it only for a selection with a top-level task.

### Selection per view

Each view keeps its own batch selection while batch mode is on; leaving batch mode clears all of them. Counts and actions cover only the selected tasks the board shows.

- defines:: [[openspec:task-rows#Batch selection per view]]
- defines:: [[openspec:task-rows#Selection count chips]]

A view is a section, or a list opened on its own; [[packages/plugin/src/view/context.svelte.ts#QxViewContext#batchViewKey]] names it. `ctx.batchIds` reads the current view's set from `ctx.batchSelections` (an empty set until something is selected there), and changes go through `batchSelectionForEdit()`, which creates the set in an event handler: a set created while a component computes a derived value is not tracked by it. The Shift+click anchors live per view in `ctx.batchRanges`. [[packages/plugin/src/view/task/batchSelect.ts#setBatchMode]] clears both.

The bar's count, the batch bar's actions, the batch task menu and a dragged selection use [[packages/plugin/src/view/task/batchSelect.ts#batchSelection]]: the selected tasks whose own row, or an ancestor's, is in `ctx.boardTaskIds`, the rows of the board's cards that each board reports for "Matches in other views" (collapsed cards and completed groups included). So a task hidden by a search or filter, or moved off the board, stays selected but is neither counted nor changed. Deleting a task with the usual menu drops it from every view's selection.

The "N tasks selected" chips (`task/BatchChip.svelte`) count with [[packages/plugin/src/view/task/batchSelect.ts#selectedInTrees]]: a card header passes the card's rows, a task row its subtasks, so a row's chip leaves the row itself out.

### Global selection

With "Batch selection" set to "All views", all views share one batch selection, and batch actions change every selected task, shown or not. The header counts them next to the batch button.

- defines:: [[openspec:task-rows#Global batch selection]]

[[packages/plugin/src/view/context.svelte.ts#QxViewContext#batchViewKey]] then returns one key, `global`, for every view, so the per-view machinery holds a single set and anchor. [[packages/plugin/src/view/task/batchSelect.ts#batchSelection]] skips the board filter in that scope and returns every selected task still in the store, in store order; the bar, the batch task menu and dragging all take it from there. `Header.svelte` shows its length as a `.qx-header-batch-chip` outside the collapsible buttons, so it stays when the batch button folds into the menu.

The view keeps the scope it last saw in `ctx.batchScope`. Changing the setting triggers a store update; `ctx.refresh()` then sees the new scope, clears every selection and anchor and switches over, so a change made in the settings tab, or in `data.json` outside the plugin, reaches an open view without mixing selections of both scopes. A control for the scope in the view itself is the deferred change `batch-selection-scope-control`.

## Undo

Up to 30 steps of task changes made in the plugin can be undone. Each step restores the affected list files to their earlier content.

Deleting a list is a step too: it brings back the file, color, icon, place and pin ([[decisions#Deleting a list is an undo step with its settings]]). Deleting a folder is one step for all its lists ([[decisions#Deleting a folder spares other files]]). A step that cannot be written stays and a notice says so.

Creating a list, renaming a list, renaming or moving a folder, settings, auto-postpone and updating or removing the list figures in all lists are not undoable. See [[decisions#Undo by file snapshots]]. Earlier steps follow a renamed list or folder ([[decisions#Folders are renamed in the vault]]). Recording a focus session is one step that restores the list file; the focus log keeps the session.

Undoing a deletion also takes its entries out of the deleted tasks file, and undoing a restore puts the entry back with its original time; see [[decisions#Undo changes the deleted tasks file by entry]].

- defines:: [[openspec:recently-deleted#Undoing deletions and restores]]
- defines:: [[openspec:task-lists#Undoing a list deletion]]
- defines:: [[openspec:task-lists#Undoing a folder deletion]]

The list figures written by a save are part of that save's file text, so undoing a step restores the figures from before it too ([[decisions#Computed list figures in the frontmatter]]).

A run of keyboard moves of the same tasks is one step: the step keeps the snapshots taken before the first move and gains the files later moves touch ([[decisions#A run of keyboard moves is one undo step]]).

- defines:: [[openspec:task-operations#Undo of keyboard moves]]

"Apply" of a "Fit my day" preview is one step for all its tasks and lists, labeled "fit my day (N tasks)"; "Move to tomorrow" for the tasks that did not fit is a step of its own, so undoing "Apply" never moves dates and undoing the move never touches times ([[packages/shared/task-store/src/store.ts#TaskStore#applyTimetable]]).

- defines:: [[openspec:task-operations#Applying a proposed timetable]]

- defines:: [[openspec:task-operations#Undo]]
- defines:: [[openspec:task-operations#Undo access and scope]]

### List of recent actions

Hovering over the header's "Undo" button, long-pressing it or pressing ↓ on it lists the last five undo steps. Choosing one undoes it and every newer one; a link opens "Activity" for the rest.

`UndoButton.svelte` shows [[packages/shared/task-store/src/store.ts#TaskStore#recentUndoSteps]] and hands the chosen step to [[packages/plugin/src/view/undoNotice.ts#undoThrough]], which shows one notice for all of them. [[packages/plugin/src/view/header/undoList.ts#HoverIntent]] opens the list after 350 ms, so crossing the header opens nothing, and keeps it open while the pointer crosses the gap to it; touch pointers are ignored there, since a tap "enters" the button too. [[packages/plugin/src/view/header/undoList.ts#placeBelow]] positions it in the header. See [[decisions#Choosing an older action undoes the newer ones too]].

- defines:: [[openspec:task-operations#List of recent actions at the Undo button]]

### Undo notice on touch devices

On touch devices an action from a row (its circle, a swipe, the task menu) or the batch bar shows an Obsidian notice naming it, with an "Undo" button, for 6 seconds.

[[packages/plugin/src/view/undoNotice.ts#withUndoNotice]] runs the action and shows the notice only when the store's latest undo step changed ([[packages/shared/task-store/src/store.ts#TaskStore#lastUndoStep]]): complete, fail, reopen, reschedule, move to a list, shelve, unshelve and delete. Single-task actions go through it in `packages/plugin/src/view/task/actions.ts` (not from commands) and in [[packages/plugin/src/view/task/checkPop.ts#toggleFromCircle]]; batch actions in [[packages/plugin/src/view/task/batchSelect.ts#runBatchOn]], where the batch message ("Moved 3 tasks to tomorrow") becomes the notice's text instead of a second notice. The button undoes the latest step as Ctrl/Cmd+Z does ([[packages/plugin/src/view/undoNotice.ts#undoLatest]]), so a newer notice hides the older. Moving a task to the day it has already, with nothing else to change, makes no undo step and so no notice. See [[decisions#Undo notice is an Obsidian notice with a button]].

- defines:: [[openspec:task-operations#Undo notice on touch devices]]

## Activity log entries

Every change the plugin makes to tasks and lists is added to the [[data-model#Activity log]]; a batch action and one run of auto-postpone are one entry each.

That is each undoable change to a task or list, whether made in the view, with the keyboard or through the plugin API, auto-postpone, restoring and removing deleted tasks, creating, renaming and deleting lists, undo and "Revert".

Changes made outside the plugin, and changes to settings, memos, goal notes, list appearance, list order and favorites, are not logged; with "Keep activity log" set to "Off" nothing is. See [[decisions#Activity log next to the undo steps]] and [[decisions#The log never blocks a change]].

- defines:: [[openspec:activity-log#Logging changes]]

### Reverting a logged change

"Revert" on an entry that changed a date, a status or a list sets each of its tasks back, also after a restart, if the task is still found by list and title with the value the change gave it. It is one undo step and an entry of its own.

Completing a repeating task that got its next occurrence offers no "Revert". See [[decisions#Revert as guarded inverse operations]] and [[decisions#Completing a repeating task is not revertible]].

- defines:: [[openspec:activity-log#Reverting a logged change]]
- defines:: [[openspec:activity-log#Reverting automatic postponing]]
