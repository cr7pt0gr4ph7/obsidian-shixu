# HTTP interface for external applications

Programs on the same computer can read tasks, complete them and add new ones through a small HTTP server that the
Quiet Tasks plugin runs inside Obsidian. The browser extension, the Thunderbird add-on and the GNOME Shell extension use
it, and so can your own programs. This page describes version 1 without any programming language; the same contract as
TypeScript types is in [`packages/app-client/src/contract.ts`](../packages/app-client/src/contract.ts), next to a client
library and a mock server.

- The server exists only in Obsidian on a computer, while a vault with the plugin is open and the setting "Allow external
  apps" is on. It is off at first.
- It listens on `127.0.0.1` only, on the first free port from **27184 to 27193**. Every open vault has a server of its
  own.
- Requests and answers are JSON in UTF-8. Dates are `YYYY-MM-DD`, times are `HH:mm`, both local.
- To try it without Obsidian: `npm run mock -w packages/app-client`.

## Rules for every request

| Header | Value |
| --- | --- |
| `Host` | `127.0.0.1:<port>`; `localhost` is refused |
| `Authorization` | `Bearer <token>`, except for `/v1/hello` and `/v1/pairing` |
| `Content-Type` | `application/json` for every request with a body |
| `Idempotency-Key` | For `POST /v1/captures` and `POST /v1/tasks`: a random text of up to 100 characters that names the new task |
| `Origin` | Must be absent or that of a browser extension; an app that paired as an extension keeps to its origin |
| `Sec-Fetch-Site` | Must be absent, `none` or `same-origin`, which is what extensions send |

Browsers set the last two by themselves. There are no CORS headers and `OPTIONS` is refused, so web pages can neither
read an answer nor send anything that has an effect. An extension needs the host permission `http://127.0.0.1/*`.

A body may have up to 64 KB. A title or text is cut at 500 characters and a note at 10,000. Line breaks in a title
become spaces, control characters and a block id at the end (`^abc`) are removed.

## Errors

An error has a status of 400 or more and this body:

```json
{ "error": { "code": "unknown-list", "message": "No list \"Wrok\"" } }
```

`code` is promised, `message` is English text for logs. Treat an unknown code like `internal`.

| Code | Status | Meaning |
| --- | --- | --- |
| `invalid` | 400 | The request is malformed; sending it again will not help |
| `unauthorized` | 401 | The token is missing or was revoked: pair again |
| `forbidden` | 403 | Wrong `Host`, `Origin` or `Sec-Fetch-Site` |
| `not-found` | 404 | No such path, task, section or pairing request |
| `unknown-list` | 404 | No list with this name |
| `method-not-allowed` | 405 | |
| `ambiguous` | 409 | Several tasks fit the `id`: load the view again |
| `undo-expired` | 409 | Something else was changed since: offer to reopen the task instead |
| `idempotency-conflict` | 409 | The key was used with another body |
| `too-large` | 413 | |
| `unsupported-media-type` | 415 | |
| `too-many` | 429 | Busy; `Retry-After` has the seconds to wait |
| `internal` | 500 | |

## Versions

The path begins with the version. Within version 1 fields, endpoints, events, codes and values may be **added**, so ignore
what you don't know. Anything that would break a client gets a new version, and `versions` in `/v1/hello` lists all that
the server speaks. `capabilities` in `/v1/info` names the groups of endpoints that are there: `captures`, `tasks`,
`views`, `undo`, `open`, `events`.

## Finding the server

### `GET /v1/hello`

Ask the port that worked last, then all ten. No token is needed.

```console
$ curl http://127.0.0.1:27184/v1/hello
{"service":"quiet-tasks","versions":[1],"server":"a03fe850330e8f4c853ee99bdfc18252"}
```

`server` is a random id of this vault's server on this computer. Save it when pairing, to tell vaults apart.

**Check the server before you send the token.** While Obsidian is closed any program could listen on the port. Send the
app's id and a new random text of up to 100 characters as `nonce`:

