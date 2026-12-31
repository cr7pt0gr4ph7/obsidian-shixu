# external-apps Specification

## Purpose

Defines the server through which programs on the same computer show, complete and add tasks: its
address, who may use it, how the user connects an app, and what each request does. The requests and
answers in detail are in `docs/external-apps-api.md`.

## Requirements

### Requirement: Local server for apps

While "Allow external apps" is on (see settings "External apps settings"), the plugin SHALL run an HTTP
server for programs on the same computer, from the time Obsidian has loaded the workspace until the
setting is turned off, the plugin is disabled or the vault is closed. The server SHALL listen on
`127.0.0.1` only and SHALL answer as `docs/external-apps-api.md` describes. It SHALL NOT need the
Quiet Tasks view to be open. The plugin SHALL NOT run it on phones and tablets.

#### Scenario: Off at first
- **GIVEN** a new installation
- **WHEN** a program connects to the ports 27184 to 27193
- **THEN** nothing of the plugin answers

#### Scenario: Turned on and off
- **WHEN** the user turns "Allow external apps" on
- **THEN** `GET /v1/hello` on port 27184 answers without a restart of Obsidian
- **WHEN** the user turns it off
- **THEN** open change streams end and nothing answers any more

#### Scenario: Plugin disabled
- **GIVEN** the server runs and an app reads the change stream
- **WHEN** the user disables the plugin
- **THEN** the stream ends and the port is free

#### Scenario: Lists not read yet
- **GIVEN** Obsidian was just started, the Quiet Tasks view was not opened and `Inbox.md` holds one open task
- **WHEN** an app requests the view of the list `Inbox`
- **THEN** the answer holds that task

### Requirement: Server ports

The server SHALL listen on the first free port from 27184 to 27193. Each open vault SHALL have a server
of its own. If none of the ports is free, the plugin SHALL show the notice "External apps can't connect:
the ports 27184 to 27193 are in use." once per start and the same text in the settings, and SHALL try
again when the setting is turned off and on or Obsidian is restarted.

#### Scenario: Two vaults
- **GIVEN** the vaults `Home` and `Work` have "Allow external apps" on
- **WHEN** both are open
- **THEN** one answers on port 27184 and the other on port 27185, with different values of `server`

#### Scenario: Port taken by another program
- **GIVEN** another program listens on port 27184
- **WHEN** the server starts
- **THEN** it listens on port 27185

#### Scenario: No free port
- **GIVEN** the ports 27184 to 27193 are in use
- **WHEN** the server starts
- **THEN** the notice is shown and the plugin works as without the server

### Requirement: No access for web pages

The server SHALL refuse with `forbidden`, before anything else, a request whose `Host` is not
`127.0.0.1:<port>`, whose `Origin` is present and not that of a browser extension
(`chrome-extension://…`, `moz-extension://…`), or whose `Sec-Fetch-Site` is present and neither `none`
nor `same-origin`. It SHALL refuse `OPTIONS` requests and SHALL send no `Access-Control-` header.

#### Scenario: Request of a web page
- **WHEN** a page of `https://example.com` sends a request to the server
- **THEN** it is refused, nothing changes in the vault or on the screen, and the page can read nothing

#### Scenario: Name that points to this computer
- **GIVEN** `evil.example` was made to point to `127.0.0.1`
- **WHEN** a page requests `http://evil.example:27184/v1/hello`
- **THEN** the request is refused, because its `Host` is `evil.example:27184`

#### Scenario: Browser extensions
- **WHEN** a paired extension sends a request with `Sec-Fetch-Site: none` (Chrome) or `same-origin` (Thunderbird)
- **THEN** it is answered

### Requirement: Recognizing the server

`GET /v1/hello` SHALL answer without a token with the name of the service, the versions of the interface
and a random id of this vault's server on this device, and SHALL NOT reveal anything else, such as the
name of the vault. With the id of a connected app and a `nonce` it SHALL also give a proof, computed as
documented from the app's token, the nonce and the port, by which the app recognizes the server before it
sends its token.

