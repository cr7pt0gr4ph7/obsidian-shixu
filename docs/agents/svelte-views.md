# Working on the Svelte view (guide for agents)

This guide is for coding agents that change the plugin's main view on branches
where it is written in Svelte 5 (`v2` after `claude/v2-svelte-rewrite`; check
for `src/view/ShixuApp.svelte`). On older branches the view is built with
Obsidian's DOM helpers (`createDiv`, `setText`, ...) and re-rendered from scratch
by `render()`; none of this applies there.

Paths are relative to the plugin's folder, which is `packages/plugin/` on branches with the
npm workspace; see [Where the plugin is](README.md#where-the-plugin-is).

What is Svelte and what isn't:

| Part | How it is built |
| --- | --- |
| The `ItemView` (`src/view/view.ts`) | Plain TypeScript. Mounts `ShixuApp.svelte` into `contentEl` and unmounts it on close. |
| Sidebar, header, filter bars, batch bar, all boards, task rows, detail drawer, memo and statistics boards | Svelte components under `src/view/**`. |
| Figures of the statistics board and the Markdown reports | Plain functions in `src/stats.ts` (`computeStats()`, `build*MarkdownReport()`), unit tested in Node; `StatsBoard.svelte` only displays them. |
| "New task" and list appearance modals | `Modal` subclasses (`addTask.ts`, `appearance.ts`) that extend `SvelteModal` (`src/view/modals/svelteModal.ts`): it mounts a component (`AddTask.svelte`, `ListAppearance.svelte`) into `contentEl` on open and unmounts it on close. Callers still use `new AddTaskModal(...).open()`. |
| Form controls (`src/view/controls/`) | `PillGroup.svelte` (single-choice pills with roving tabindex, arrow, Home/End and number keys; `focusGroup` adds `data-focus-*` attributes), `SmartPreview.svelte` (quick-add chips), and the `autoSize()` attachment for textareas that grow with their text. |
| `ConfirmModal`, `TextPromptModal`, suggestions in `src/view/suggest/*` | Still imperative. The two dialogs are deliberately left so (a comment in each says why): they are built once and have no state to keep in sync. The suggestions extend Obsidian's `AbstractInputSuggest` and are attached to inputs from components. |
| Styles | Separate SCSS in `src/styles/`, built to `styles.css`. Components have no `<style>` blocks (the compiler runs with `css: "external"`). |

## 1. Build and type check

```bash
npm run build
```

runs `npm run check` (`svelte-check --fail-on-warnings`) and then esbuild with
`esbuild-svelte`. svelte-check replaces `tsc`: it type checks `.ts` and
`.svelte` files and fails on **any** warning, including accessibility warnings
(`a11y_*`) and `state_referenced_locally`. Fix warnings rather than silencing
them; where a `<div>` really is clickable without being a button (rows, cards),
the code uses
`<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->`
on the line before, as elsewhere in the code.

Icon-only buttons need an `aria-label` or `title`. Use booleans for `aria-*`
attributes (`aria-pressed={on}`), not `String(on)`.

## 2. State: `ShixuViewContext` and `rev`

`src/view/context.svelte.ts` holds the view's state (section, selection,
filters, per-board state). Every component gets it as the `ctx` prop. Its fields
are `$state`, `SvelteSet` or `SvelteMap`, so components update when they change:
assign to them, don't call a render function.

The **task store is not reactive**: `TaskStore` mutates `TaskNode`s in place and
emits `"update"`. The view bumps `ctx.rev` on every update (`ctx.refresh()`).
So anything a component reads from the store or from settings must depend on
`rev`, and must copy what it shows, otherwise Svelte sees the same object and
skips the update:

```svelte
const t = $derived.by(() => {
  void ctx.rev;
  return { ...task, tags: [...(task.tags || [])], children: [...task.children] };
});
```

Settings read through `ctx` helpers (`ctx.hideDone()`, `ctx.sortMode()`, ...)
need the same `void ctx.rev`. After changing settings, call
`ctx.saveSettings()` and `ctx.refresh()`.

`ctx.render()` is `refresh()` plus `flushSync()`: use it only where code right
after it needs the updated DOM (e.g. to focus a new element). `view.render()`
just calls `ctx.refresh()`.

After a board switch, `ctx.firstPaint` is true until the first frame is painted;
`TaskGroup` then mounts only the first `FIRST_PAINT_ROWS` open rows of the board
(stacked boards pass `rowsAbove`). Tests with fake timers keep it true until the
timers run. See [`performance.md`](performance.md).

Fields that are deliberately **not** state: `draggingTaskId`, `railAnchor`,
`pendingDetailFlush`, `pendingMemoFlush`, `detailSaveAndClose` (callbacks and
values only read in event handlers).

## 3. Events: Svelte's delegation and the view's key handler

