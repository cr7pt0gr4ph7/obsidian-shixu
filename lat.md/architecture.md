---
type: Concept
---
# Architecture

The parts of the plugin's code and what each one is responsible for. Use it to find where a concept from the other files is realized.

Three layers: the parsers turn text into tasks, the task store owns the lists and every change to their files, and the view renders the store and calls it on user input.

## Plugin entry

The plugin class loads and resolves the settings, creates the task store, registers the view, the commands and the settings tab, and forwards vault events for the task and memo folders.

Code: [[src/main.ts#ShixuPlugin]]; initial settings in [[src/settings.ts#resolveInitialSettings]].

Realizes: [[openspec:main-view#Opening the view]], [[openspec:settings#Initial values of unsaved settings]].

## Task store

The in-memory model of all lists and the only code that writes list files. It offers every task and list operation, each saving the affected files and recording an undo step.

It reads the task folder, parses each file, keeps ids stable across re-reads and tracks its own writes so vault events for them are ignored. Code: [[src/store.ts#TaskStore]].

Realizes: [[task-lifecycle]], [[decisions#Undo by file snapshots]], [[decisions#Ignore own writes when syncing]].

### List file codec

Pure functions that split a list file into frontmatter, preamble and task section, parse task lines into task trees and write them back. The current Markdown format settings are module state set from the settings.

Code: [[src/store.ts#splitListFile]], [[src/store.ts#parseTaskLine]], [[src/store.ts#serializeTask]]; tags in [[src/tags.ts#extractTags]].

Realizes: [[decisions#Read leniently, write canonically]].

## Parsers

Text-to-value functions without Obsidian dependencies. The quick-add parser turns a new task's text into title and attributes; the date module formats dates and computes repeat occurrences.

Code: [[src/parser/quickAdd.ts#parseSmartInput]], [[src/parser/dates.ts#nextOccurrence]], [[src/parser/dates.ts#humanRepeat]].

Realizes: [[task-lifecycle#Creating a task#Quick add]], [[data-model#Repeat rule#Next occurrence]].

## View

The Obsidian view and everything drawn in it. A view context holds the view state (section, selection, filters, per-board state) and is passed to every component; each change re-renders the whole view and restores scroll and focus.

Code: [[src/view/view.ts#ShixuView]], [[src/view/context.ts#ShixuViewContext]], [[src/view/render.ts#renderView]].

Realizes: [[view#Shixu view]].

### View components

The view is built from imperative component classes, one folder per area of the screen.

The sidebar is in `src/view/rail/`, the header and filter bars in `src/view/header/`, one class per board in `src/view/boards/`, task rows, groups, drag and drop and the detail drawer in `src/view/task/`, and modals in `src/view/modals/`.

Entry points: [[src/view/rail/rail.ts#Rail]], [[src/view/header/header.ts#Header]], [[src/view/boards/boards.ts#CurrentBoard]], [[src/view/task/row.ts#TaskRow]], [[src/view/task/detail.ts#TaskDetail]], [[src/view/modals/addTask.ts#AddTaskModal]].

Realizes: [[view#Section]].

### Statistics and reports

The statistics board and the Markdown report builders read the store and compute counts over top-level tasks.

Code: [[src/stats.ts#renderStatsView]], [[src/stats.ts#buildDailyMarkdownReport]], [[src/stats.ts#buildWeeklyMarkdownReport]], [[src/stats.ts#buildMonthlyMarkdownReport]].

Realizes: [[view#Report]].

## Localization

i18next with English and Chinese resources in `src/locales/`; the language is resolved once from Obsidian's locale. Code: [[src/i18n.ts#resolveLang]].

Realizes: [[settings#Interface language]].

## Import tool

A standalone Node script outside the plugin bundle: `tools/import-shiguangxu.cjs`.

Realizes: [[import]].

## Tests

Vitest unit tests for the store, parsers and settings in `test/`, and UI tests against a fake Obsidian in `test/ui/`, one file per capability. See [[testing]].