```console
$ curl "http://127.0.0.1:27184/v1/hello?app=ff299b5e65988efb05a6f994515ef852&nonce=5f1d7c"
{"service":"quiet-tasks","versions":[1],"server":"a03f…","proof":"9c56…"}
```

The proof is right if it equals

```text
HMAC-SHA256(key = lowercase hex of SHA-256(token), message = nonce + ":" + port)     as lowercase hex
```

where the key is the *text* of the 64 hexadecimal digits. A `hello` with the right `server` but without `proof` comes from
a vault that does not know the app any more: offer to pair again. Check again after a failed request, and after 30 seconds
without an answer.

## Pairing

### `POST /v1/pairing`

Make up a code of six digits, show it to the user, and ask **every** server found to be paired:

```console
$ curl -d '{"app":{"name":"GNOME Shell","kind":"gnome"},"code":"482913"}' \
       -H 'Content-Type: application/json' http://127.0.0.1:27184/v1/pairing
{"id":"72f291816d7ce10c61b0aa148f6ef652","expiresIn":120}
```

`kind` is `chrome`, `thunderbird`, `gnome` or `other`. Obsidian asks the user whether to allow the app, with the vault's
name and the same code. The status is 202. While another request is open, and for a minute after a refusal, the answer is
`too-many`.

### `GET /v1/pairing/{id}`

Ask about once a second. `state` is `pending`, `denied`, `expired`, or `approved` with everything to save:

```json
{
  "state": "approved",
  "app": { "id": "ff299b5e65988efb05a6f994515ef852", "name": "GNOME Shell" },
  "token": "MDUxnpv1XN0qFKiOab26OEujEQLYqcpyQI5M0prVb34",
  "vault": { "id": "4d6f636b20766175", "name": "Home" },
  "openUrl": "obsidian://open?vault=4d6f636b20766175"
}
```

The token is given out until its first use. It is a password for the user's tasks: keep it in local extension storage or
in a keyring, never in synced storage or a log. GSettings, where a GNOME Shell extension may have no keyring, is all right: only
the user's own programs can read it, and those can read the vault too.

### `DELETE /v1/pairing/{id}`

Withdraws the question (204). Do so in the other vaults once one has allowed the app.

### `DELETE /v1/app`

The app gives up its token (204). The user can do the same in the plugin's settings; then every request gives 401.

## Reading

### `GET /v1/info`

```json
{
  "api": { "version": 1, "capabilities": ["captures", "tasks", "views", "undo", "open", "events"] },
  "plugin": { "version": "5.4.4" },
  "vault": { "id": "4d6f636b20766175", "name": "Home" },
  "app": { "id": "ff299b5e65988efb05a6f994515ef852", "name": "GNOME Shell" },
  "today": "2026-12-24",
  "openUrl": "obsidian://open?vault=4d6f636b20766175"
}
```

`openUrl` starts Obsidian with this vault, or brings its window to the front. Keep it for when the server is gone.

### `GET /v1/lists`

```json
{ "lists": [{ "name": "Projects/Garden", "title": "Garden", "open": 1 }], "defaultList": "Inbox" }
```

The lists in the order of the plugin's sidebar. `name` identifies a list everywhere; show `title`.
`defaultList` is where tasks without a `list` go, as the user chose in the settings. It can be missing from `lists`: the
plugin creates it with its first task, also if you send its name.

### `GET /v1/views/today`, `/v1/views/overdue`, `/v1/views/list?list=<name>`

The tasks of a view as the plugin itself shows them. Don't work out what is due today yourself.

| View | Open tasks |
| --- | --- |
| `today` | What today's card in "My day" and the Today panel show, overdue tasks included |
| `overdue` | Only the overdue ones |
| `list` | The list's |

`?completed=true` adds `completed`: today's closed tasks, or those of the list. As in Obsidian, an overdue task
that is completed belongs to its own day, so it leaves `today` altogether, including `completed` and `progress`: offer an
undo right after completing it.