#### Scenario: Greeting
- **WHEN** a program requests `/v1/hello`
- **THEN** the answer has only `service`, `versions` and `server`

#### Scenario: Proof for a connected app
- **WHEN** a connected app requests `/v1/hello` with its id and a nonce
- **THEN** the answer has the documented `proof`

#### Scenario: Unknown app
- **WHEN** a program requests `/v1/hello` with the id of an app that was disconnected
- **THEN** the answer has no `proof`

### Requirement: Connecting an app

`POST /v1/pairing` with an app's name and a code of six digits SHALL open a dialog titled "Connect
"<app>"?" with the text ""<app>" asks to read and change the tasks in the vault "<vault>". Allow it only
if you just started this there and it shows the code <code>.", the code written as `482 913`, and the
buttons "Don't allow" and "Allow", neither chosen by Enter at first. The plugin SHALL bring Obsidian's
window to the front for it. "Allow" SHALL connect the app and hand it a new random token through
`GET /v1/pairing/{id}`, repeatable until the token's first use. "Don't allow", Escape and closing the dialog
SHALL refuse it. After two minutes without an answer, or when the app withdraws the request, the dialog
SHALL close.

Only one such dialog SHALL be open. While it is, and for one minute after a refusal, further requests
SHALL be refused with `too-many`. The name SHALL be shown as one line of at most 50 characters without
control characters. If the request had the `Origin` of an extension, the token SHALL be refused later
for requests with another `Origin`.

#### Scenario: Allow an app
- **WHEN** the app `Chrome` asks with the code `482913` and the user clicks "Allow"
- **THEN** the app gets a token and `Chrome` is listed under "External apps" in the settings

#### Scenario: Refuse an app
- **WHEN** the user clicks "Don't allow"
- **THEN** the app is told `denied`, gets no token, and a new request within a minute opens no dialog

#### Scenario: Enter pressed by accident
- **GIVEN** the user is typing in a note
- **WHEN** an app asks to be connected and the user goes on typing and presses Enter
- **THEN** the app is not connected

#### Scenario: Nobody answers
- **WHEN** two minutes pass
- **THEN** the dialog closes and the app is told `expired`

#### Scenario: Withdrawn request
- **WHEN** the app withdraws its request, for example because another vault allowed it
- **THEN** the dialog closes

#### Scenario: Token of another extension
- **GIVEN** the extension `chrome-extension://aaaa` was connected
- **WHEN** `chrome-extension://bbbb` sends a request with its token
- **THEN** the request is refused with `forbidden`

### Requirement: Connected apps

Every request except `/v1/hello` and `/v1/pairing` SHALL need the token of a connected app and SHALL
otherwise be refused with `unauthorized`. The plugin SHALL keep the connected apps on this device, apart
from the synced settings, and of a token only its SHA-256 hash. Disconnecting an app in the settings, or
by its own `DELETE /v1/app`, SHALL end its change streams and make its token invalid at once. Apps SHALL
stay connected when Obsidian is restarted and when "Allow external apps" is turned off and on again.

#### Scenario: No token
- **WHEN** a program requests `/v1/views/today` without a token
- **THEN** the answer is `unauthorized` and holds no task

#### Scenario: Disconnect an app
- **GIVEN** the app `Chrome` reads the change stream
- **WHEN** the user clicks "Disconnect" next to `Chrome`
- **THEN** the stream ends and its next request is refused with `unauthorized`

#### Scenario: Synced settings
- **GIVEN** the plugin's settings are synced to a second computer
- **WHEN** an app is connected on the first
- **THEN** `data.json` holds nothing about it, and it is not connected on the second

#### Scenario: Restart
- **WHEN** Obsidian is restarted
- **THEN** a connected app can go on with its token

### Requirement: Vault and lists for apps

`GET /v1/info` SHALL give the version of the interface and what it offers, the plugin's version, the id and
name of the vault, the plugin's current day, and an `obsidian://` link that opens this vault.
`GET /v1/lists` SHALL give the lists in the sidebar's order with their name, their title without folders
and the number of their open top-level tasks, and the list a new task would go to.

