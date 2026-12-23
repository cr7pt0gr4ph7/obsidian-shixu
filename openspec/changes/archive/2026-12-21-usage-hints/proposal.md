## Why

Several features of Quiet Tasks save a lot of clicks but are easy to miss: batch mode, the "Keep open"
toggle of the "New task" dialog and pinning lists and tags to "My favorites". Users who don't know
them repeat the slow way many times. The plugin can see that pattern as it happens (the same change
made to task after task, the dialog reopened for every task, the same few lists picked again and
again) and point to the faster way at that moment, once, without nagging users who already know it.

## What Changes

- A usage hint system: a small, non-blocking hint card with a lightbulb icon, the hint text and the
  buttons "Got it" and "Don't show again" (plus "Show me" where the hint points at a button). It
  appears in the Quiet Tasks view, or inside the dialog the hint is about.
- Each hint watches what the user does and appears only when its pattern happens. Each hint also
  knows the signs that the user already uses the feature (e.g. they ran a batch action); once seen,
  the hint is retired for good, whether it was shown or not.
- Hints are paced: at most one at a time, each at most once per session, a pause between two hints,
  and a hint stops appearing after it was shown three times (open question below).
- Three first hints:
  - **Batch actions:** the user makes the same change ("Tomorrow", "Move to Work", "Delete", ...)
    to three different tasks in a row, one at a time.
  - **Keep open:** the user created a task in the "New task" dialog twice in a row and opens it a
    third time shortly after; the hint appears in that dialog next to the "Keep open" toggle.
  - **Pin to favorites:** the user keeps switching between the same two or three lists or tags out
    of a much longer sidebar, with other lists and tags picked in between.
- Settings: under "General", "Show usage hints" (on by default) turns all hints off; next to it a
  "Reset hints" button, after a confirmation dialog, makes every hint new again (shown, dismissed
  and retired hints alike).
- What the plugin remembers about hints (retired, turned off, how often shown) is saved in the
  settings. What the user did is only watched in memory and forgotten when Obsidian closes.

## Open questions

Implemented with the proposed answers; each is easy to change later.

- **Placement of the setting:** at the end of "General" (proposed), or in "Customizations", or a
  heading of its own.
- **Limit on showings:** retire a hint after it was shown three times with "Got it" (proposed), or
  keep showing it in later sessions until "Don't show again"?
- **While hints are off:** keep noticing that the user knows a feature, so turning hints back on
  doesn't show hints for features already used (proposed), or ignore everything while off?
- **Thresholds:** three changes in a row, two quick reopenings of the dialog, and the numbers of the
  favorites pattern (see design) are first guesses, to be tuned after trying them.
- **"Show me":** pulse the button the hint is about (the "Batch" button, the "Keep open" toggle) for
  a moment (proposed), or leave it out at first.

## Capabilities

### New Capabilities

- `usage-hints`: the hint card and its buttons, the hint statuses and pacing, how hints learn that a
  feature is known, and the three first hints.

### Modified Capabilities

- `settings`: a new requirement for "Show usage hints" and "Reset hints".

## Impact

- Requirements added: [[openspec:usage-hints#Hint card]], [[openspec:usage-hints#Hint statuses]],
  [[openspec:usage-hints#Hint pacing]], [[openspec:usage-hints#Known features retire hints]],
  [[openspec:usage-hints#Batch actions hint]], [[openspec:usage-hints#Keep open hint]],
  [[openspec:usage-hints#Pin to favorites hint]], [[openspec:settings#Usage hint settings]].
- Requirements whose features the hints point at, unchanged:
  [[openspec:task-operations#Batch actions]], [[openspec:task-rows#Batch mode]],
  [[openspec:new-task-dialog#Keep open]], [[openspec:task-lists#Pinning to favorites]],
  [[openspec:sidebar#My favorites]].
- lat.md sections touched: [[settings#Settings and language#Settings]],
  [[task-lifecycle#Task lifecycle#Batch actions]], [[data-model#Data model#Favorites]],
  [[view#The Quiet Tasks view#Sidebar]], [[architecture]]; a new section on usage hints in `view.md` and
  new decisions in `decisions.md`.
- Decisions and constraints that bind the area: [[decisions#Plain Markdown as the only data store]]
  (hint statuses live in `data.json`, nothing in the vault); [[decisions#Settings tab from setting definitions]]
  (the toggle and button are a setting definition); [[decisions#Plus buttons and N keep opening the dialog]]
  (the keep-open hint counts every way of opening the dialog).
- Code: a new `src/hints/` module (events, detectors, hint definitions, saved state, manager), `plugin.hints`
  in `src/main.ts`, event calls at the places that change tasks, run batch actions, open and submit
  the "New task" dialog, choose lists and tags and pin them; a `HintCard.svelte` in the view and
  in `AddTask.svelte`; the settings row and confirmation; English and Chinese texts; styles.
- New setting `hints: { enabled, state }`. No file format change.