```json
{
  "view": "today",
  "list": null,
  "today": "2026-12-24",
  "context": "Work",
  "tasks": [
    {
      "id": "eyJzIjoi…",
      "list": "Work",
      "title": "Prepare the slides for [[Meeting notes|the meeting]]",
      "titleText": "Prepare the slides for the meeting",
      "status": "in-progress",
      "statusType": "in-progress",
      "closed": false,
      "overdue": false,
      "date": "2026-12-24",
      "startDate": null,
      "deadline": null,
      "time": "15:00",
      "completedAt": null,
      "repeat": null,
      "important": false,
      "urgent": true,
      "tags": ["phone"],
      "note": "",
      "links": [{ "label": "Agenda", "url": "https://example.com/agenda" }, { "label": "Meeting notes", "url": null }],
      "subtasks": []
    }
  ],
  "truncated": false,
  "progress": { "done": 1, "total": 5 },
  "revision": "481fb4a3-2"
}
```

- **`tasks`** are in the plugin's order. `subtasks` holds tasks of the same form.
- **`context`** is the name of the context chosen in Obsidian, which narrows every view, or null. Show it, so that nobody
  misses a task without knowing why.
- **`closed`** decides whether a task can be completed or reopened: completed and failed ones are closed, all others open.
- **`statusType`** is `open`, `in-progress`, `waiting`, `completed`, `failed`, `other` (counts as open, but is never overdue)
  or `unknown` (a box that no status defines). Mark tasks by it, so that one in progress does not look like any other.
- **`status`** is the id of the status, which the user may have defined. Users can rename the label of a status, but the
  interface does not give it.
- **`url`** of a link has `http`, `https` or `mid` (a mail). It is null for a link to a note.
- **`progress`** is today's, as the plugin counts it, whatever the view.
- **`truncated`**: an array was cut at 500 tasks.
- **`revision`** changes whenever a view may have changed. Only compare it for equality.
- Show titles and notes as text, never as HTML.

## Changing

### `POST /v1/captures`

Opens the plugin's "New task" dialog, filled in, in front of the user. This is what to do with selected text.

```console
$ curl -H "Authorization: Bearer $TOKEN" -H 'Idempotency-Key: 0b9f…' -H 'Content-Type: application/json' \
       -d '{"title":"Answer Bob","note":"He asks for the invoice",
            "links":[{"url":"mid:a+b@example.com","title":"Invoice"}]}' \
       http://127.0.0.1:27184/v1/captures
{"capture":{"id":"5b1c…","state":"open"},"focused":true,"openUrl":"obsidian://open?vault=…","replayed":false}
```

| Field | |
| --- | --- |
| `text` | The title; the dialog reads it like quick add. For what the user typed as a task |
| `title` | Instead of `text`: a title taken as it is, so that "tomorrow" or "#1234" in a mail stays text. One of the two is needed; it may be empty if there is a link |
| `note` | Further lines |
| `list` | Chosen in the dialog; `defaultList` if you leave it out or there is no list with this name |
| `links` | Up to 20 of `{url, title?}` with `http`, `https` or `mid`, each address up to 8,192 characters. The plugin makes titles safe for Markdown and keeps addresses as they are, with the exceptions below |

The plugin percent-encodes an address that a Markdown link cannot hold, so the `url` of a task's link can differ from the
one sent. Don't compare the two to find a task again:

- `http` and `https`: if the address has brackets, or parentheses that are not in pairs or are nested, all of `( ) [ ] < >`
  in it are encoded. `https://e.com/?x[]=1` becomes `https://e.com/?x%5B%5D=1`, and `https://e.com/a_(b)` stays.
  An address without a title can keep its parentheses.
- `mid`: if the address has `<`, `>`, or parentheses that are not in pairs or are nested, all of `( ) < >` in it are encoded.