#### Scenario: Lists
- **GIVEN** the user dragged `Work` above `Inbox` in the sidebar, and "Default list for incoming tasks" is `Inbox`
- **WHEN** an app requests the lists
- **THEN** they are `Work` and `Inbox`, and `defaultList` is `Inbox`

### Requirement: Views for apps

`GET /v1/views/today` SHALL give the open tasks that today's card of the Today panel holds, in its order
(see today-panel "Today panel content"), with the overdue ones; `/v1/views/overdue` SHALL give the overdue
ones among them; `/v1/views/list` SHALL give the open tasks of one list in the order of the list's
section. With `completed=true` the first SHALL also give the closed tasks of today, those planned for
it and those closed on it, and the last those of the list. Every view SHALL be narrowed by the contexts chosen and hidden in Obsidian, and name them (several joined by `, `, a hidden one with a `-` before it), but not by the search
and the filters of the Quiet Tasks view. Every view SHALL give the plugin's current day and today's progress as
the Today panel counts it. Which tasks are open, closed or overdue SHALL follow from the type of their status
(see task-statuses "Status types").

#### Scenario: Today with an overdue task
- **GIVEN** today is 2026-12-24 and the open tasks `a 📅 2026-12-24`, `b 📅 2026-12-20` and `c 📅 2026-12-25`
- **WHEN** an app requests the view `today`
- **THEN** it holds `a` and `b` in the order of the Today panel, and only `b` has `overdue: true`

#### Scenario: Overdue tasks only
- **GIVEN** the same tasks
- **WHEN** an app requests the view `overdue`
- **THEN** it holds only `b`

#### Scenario: Chosen context
- **GIVEN** the context `Work` with the tag `#work` is chosen, today is 2026-12-24, and the tasks `- [ ] a #work 📅 2026-12-24` and `- [ ] b #home 📅 2026-12-24`
- **WHEN** an app requests the view `today`
- **THEN** it holds only `a` and has `context: "Work"`

#### Scenario: Closed tasks
- **GIVEN** today is 2026-12-24 and `- [x] a 📅 2026-12-24 ✅ 2026-12-24`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a` is in `completed` and not in `tasks`

#### Scenario: Overdue task closed today
- **GIVEN** today is 2026-12-24 and `- [x] a 📅 2026-12-20 ✅ 2026-12-24`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a` is in `completed`, and the progress counts it as done

#### Scenario: Statuses in views
- **GIVEN** today's tasks `- [/] a`, `- [&] b`, `- [!] c` and `- [-] d`, and the user's status `review` of the type In progress on `- [r] e`
- **WHEN** an app requests the view `today` with `completed=true`
- **THEN** `a`, `b`, `c` and `e` are in `tasks` with the kinds `in-progress`, `waiting`, `unknown` and `in-progress`, and `e` has the status `review`
- **AND** `d` is in `completed` with the kind `failed`

#### Scenario: List of a view
- **WHEN** an app requests the view of the list `Wrok`, which does not exist
- **THEN** the answer is `unknown-list`

### Requirement: Tasks for apps

A task SHALL be given to apps with the documented fields: its id, list, title as written and as plain
text, status and kind of status, whether it is closed or overdue, dates, time, repeat rule, importance,
tags without `#`, note, links and subtasks. A link SHALL have a label, and an address only if it is one
with `http`, `https` or `mid`. The id SHALL name the task until Obsidian is restarted, however the task
changes. Afterwards it SHALL name the task with the same block id, or else the one with the same list, title
and date. If several tasks fit, the request SHALL be refused with `ambiguous` and nothing changed, unless
only one of them could be changed as asked; if none fits, with `not-found`.

#### Scenario: Title with a link
- **GIVEN** the task `- [ ] Prepare [[Meeting notes|the meeting]]`
- **WHEN** an app reads it
- **THEN** its `titleText` is `Prepare the meeting`

#### Scenario: Id after a change in Obsidian
- **GIVEN** an app has read the task `Pay rent`
- **WHEN** the user renames it to `Pay the rent` and the app completes it by its id
- **THEN** `Pay the rent` is completed

