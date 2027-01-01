## Why

The search box of the view matches one piece of text. Everything else is filtered with separate
controls: tag and list filters, the quick filters of the list boards, the matrix filters and "Hide
completed". They cannot be combined freely (important or urgent, in one of two lists, without a
tag), cannot express dates beyond "today" and "overdue", and cannot be typed. Users who know
Obsidian's search expect `tag:#work -invoice` to work in a search field.

Several planned features need one way to say which tasks are meant: saved filters in the sidebar (a
named query), sharing cards as images (a card for the tasks a query selects), task lists embedded
in notes, a "query tasks" command and API for other plugins, and the conditions of automation and
grouping rules. They should share one language instead of each growing its own filter format.

## What Changes

- The search box understands a query language modeled after Obsidian's search. A plain word keeps
  finding what it finds today.
  - Several words must all match; `"a phrase"` matches as written; `OR`, a leading `-` and
    parentheses combine terms; `/…/` is a regular expression.
  - Operators taken from Obsidian: `tag:`, `file:`, `path:`, `content:`, `line:`, `match-case:`,
    `ignore-case:`, `task:`, `task-todo:`, `task-done:`, and fields in square brackets
    (`[postponed:>2]`). `section:` and `block:` are reported as not supported.
  - Operators for tasks: `list:`, `context:` (the tasks of a context of "My contexts"), `tag-any:`,
    `tag-self:`, `context-any:` and `context-self:` (whether subtasks count, also under `-`),
    `is:(…)` and `has:(…)` (a query on the top-level task alone, or on the task and each subtask), `title:`, `note:`, `status:` (`open`, `done`, `failed`,
    `closed`), `is:` (`important`, `urgent`, `repeating`, `shelved`, `postponed`, `overdue`,
    `waiting`, `blocked`, `actionable`, `subtask`, and the status values), `has:` (`note`, `subtasks`,
    `tag`, `date`, `start`, `deadline`, `time`, `goal`, `link`, `estimate`), `goal:`, `waiting:`,
    `link:`, `postponed:`, `subtasks:`, `estimate:` and `repeat:`.
  - Date operators `date:` (or `scheduled:`), `start:`, `deadline:` (or `due:`), `completed:` and `created:` with days (`2026-12-31`, `today`,
    `next-friday`, `+3d`), periods (`this-week`, `last-month`, `next-7d`), comparisons (`<today`),
    ranges (`today..+7d`), `none` and `any`.
  - `tag:#work` matches exactly that tag, like a click on it; `tag:#work/` matches the tags nested
    below it.
  - Operator names are English. Chinese date words work as values, as in quick add. Chinese
    operator names are left for a later change.
- A query is tested against each task and each subtask on its own, and a task is shown when it or
  one of its subtasks matches, as search and the tag filter do today.
- The typed query and the filter controls stay separate and are combined: a task must pass both.
  Clicks on tags and lists, the pills and the quick filters work as before, and the query is shown
  as one pill.
- A term that cannot be read marks the box and shows the problem in a line below it; the board is
  filtered by the rest of the query.
- With the box empty and focused, a list of the operators is shown, with a link to the syntax help.
- "Hide completed": a query with a word, phrase or regular expression still shows closed tasks, as
  a search does today. A query of operators only follows the toggle, unless it asks for closed
  tasks itself.
- "Matches in other views" lists the tasks matching the whole query that the board does not show.
- In "Memos" the words, phrases, `OR`, `-`, parentheses and regular expressions of a query filter
  memo names; operators do not apply there and a note says so.
- Every text has a tree form, and every tree has a canonical text that reads back as the same tree.
  A term that cannot be read becomes an error node holding its text as typed, in its place among
  the terms that could be read, and is written back unchanged. The plugin offers this to other features and plugins as
  functions that read, write and evaluate a query.
- New documentation: `docs/search-syntax.md` for users and `docs/internals/search.md` with the
  exact rules and edge cases.

**Behavior that changes for existing searches**

- Several words no longer have to appear next to each other: `pay invoice` also finds a task with
  "invoice" in the title and "pay" in the note. Every task found today is still found.
- `"`, `(`, `)`, a leading `-`, `/…/`, `[…]`, the word `OR` and a known operator name followed by
  `:` have a meaning. To search for them as text, they are quoted.