A `mid` address is `mid:` and the `Message-ID` of a mail without `<` and `>`. Leave the id as it is,
because Thunderbird 153 ESR finds no encoded id. Only an id that would break a Markdown link has to be percent-encoded: one
with spaces, `<`, `>`, `\`, characters outside ASCII, or parentheses or brackets that are not in pairs or are nested. Then
encode these characters and `%`.

The status is 202: the plugin has taken over, so remove the capture from your queue. While another dialog is open the
`state` is `waiting`, and the dialogs open one after another, also after Obsidian was restarted. It is `done` once the
user has created the task or closed the dialog. If `focused` is false, open `openUrl` to bring Obsidian to the front.

### `POST /v1/tasks`

Adds a task without asking: from `text`, read like quick add, or from fields with `title`, which is taken as it is.

```console
$ curl -H "Authorization: Bearer $TOKEN" -H 'Idempotency-Key: 7d1e…' -H 'Content-Type: application/json' \
       -d '{"text":"Buy milk tomorrow #errand","typedOn":"2026-12-24"}' http://127.0.0.1:27184/v1/tasks
{"task":{"id":"eyJzIjoi…","title":"Buy milk","date":"2026-12-25","tags":["errand"], …},"replayed":false}
```

The other fields are optional: `list` (otherwise `defaultList`), `date`, `startDate`, `deadline`, `time`, `repeat` (a rule as in a list file),
`important`, `urgent`, `tags`, `note` and `links`. With `text` they count where the text says nothing, and tags are
combined. `typedOn` is the day the text was typed, so that "tomorrow" stays right for a task that had to wait.

### The same key twice

If the answer to one of these two requests is lost, send the request again with the same key and body: nothing is added
twice, and `replayed` is true. The plugin remembers the keys of an app for 30 days, up to 1,000. A request that was
refused leaves its key free.

### `POST /v1/tasks/{id}/complete` and `POST /v1/tasks/{id}/reopen`

No body. A task that is in that state already is left alone; completing does not turn a failed task into a completed one. A
reopened task has the status `open`, whatever it was before, while undoing brings its earlier status back.

```json
{ "task": { "id": "…", "closed": true }, "undo": "f3a90c1b22d4e6f7" }
```

An `id` names a task until Obsidian is restarted, and afterwards as long as its list, title and date fit only one task.
Completing a repeating task adds its next occurrence. Reopening does not remove that; undoing does.

### `POST /v1/undo/{undo}`

Takes the change back, as long as it is the latest one in Obsidian. Otherwise the answer is `undo-expired`.

### `POST /v1/open`

Shows a task (`{"task": "<id>"}`), a list (`{"list": "Work"}`) or a section (`{"section": "day"}`) in Obsidian, or with
`{}` just the plugin's view. The answer has `focused` and `openUrl` as for captures.

## Following changes

### `GET /v1/events`

A stream of [Server-Sent Events](https://html.spec.whatwg.org/multipage/server-sent-events.html) that stays open. Read it
with `fetch`, as `EventSource` cannot send the token.

```text
event: ready
data: {"revision":"481fb4a3-2","today":"2026-12-24"}

event: change
data: {"revision":"481fb4a3-3"}

