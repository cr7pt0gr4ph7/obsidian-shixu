## Why

Tasks often come up outside Obsidian: in a mail, on a web page, or as a thought while another window is
in front. Today a task gets from there into Quiet Tasks only by copying text or with an
`obsidian://` link, and nothing outside Obsidian can show what is due today or tick it off.

This change opens the plugin to three planned companions, a Thunderbird add-on, a Chrome extension with a side
panel and a GNOME Shell extension, and to the user's own programs. All of them use one interface, so that
"today", completing and quick add mean the same everywhere. The interface itself and a client library are in
`packages/app-client`; this change is its other end, inside the plugin.

## What Changes

- A new setting "Allow external apps", off by default and only on computers, runs a small HTTP server on
  `127.0.0.1` while the vault is open. Web pages have no access to it.
- An app asks once to be connected. Obsidian asks the user with a dialog that names the app and shows the
  same code as the app does. Every app gets a token of its own; the settings list the connected apps with a
  "Disconnect" button.
- Text selected in an app opens Obsidian's prefilled "New task" dialog, with a link to the page or mail. Several
  such captures open one dialog after another ("New task (1 of 3)").
- Apps can add a task from a quick-add text or from fields without a dialog, show today's tasks, the
  overdue ones or a list just as the plugin does, complete and reopen tasks, undo that, and open something
  in Obsidian.
- Apps are told at once when something changes, over a stream that stays open.
- A task can link to a mail: `[Subject](mid:…)` is a link like one to a web page, and opens in the mail program.

## Capabilities

### New Capabilities

- `external-apps`: the server, who may use it, and what apps can read and change.

### Modified Capabilities

- `settings`: the group "External apps".
- `task-links`: links to mails in "Links in a task line" and "Links in the drawer".

## Impact

- Interface: `docs/external-apps-api.md` and `packages/app-client/src/contract.ts` hold the exact requests and answers. The conformance tests in
  `packages/app-client/src/conformance/suite.ts` have to pass against the plugin.
- Code: a new folder `packages/plugin/src/features/external-apps/`; `packages/plugin/src/main.ts`; the settings tab; `packages/task-parser/src/text/links.ts`
  for `mid:`; both locale files. The plugin gets the package `@quiet-tasks/app-client` as a dependency, for the contract and the tests.
- Users' files: only the new link form. Nothing is written while the setting is off.
- Security: a program that runs as the user can read the vault's files anyway; the server protects against web
  pages, other users of the computer and programs the user did not allow. See the design.
- Not part of this change: the three companions ([[chrome]], [[thunderbird]], [[gnome]]), the way over the plugin "Local REST API"
  (deferred change `external-apps-through-local-rest-api`), and forms inside the companions
  (change `task-forms-in-external-apps`).
- Open pull request #170 replaces the three states of a task by statuses the user can define. The interface has its
  status ids and `statusType` already; before that change is merged the plugin gives only `open`, `completed` and `failed`.
- lat.md sections to update: [[external-apps]], [[architecture#Plugin entry]], [[settings#Settings]], [[data-model#Data model#Link]],
  [[task-lifecycle]] (adding tasks from outside).
- Decisions that bind the area: [[decisions#Links ask before adding]],
  [[decisions#The panel shows the day cards of My day]], [[decisions#API as a facade of plain copies]],
  [[decisions#Task references by block id or title]], [[decisions#Undo by file snapshots]], [[decisions#Next occurrence as a new copy]],
  [[decisions#Plain Markdown as the only data store]], [[decisions#Running timer kept on the device]], and the decisions
  about this interface listed in [[external-apps]].
- Constraints: [[constraints#Plugin settings sync as one file]], [[constraints#Vault files change outside the plugin]],
  [[constraints#Web pages can reach local servers]], [[constraints#Any program can take a local port]],
  [[constraints#Timers of hidden windows run slowly]].
- Requirements added: [[openspec:external-apps#Local server for apps]], [[openspec:external-apps#Server ports]],
  [[openspec:external-apps#No access for web pages]], [[openspec:external-apps#Recognizing the server]],
  [[openspec:external-apps#Connecting an app]], [[openspec:external-apps#Connected apps]],
  [[openspec:external-apps#Vault and lists for apps]], [[openspec:external-apps#Views for apps]],
  [[openspec:external-apps#Tasks for apps]], [[openspec:external-apps#Capturing from an app]],
  [[openspec:external-apps#Adding a task from an app]], [[openspec:external-apps#Closing tasks from an app]],
  [[openspec:external-apps#Repeated requests of an app]], [[openspec:external-apps#Showing something from an app]],
  [[openspec:external-apps#Change stream for apps]], [[openspec:external-apps#Text and links from apps]],
  [[openspec:external-apps#Stability of the interface]], [[openspec:settings#External apps settings]].
- Requirements modified: [[openspec:task-links#Links in a task line]], [[openspec:task-links#Links in the drawer]].