Svelte 5 delegates `onclick`, `onkeydown` and similar handlers to the mount
target, which is the view's `contentEl`. The view's own `keydown` listener
(`src/view/keyboard.ts`) is on the same element. Two consequences:

- `ev.stopPropagation()` in a component handler does **not** keep the event
  from the view's listener. The listener is added after mounting (so it runs
  after the component handlers) and returns early when `ev.cancelBubble` is set.
  Keep both when you touch `view.ts` or `keyboard.ts`; otherwise e.g. Escape in an
  inline title edit saves instead of cancelling.
- Listeners added with `addEventListener` inside attachments are real
  listeners on that element and run before the delegated ones.

## 4. Attachments instead of DOM code

Behavior that needs the element uses `{@attach ...}` (see `src/view/attach.ts`,
`src/view/task/dragDrop.ts`):

- `icon(name)`: Obsidian's `setIcon`.
- `swipeClose(dir, onClose)`: mobile drawers.
- `taskDrag`, `listDropTarget`, `dateDropTarget`, `dayReorderTarget`, ...: drag
  and drop.

An attachment re-runs when state it reads changes, and its returned function
cleans up. A falsy value (`{@attach cond && fn}`) attaches nothing. Wrap reads
that shouldn't re-run it in `untrack(...)`.

## 5. Focus, scroll and keyed blocks

- The detail drawer is wrapped in `{#key task.id}`, the memo editor in
  `{#key file.path}`: switching tasks or memos mounts a fresh component, which
  flushes the old one's pending edits on destroy.
- Inside the drawer, focus survives updates by itself because elements are
  reused. Where an element is replaced (a subtask moving between the open and
  done lists, the quick-date row changing), `TaskDetail.svelte` restores focus
  via `data-focus-key` / `data-focus-group` in a `$effect.pre` + `$effect` pair.
  Give new focusable controls a `data-focus-key`.
- Scroll positions are kept because elements are no longer rebuilt. Scrolling
  to "today" / "now" / the selected month day is driven by the
  `ctx.needScroll*` flags in `Body.svelte`.
- Text inputs whose value comes from state (search boxes) sync external changes
  in `$effect.pre` and don't overwrite the value while the user types; see
  `src/view/header/SearchBox.svelte`.

## 6. Modals

To turn a modal into a component, extend `SvelteModal`, set the modal's classes
and title in `onOpen()`, then call `this.mountContent(Component, props)`. Pass
`close: () => this.close()` and whatever else the content needs (`app`,
`store`, and `modalEl` for key handling on the whole modal, as in
`AddTask.svelte`). Options that only give initial values are read once, with
`// svelte-ignore state_referenced_locally` above.

The component is mounted into `contentEl`, so Svelte delegates its event
handlers there. A listener on `modalEl` (outside the mount target) runs after
them.

## 7. Tests

Component smoke tests live in `test/view/` and run in jsdom; see
[`unit-tests.md`](unit-tests.md#component-tests). Check UI changes in real
Obsidian as well ([`testing-in-obsidian.md`](testing-in-obsidian.md)).

## 8. Pitfalls seen so far

- **`state_referenced_locally`** when a component assigns a prop-derived value
  to `ctx` at the top level of `<script>`. Do it in `$effect.pre(...)`.
- **Writing state in `$derived`** is an error. Derive a value, then write back
  in `$effect.pre` if other code needs it (e.g. `ctx.monthSelectedDate` in
  `MonthBoard.svelte`, `ctx.selectedMemo` in `MemoBoard.svelte`).
- **`{#each}` keys** must be unique: use task ids, list names or file paths, not
  titles.
- **Ctrl/Cmd+E** (memo preview) is caught by Obsidian's own hotkey before the
  view sees it, on `v2` before the rewrite too. Use the button in tests.
- esbuild sometimes exited with "all goroutines are asleep - deadlock" after a
  build; `esbuild.config.mjs` now disposes the context before exiting. Re-run
  the build if it happens anyway.
- **The UI tests in `test/ui/` read the markup closely.** Keep inline parts
  next to each other in templates: Svelte keeps the whitespace between inline
  siblings, and the old DOM had none, so `textContent` checks break. Boards that
  keep their scroll position need their `data-scroll-key`. Events a test
  dispatches by hand must bubble (`new Event("change", { bubbles: true })`),
  because Svelte delegates `onchange` and similar handlers to the mount target.

## 9. Linking components to requirements with tg

Put `// @tg: implements:: [[openspec:<capability>#<Requirement>]]` inside the
`<script>` block, directly above the function that implements the requirement,
or above the `let { ... } = $props()` line when the whole component does.
`tg trace` and `tg edges` count these by file and line. Docs in `lat.md/`
cannot link to `.svelte` files (`tg check` reports "no matching section");
write the path in backticks and link the TypeScript helper next to it instead.