#### Scenario: Id after a restart
- **GIVEN** an app has read the task `Pay rent`, which is the only one with this title in its list
- **WHEN** Obsidian is restarted and the app completes it by its id
- **THEN** `Pay rent` is completed

#### Scenario: Two tasks fit
- **GIVEN** an app has read one of two open tasks `Call Bob` without a date in the list `Work`
- **WHEN** Obsidian is restarted and the app completes it by its id
- **THEN** the answer is `ambiguous` and both tasks stay open

#### Scenario: Only one can be completed
- **GIVEN** an app has read the open task `Call Bob`, and its list also holds a completed `Call Bob` with the same date
- **WHEN** Obsidian is restarted and the app completes it by its id
- **THEN** the open one is completed

### Requirement: Capturing from an app

`POST /v1/captures` SHALL open the "New task" dialog with `text` or `title` as the title, `note` as the note, `list` as the list and `links` as links of the type `link`, as "Adding
from a link" in obsidian-links does, and SHALL bring Obsidian's window to the front. It SHALL always open the dialog,
whatever "Add tasks from links without asking" is set to. A `list` that does not exist SHALL select the
list for tasks from outside and show the notice "No list "<name>"".

A capture SHALL have either `text` or `title`; one with both, or with neither, SHALL be refused with
`invalid`. `text` SHALL be parsed with quick add as if the user had typed it. `title` SHALL be used as it is, without
quick add, until the user changes the title in the dialog, and MAY be empty if the capture has a link. A capture
without `list` SHALL select the list for tasks from outside (see task-lists "Default list for incoming tasks").

Captures that arrive while the dialog of another is open SHALL wait. Their dialogs SHALL open one after
another in the order of arrival, whether the previous one created its task or was closed. While captures wait, the dialog's
heading SHALL be "New task (1 of N)" with the number of captures left. The answer SHALL be given once the
plugin has kept the capture; waiting captures and the one whose dialog is open SHALL be kept on the device and
shown again after Obsidian was restarted. More than 50 captures SHALL be refused with `too-many`.

#### Scenario: Text selected in a browser
- **WHEN** an app captures `Read this` with a link to `https://example.com/post` titled `A post`, and the user creates the task
- **THEN** the task `Read this` is added with the link `[A post](https://example.com/post)`

#### Scenario: Mail
- **WHEN** an app captures `Answer Bob` with a link to `mid:abc@example.com` titled `Invoice`, and the user creates the task
- **THEN** the task has the link `[Invoice](mid:abc@example.com)`

#### Scenario: Subject of a mail
- **WHEN** an app captures the title `Meeting tomorrow #urgent`, and the user creates the task
- **THEN** the task has this title and no date
- **WHEN** an app captures the title `Meeting tomorrow`, and the user changes it to `Meeting tomorrow 9:00` and creates the task
- **THEN** the task `Meeting` is added for tomorrow at 9:00

#### Scenario: Several captures at once
- **WHEN** an app sends the captures `a`, `b` and `c`
- **THEN** one dialog is open, titled "New task (1 of 3)", with the title `a`
- **WHEN** the user presses Escape
- **THEN** no task is added, and the dialog "New task (1 of 2)" has the title `b`

#### Scenario: Restart with waiting captures
- **GIVEN** the dialog of `a` is open and `b` waits
- **WHEN** Obsidian is restarted
- **THEN** the dialog of `a` opens again, followed by that of `b`

#### Scenario: Unknown list
- **WHEN** an app captures `x` for the list `Wrok`, which does not exist
- **THEN** the dialog opens with the list for tasks from outside and the notice "No list "Wrok"" is shown

### Requirement: Adding a task from an app

`POST /v1/tasks` SHALL add a task to the end of `list`, or else of the list for tasks from outside (see task-lists
"Default list for incoming tasks"), without a dialog and without bringing Obsidian to the front. From `text` it SHALL read the title and attributes as
quick add does, with words like "tomorrow" counted from `typedOn` if it is given; other fields SHALL
count where the text says nothing, and tags SHALL be combined. A `title` SHALL be taken literally. The task SHALL be
one undo step. A `list` that does not exist SHALL be refused with `unknown-list`.