event: day
data: {"revision":"481fb4a3-4","today":"2026-12-25"}
```

- `ready` comes first. If its `revision` is not that of the views you have, load them again; missed events are not sent
  later.
- `change`: tasks, lists, or settings that views depend on have changed. Load the views you show.
- `day`: a new day has begun.
- A comment line is sent about every 20 seconds. After 90 seconds of silence take the stream for dead and connect again. (While
  its window is hidden, Obsidian's timers can slow down to one a minute.)
- A stream can end at any time without a last event, also when Obsidian reloads. Connect again: 401 means that the app was
  disconnected, no answer that Obsidian or the server is off.
- An app can have four streams; a fifth ends the oldest. Revoking the token ends all of them.
- Chrome stops an extension's service worker, and Thunderbird an add-on's background page, after 30 seconds, even while a
  stream delivers data. Keep the stream in the page, popup or side panel that shows tasks.

## When Obsidian is not running

Keep new tasks in a queue with their keys, and send them in order once `/v1/hello` proves the server. "Start Obsidian"
opens `openUrl`; then try `/v1/hello` every second or so for a minute. Reading and completing tasks need Obsidian.

What to do with a waiting task depends on the answer:

| Answer | |
| --- | --- |
| 200, 201, 202 | Remove it, also if `replayed` is true |
| `invalid`, `unknown-list`, `too-large`, `idempotency-conflict`, `not-found`, `ambiguous` | Refused for good: keep it, show the message, and don't send it again by itself. After the user has corrected it, send it with a new key |
| `unauthorized`, `forbidden` | Keep all and offer to pair again |
| Any other error, or no answer | Keep all and try again later with the same key; after `too-many` wait for `Retry-After` |

## From GNOME Shell (GJS, libsoup 3)

The same requests in plain JavaScript, checked with GJS 1.80 and libsoup 3.4:

```js
import GLib from 'gi://GLib';
import Gio from 'gi://Gio';
import Soup from 'gi://Soup?version=3.0';

Gio._promisify(Soup.Session.prototype, 'send_and_read_async', 'send_and_read_finish');
Gio._promisify(Soup.Session.prototype, 'send_async', 'send_finish');
Gio._promisify(Gio.DataInputStream.prototype, 'read_line_async', 'read_line_finish_utf8');

// libsoup's default of 60 seconds without data is shorter than the 90 after which a stream counts as dead
const session = new Soup.Session({ timeout: 90 });
const utf8 = (s) => new TextEncoder().encode(s);

async function call(port, token, method, path, body = null, key = null, cancellable = null) {
    const message = Soup.Message.new(method, `http://127.0.0.1:${port}/v1${path}`);
    if (token)
        message.request_headers.append('Authorization', `Bearer ${token}`);
    if (key)
        message.request_headers.append('Idempotency-Key', key);
    if (body)
        message.set_request_body_from_bytes('application/json', new GLib.Bytes(utf8(JSON.stringify(body))));
    const bytes = await session.send_and_read_async(message, GLib.PRIORITY_DEFAULT, cancellable);
    const text = new TextDecoder().decode(bytes.get_data() ?? new Uint8Array());
    return { status: message.status_code, body: text ? JSON.parse(text) : null };
}

// Is this the server the app was paired with?
async function isMine(port, { appId, token, server }) {
    const nonce = GLib.uuid_string_random();
    const { body } = await call(port, null, 'GET', `/hello?app=${appId}&nonce=${nonce}`);
    const key = GLib.compute_checksum_for_string(GLib.ChecksumType.SHA256, token, -1);
    return body.server === server &&
        body.proof === GLib.compute_hmac_for_string(GLib.ChecksumType.SHA256, utf8(key), `${nonce}:${port}`, -1);
}

// The change stream; `cancellable.cancel()` ends it
async function follow(port, token, onEvent, cancellable) {
    const message = Soup.Message.new('GET', `http://127.0.0.1:${port}/v1/events`);
    message.request_headers.append('Authorization', `Bearer ${token}`);
    const base_stream = await session.send_async(message, GLib.PRIORITY_DEFAULT, cancellable);
    if (message.status_code !== 200)
        throw new Error(`HTTP ${message.status_code}`);
    const lines = new Gio.DataInputStream({ base_stream, close_base_stream: true });
    let event = null;
    for (;;) {
        const [line] = await lines.read_line_async(GLib.PRIORITY_DEFAULT, cancellable);
        if (line === null)
            return;
        if (line.startsWith('event: '))
            event = line.slice(7);
        else if (line.startsWith('data: '))
            onEvent(event, JSON.parse(line.slice(6)));
    }
}
```
