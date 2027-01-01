---
type: Concept
openspec: [goals]
---
# Goals

Outcomes the user works toward across lists, such as "Ship version 2" or "Read 12 books": notes in the goal folder that tasks link to.

A goal is not a list: it has no tasks of its own, only tasks and subtasks from any list that name it. See [[decisions#A goal is a note in a goal folder]].

## Goal

A Markdown file in the goal folder, named like the file. Its frontmatter may hold a period, a state, a target and a unit; the rest of the note is the user's.

The store reads every goal note into `TaskStore.goals` with [[packages/shared/task-store/src/store.ts#TaskStore#readGoals]] whenever it reads the lists, and again when a file in the goal folder changes. [[packages/shared/task-store/src/goals.ts#readGoalProperties]] reads the properties under their configured names and the built-in English and Chinese ones.

- defines:: [[openspec:goals#Goal notes]]
- defines:: [[openspec:goals#Goal properties]]
- defines:: [[openspec:goals#Goal notes change outside the plugin]]

### Goal folder

The folder whose Markdown files are goals: `Projects/Goals` by default, `项目/目标` in Chinese. It is only created with the first goal.

Nested folders are kept apart: goal notes are neither lists nor memos, and a task or memo folder inside the goal folder holds no goals.

- defines:: [[openspec:settings#Goal folder setting]]
- defines:: [[openspec:memos#Goal notes are not memos]]
- defines:: [[openspec:task-lists#Goal notes are not lists]]

### Goal period

The time a goal runs: a year, a quarter or a month in the period property (`2027-Q1`), or a custom range from the start and end dates, which win over the period.

[[packages/shared/task-store/src/goals.ts#parsePeriod]] reads the period leniently (`2027q1`); a goal without either has no period.

- defines:: [[openspec:goals#Goal period]]

### Goal state

Whether a goal is active, reached or dropped, written as one of three configurable state words. A goal without a state, or with another word, is active.

- defines:: [[openspec:goals#Goal state]]

### Goal name

The file name of the goal note. New goals are created directly in the goal folder by [[packages/shared/task-store/src/store.ts#TaskStore#createGoal]]; names that break file names or wikilinks, and names of existing goals, are rejected.

- defines:: [[openspec:goals#Goal names]]

## Goal link

A wikilink in a goal field of a task or subtask line, `[goal::[[Ship v2]]]`, or its emoji shorthand `🎯[[Ship v2]]`. A line may name several goals; the link belongs to the goal note Obsidian resolves it to.

[[packages/shared/task-parser/src/format/taskLine.ts#parseTaskLine]] takes the links out of the line before any other attribute, so a custom repeat rule never takes them in and text inside a link is never a tag. The store keeps the link text as read in `TaskNode.goals` and [[packages/shared/task-store/src/store.ts#TaskStore#resolveGoal]] resolves it through Obsidian's link resolution; a link to no goal note is an unknown goal, kept in the file and shown dimmed. See [[decisions#Goal links are wikilinks in an inline field]].

- defines:: [[openspec:goals#Goal links of a task]]
- defines:: [[openspec:task-file-format#Goal field]]
- defines:: [[openspec:task-file-format#Goal emoji shorthand]]
- defines:: [[openspec:task-operations#Next occurrence keeps goals]]

### Goal chips

Task rows show one chip per goal link after their tags, `◎ Ship v2`, dimmed for a reached, dropped or unknown goal with the reason in the tooltip. [[packages/plugin/src/view/goalChips.ts#goalChips]] computes them.

- defines:: [[openspec:goals#Goal chips on task rows]]

### Goal input

The "Goals" pills and input of the detail drawer and the "New task" dialog. While it has focus, [[packages/plugin/src/view/suggest/goal.ts#GoalSuggest]] suggests the active goals not chosen yet, then "New goal", which creates the goal note at once ([[decisions#New goal creates the note right away]]).

The component is `packages/plugin/src/view/controls/GoalPicker.svelte`.

- defines:: [[openspec:goals#Goals in the drawer]]
- defines:: [[openspec:goals#Goal suggestions]]
- defines:: [[openspec:goals#Goals in the new task dialog]]

### List goals

A list file can name goals in its frontmatter, `goal: "[[Ship v2]]"` or a YAML list of links, under the configurable list goal property. Every top-level task of the list then counts for those goals too.

[[packages/shared/task-store/src/store.ts#TaskStore#listGoals]] reads the property whether or not the list appearance is kept in the frontmatter; [[packages/shared/task-store/src/store.ts#TaskStore#setListGoals]] writes it from the "Goals" input of the list dialog as one undo step. Rows show no chip for an inherited goal, and goal cards name their linked lists. See [[decisions#A list names its goals in its frontmatter]].

- defines:: [[openspec:task-lists#Goals of a list]]
- defines:: [[openspec:task-lists#Goals in the list dialog]]
- defines:: [[openspec:goals#Tasks of linked lists]]
- defines:: [[openspec:goals#Linked lists on the goal card]]
- defines:: [[openspec:settings#List goal property name]]

## Goals section

The "Goals" section, after "Statistics" under "Insights", shows every active goal as a card, ordered by the end of its period, and the reached and dropped goals in a collapsed "Past goals" group.

The board is `packages/plugin/src/view/goals/GoalBoard.svelte`, each card `packages/plugin/src/view/goals/GoalCard.svelte`; the header offers a search by name with a text of its own ([[decisions#Goals have a search text of their own]]), undo and "New goal". The figures come from [[packages/shared/task-views/src/goalStats.ts]], unit-free of the view.

- defines:: [[openspec:goals#Goals section]]
- defines:: [[openspec:goals#Goal card]]
- defines:: [[openspec:goals#Past goals]]
- defines:: [[openspec:goals#Goals section on phones]]
- defines:: [[openspec:main-view#Sections]]
- defines:: [[openspec:sidebar#Section entries and counts]]

### Work item

A task or subtask that counts toward a goal: a task that names it, a subtask that names it itself, or a top-level task of a list linked to it. Failed tasks never count.

[[packages/shared/task-views/src/goalStats.ts#goalWorkItems]] collects them for every goal in one pass over the lists. Subtasks are an exception to [[decisions#Count top-level tasks in statistics]], see [[decisions#Linked subtasks count toward goals]].

- defines:: [[openspec:goals#Work items of a goal]]

### Goal progress

A card's bar shows completed work items against completed and open ones ("14 of 22 tasks"), or, for a goal with a target, against the target ("5 / 12 books"). Open repeating tasks are listed with their rule instead.

[[packages/shared/task-views/src/goalStats.ts#goalFigures]] computes the figures and the next tasks; the card lists the next three open tasks by date as rows that complete the task or open the drawer.

- defines:: [[openspec:goals#Goal progress]]
- defines:: [[openspec:goals#Goal target]]
- defines:: [[openspec:goals#Next tasks of a goal]]

### Time left and neglect

The card shows the time to the end of the period in days, weeks or months ([[packages/shared/task-store/src/goals.ts#timeLeft]]), and marks an active goal as neglected without an open task or without a recent completion.

The number of days before the neglected mark is the setting "Mark goals as neglected after N days" (14 by default, 0 turns it off); see [[decisions#Neglect is measured from the last completion]].

- defines:: [[openspec:goals#Time left]]
- defines:: [[openspec:goals#Neglected goals]]
- defines:: [[openspec:settings#Neglected goals setting]]

### Changing a goal

"New goal" and "Edit goal" open the same dialog for the name, the period and a target; the goal menu also renames, closes, reopens and deletes goals, and an ended goal's card offers "Reached", "Dropped" and "Extend".

[[packages/shared/task-store/src/store.ts#TaskStore#setGoalProps]] writes changed properties line by line into the note's frontmatter as one undo step ([[decisions#Goal properties are edited in place and undone by snapshots]]); [[packages/shared/task-store/src/store.ts#TaskStore#renameGoal]] makes the goal links follow a rename, from "Rename goal" or a changed name in "Edit goal". The dialog is `packages/plugin/src/view/goals/GoalDialog.svelte`, the menu [[packages/plugin/src/view/goals/actions.ts#openGoalMenu]].

- defines:: [[openspec:goals#End of a goal's period]]
- defines:: [[openspec:goals#New goal dialog]]
- defines:: [[openspec:goals#Goal menu]]
- defines:: [[openspec:goals#Writing goal properties]]
- defines:: [[openspec:goals#Renaming a goal]]
- defines:: [[openspec:goals#Deleting a goal]]
- defines:: [[openspec:task-operations#Undo of goal changes]]
- defines:: [[openspec:goals#Dropping tasks on a goal card]]

Tasks can be dropped on the card of a goal that is not past, which links them ([[decisions#A drop does what its card stands for]]); the rows of the cards can be dragged themselves.

## Goal filter

A click on a goal chip filters every task board to the goal, with the same modifier clicks as a tag chip; the figures of a goal card open "All" filtered to that goal alone. See [[decisions#The goal filter follows the tag filter]].

Filters keep the goal by name in `ctx.filters` (`kind: "goal"`); [[packages/plugin/src/view/filters.ts#matchesFilters]] checks them and [[packages/plugin/src/view/context.svelte.ts#QxViewContext#filteredGoals]] presets them in "New task".

- defines:: [[openspec:goals#Open a goal's tasks]]

## Linking many tasks

The batch bar's "Goal" links every selected task at once as one undo step ([[packages/shared/task-store/src/store.ts#TaskStore#batchAddGoal]]). The sidebar entry "Goals" counts the active goals.

The batch details also remove goals from every selected task ([[task-lifecycle#Batch actions#Details of a selection]]).

- defines:: [[openspec:task-operations#Batch goal action]]
- defines:: [[openspec:sidebar#Section counts]]