#### Scenario: Quick add
- **GIVEN** today is Thursday 2026-12-24
- **WHEN** an app adds the text `Buy milk tomorrow #errand`
- **THEN** `- [ ] Buy milk #errand 📅 2026-12-25` is added

#### Scenario: Text typed the day before
- **GIVEN** today is 2026-12-24
- **WHEN** an app adds the text `Buy milk tomorrow` with `typedOn` 2026-12-23
- **THEN** the task has the date 2026-12-24

#### Scenario: Literal title
- **WHEN** an app adds the title `Watch "Tomorrow"` with the date 2026-12-31
- **THEN** the task's title is `Watch "Tomorrow"` and its date 2026-12-31

#### Scenario: No list named
- **GIVEN** "Default list for incoming tasks" is `Errands`, which does not exist yet, and the user's previous new task went to `Work`
- **WHEN** an app adds the title `Buy milk` without a list
- **THEN** `Errands.md` is created with the task, and the next new task in the view still goes to `Work`

#### Scenario: Unknown list refused
- **WHEN** an app adds a task to the list `Wrok`, which does not exist
- **THEN** the answer is `unknown-list` and no task is added

### Requirement: Closing tasks from an app

`POST /v1/tasks/{id}/complete` SHALL complete a task as clicking its circle does, also adding the next
occurrence of a repeating task, and `/reopen` SHALL open a completed or failed task again, with the status `open`. Each SHALL be one
undo step. A task that is closed or open already SHALL be left as it is. The answer SHALL have the task
and, if it changed, an id with which `POST /v1/undo/{id}` takes the change back as "Undo" does. If anything else
was changed since, undoing SHALL be refused with `undo-expired` and change nothing.

#### Scenario: Complete a task
- **GIVEN** today is 2026-12-24
- **WHEN** an app completes `- [ ] Pay rent 📅 2026-12-24`
- **THEN** the file has `- [x] Pay rent 📅 2026-12-24 ✅ 2026-12-24`

#### Scenario: Undo a repeating task
- **GIVEN** an app has completed the task `Water the plants`, which repeats daily
- **WHEN** it undoes that
- **THEN** the task is open and its next occurrence is gone

#### Scenario: Completed already
- **GIVEN** the user has completed `Pay rent` in Obsidian
- **WHEN** an app completes it too
- **THEN** the answer has the completed task and no id for undoing, and no undo step is added

#### Scenario: Task in progress
- **GIVEN** an app has completed the task `- [/] a`
- **WHEN** it undoes that
- **THEN** the line is `- [/] a` again

#### Scenario: Failed task
- **GIVEN** the task `- [-] a ❌ 2026-12-01`
- **WHEN** an app completes it
- **THEN** it stays as it is
- **WHEN** the app reopens it
- **THEN** the line is `- [ ] a`

#### Scenario: Status of the user
- **GIVEN** the user's status `shipped` with the box `s` is the first of the type Completed
- **WHEN** an app completes `- [ ] a`
- **THEN** the line begins with `- [s] a`, and the task given to the app has the status `shipped` and the kind `completed`

#### Scenario: Something else changed since
- **GIVEN** an app has completed `a` and the user has then edited `b`
- **WHEN** the app undoes its change
- **THEN** the answer is `undo-expired`, and `a` stays completed and `b` edited

### Requirement: Repeated requests of an app

Requests that add a capture or a task SHALL have an `Idempotency-Key`. A second request of the same app with the same
key and content SHALL add nothing and SHALL be answered with what became of the first; one with other
content SHALL be refused with `idempotency-conflict`. Of two such requests at the same time only one SHALL
take effect. A refused request SHALL leave its key free. The plugin SHALL remember the keys on the device for 30
days, at most the 1,000 latest of each app, also across restarts.

#### Scenario: Answer lost
- **GIVEN** an app has added the task `Buy milk` but did not get the answer
- **WHEN** it sends the request again with the same key, also after a restart of Obsidian
- **THEN** there is one task `Buy milk`