**Not part of this change**

- Suggestions for operator values (tags, lists, date words) while typing.
- Chinese operator names.
- Removable chips per term (`search-query-term-chips`) and coloring inside the box
  (`search-query-highlighting`), both deferred.
- Saved filters, embedded task lists, links and rules that use a query.

## Capabilities

### New Capabilities

- `search-query`: the query language. Its syntax, the meaning of every term and operator, date
  values, how a query is tested against tasks and subtasks, the problems reported for terms that
  cannot be read, the tree form with its canonical text and the round trip between them, and the
  functions offered to other plugins as `app.plugins.plugins["quiet-tasks"].queries` (`parseQuery`,
  `serializeQuery`, `queryTasks`).

### Modified Capabilities

- `main-view`:
  - "Search": the box takes a query; several words must all match; query and filters are combined.
  - "Hide completed tasks": which queries show closed tasks.
  - "Matches in other views": matches of the whole query.
  - "Escape key": Escape closes the operator list before it leaves the search box.
  - New: "Search problems" (the line below the box) and "Search operator list" (the list shown for
    the empty box). Both cover phones and both interface languages, so `mobile` and `localization`
    need no change of their own.
- `memos`: "Memo list" (which parts of a query filter memo names).

## Dependencies

None. `search-query-term-chips` and `search-query-highlighting` depend on this change.

## Impact

- Code: a new query module without view dependencies (reading, writing, compiling, matching);
  `packages/plugin/src/view/filters.ts` (`matchesQuery`, `matchesText`), `packages/plugin/src/view/searchMatches.svelte.ts`,
  `packages/plugin/src/view/header/SearchBox.svelte`, `packages/plugin/src/view/header/FilterBar.svelte`, the boards that read
  `ctx.query` for "Hide completed" (`ListBoard`, `QuadrantBoard`, `QuadFilterBar`,
  `UndatedBoard`), the memo list, `packages/plugin/src/view/keyboard.ts`, `packages/plugin/src/main.ts` (functions for other
  plugins), `packages/shared/i18n/src/locales/en.json` / `packages/shared/i18n/src/locales/zh.json`.
- The date words of quick add move out of `packages/shared/task-parser/src/quickAdd/quickAdd.ts` into a shared date-value parser,
  so that both read the same words. Quick add's behavior does not change.
- Tests: unit tests for reading, writing and matching, a generated round-trip test over the node
  table, component tests for the box.
- Docs: [[lat.md/view#The Quiet Tasks view#Filters]], [[lat.md/view#The Quiet Tasks view#Header]],
  [[lat.md/view#The Quiet Tasks view#Phone layout]], [[lat.md/architecture#Architecture#Parsers]],
  [[lat.md/task-lifecycle#Task lifecycle#Creating a task#Quick add]], and new decisions in
  `lat.md/decisions.md` (query and controls stay separate; exact tags; `due:` for the deadline; round trip
  between tree and text).
- Constraints and decisions that bind the area:
  - [[lat.md/constraints#Constraints#Obsidian tag syntax]]: the value of `tag:` follows the same
    tag rule.
  - [[lat.md/constraints#Constraints#Inline field syntax]]: `[field::value]` is read like
    `[field:value]`.
  - [[lat.md/constraints#Constraints#Input method editors]]: nothing is read while a character is
    being composed.
  - [[lat.md/constraints#Constraints#Touch devices and small screens]]: the operator list and the
    problem line must work without hover and in the single-row header.
  - [[lat.md/decisions#Decisions#Configurable field names]] and
    [[lat.md/decisions#Decisions#Configured field names shadow built-in names]]: field names in
    square brackets are looked up the same way; the stored form is English.
- Requirements: [[openspec:main-view#Search]], [[openspec:main-view#Hide completed tasks]],
  [[openspec:main-view#Matches in other views]], [[openspec:main-view#Escape key]],
  [[openspec:main-view#Filter pills]] (unchanged, the query stays one pill),
  [[openspec:memos#Memo list]], [[openspec:quick-add-parsing#Dates]],
  [[openspec:quick-add-parsing#Weekday dates]], [[openspec:quick-add-parsing#Numeric dates]].
- Users' files and settings: none.