#### Scenario: Capture sent twice
- **GIVEN** the user has closed the dialog of a capture
- **WHEN** the app sends it again with the same key
- **THEN** no dialog opens and the capture's state is `done`

#### Scenario: Key used for something else
- **WHEN** an app uses the key of `Buy milk` for the task `Buy bread`
- **THEN** the answer is `idempotency-conflict` and no task is added

### Requirement: Showing something from an app

`POST /v1/open` SHALL show a task, a list or a section in the Quiet Tasks view as the plugin API's `open`
does, or without a target the view as it is, and SHALL bring Obsidian's window to the front. The answers to this request and to a capture
SHALL tell whether the window has the focus, so that the app can otherwise open the vault's `obsidian://` link.

#### Scenario: Show a task
- **GIVEN** Obsidian's window is minimized
- **WHEN** an app opens the task `Pay rent`
- **THEN** the window is shown, and the view shows the task in the detail drawer

#### Scenario: Unknown section
- **WHEN** an app opens the section `nonsense`
- **THEN** the answer is `not-found` and nothing is shown

### Requirement: Change stream for apps

`GET /v1/events` SHALL stay open and send `ready` with the current revision and day, then `change` with
the new revision after every change that views can show (of tasks and lists, however they were made, the
chosen context, the sort order, the task statuses and other settings the views depend on), at most four times a second, and
`day` when a new day begins. The revision SHALL be the one that the views give, and SHALL differ after a
restart of Obsidian. The server SHALL send a comment at least every 20 seconds, as far as the timers of a hidden
window allow. An app SHALL have at most four streams; a fifth SHALL end the oldest.

#### Scenario: Change in the editor
- **GIVEN** an app reads the change stream
- **WHEN** the user adds a task to `Inbox.md` in the Markdown editor
- **THEN** the app gets `change`, and the view it loads then holds the task

#### Scenario: Other context
- **GIVEN** an app reads the change stream
- **WHEN** the user chooses another context
- **THEN** the app gets `change`

#### Scenario: Changed status
- **GIVEN** an app reads the change stream
- **WHEN** the status `in-progress` gets another type
- **THEN** the app gets `change`, and its tasks then have the new kind

#### Scenario: Midnight
- **GIVEN** Obsidian is open and an app reads the change stream
- **WHEN** the day changes from 2026-12-24 to 2026-12-25
- **THEN** the app gets `day` with `today: "2026-12-25"`

#### Scenario: Many changes at once
- **WHEN** the user completes 30 selected tasks with one batch action
- **THEN** the app gets a single `change`, or a few, and the last has the revision of the views

### Requirement: Text and links from apps

Titles and texts from apps SHALL be cleaned like those of links (see obsidian-links "Text from links"),
notes SHALL be cut at 10,000 characters, and control characters and characters that change the direction of text SHALL be
removed. A link SHALL need an address with `http`, `https` or `mid`, at most 8,192 characters long; any other SHALL be
refused with `invalid`. An address SHALL be kept as it is, except that characters a Markdown link cannot hold SHALL be
percent-encoded, such as an unpaired parenthesis or the brackets of a web address. The server SHALL refuse a body of more than 64 KB with `too-large` and one that is
not declared as JSON with `unsupported-media-type`.

#### Scenario: Several lines as a title
- **WHEN** an app adds a task with the title `One`, a line break and `- [ ] two`
- **THEN** one task `One - [ ] two` is added on one line

#### Scenario: Script as a link
- **WHEN** an app captures `x` with a link to `javascript:alert(1)`
- **THEN** the answer is `invalid` and no dialog opens

#### Scenario: Large body
- **WHEN** an app sends a note of 100 KB
- **THEN** the answer is `too-large` and no dialog opens

### Requirement: Stability of the interface

The version in the path SHALL rise only when a request or answer documented in
`docs/external-apps-api.md` changes so that existing apps break. Endpoints, fields, events, codes and values MAY be added
without that. Errors SHALL have the documented form `{"error": {"code", "message"}}`, codes and statuses.

#### Scenario: Unknown path
- **WHEN** an app requests `/v1/nothing`
- **THEN** the status is 404 and the body has the code `not-found`
