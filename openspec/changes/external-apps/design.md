## Context

The plugin already has a facade for scripts (`packages/plugin/src/plugin-api/api.ts`), links that add tasks
(`features/obsidian-links/uri.ts`) and one definition of today (`features/today/today.ts`). They can be reached only from
inside Obsidian or through an `obsidian://` link, which cannot answer.

The interface is settled and described in `docs/external-apps-api.md`. `packages/app-client` holds it as types, with a client, a
mock server whose rules (`src/mock/server.ts`, `src/mock/input.ts`) can be read as an example, and conformance tests. The decisions about the
interface itself are in `lat.md/decisions.md` and listed in [[external-apps]]. This design adds what concerns the plugin's side.

Tried out before writing this, on Linux:

| Question | Result |
| --- | --- |
| Can a plugin run a server? | Yes: in Obsidian 1.15.1 `require("http")` in the plugin listens on `127.0.0.1` and streams |
| What do extension requests look like? | Chromium 159, Manifest V3: `Sec-Fetch-Site: none`, `Origin` only on POST, no preflight, no CORS headers needed. Thunderbird 162: `same-origin`, `Origin: moz-extension://…` only on POST |
| What do web pages send? | `Sec-Fetch-Site: cross-site` or `same-site`; a simple GET has no `Origin`, a simple POST has one |
| GNOME | GJS 1.80 with libsoup 3.4 can send the requests, compute the proof and read the stream |
| `obsidian://open?vault=…` | Obsidian's code accepts the vault's id (`app.appId`) as well as its name, and focuses an open vault |
| "Reload app without saving"? | Streams end and the port is free, but the plugin's `onunload` does not run, so nothing may be saved only there |
| Several vaults? | Each window has its own process and plugin; a second server on the same port gets `EADDRINUSE` |

Not tried: focusing the window under Wayland, and on Windows and macOS; the timers of a window that has been hidden for long.

## Goals / Non-Goals

**Goals:**

- One interface for all companions that means the same as the plugin's own views.
- Nothing for web pages, and nothing for programs without the user's consent.
- No capture is lost or added twice.

**Non-Goals:**

- Access from other computers or from phones.
- Editing tasks, subtasks, memos or goals from apps. Fields and endpoints for it can be added to version 1.
- Protection against a program that runs as the user: it can read the vault's files and Obsidian's storage.

## Decisions

1. **The server is Node's `http` module, required only on computers when the setting is on.** A `require` inside the function that
   starts the server, after checking `Platform.isDesktopApp`; an import at the top would break the plugin on phones.
   - motivated_by [[decisions#Own local server for external apps]].
2. **Everything about apps is kept on the device.** The toggle, the server's id, the connected apps (id, name, kind, origin, hash of the token,
   connected and last used), waiting captures and used keys are in `app.saveLocalStorage`, as the running focus timer is.
   - motivated_by [[constraints#Plugin settings sync as one file]] and [[decisions#Running timer kept on the device]].
   - *Rejected:* `secretStorage` for the tokens. It needs Obsidian 1.11.4, and a hash is no secret worth protecting there.
   - *Rejected:* `data.json`. An app connected on one computer would be let in on every other, and last-used times would be written all the time.
   - Write last-used times at most once a minute.
3. **The views call the functions of the Today panel.** `rowsOnDay`, `contextFilter`, `sortForDay` and `dayProgress` for `today` and `overdue`,
   the order of the list's section for `list`.
   - motivated_by [[decisions#The panel shows the day cards of My day]].
   - *Rejected:* a query language in the interface. Each companion would get its own idea of "today".
4. **An app's task id holds what is needed to find the task again.** For example base64url JSON of a random value for this run of the plugin, the
   store's id, and the list, block id or title, and date. In the same run the store's id counts; after a restart the rest does.
   The store's ids start again at each restart, so without the first value an old id would name another task.
   - motivated_by [[decisions#Task identity from content]], [[decisions#Task references by block id or title]].
   - *Rejected:* the `ref` of the plugin API. It is a new one after each renaming, and two tasks with the same title cannot be told apart even while Obsidian runs.
   - *Rejected:* writing a block id into the file of each task an app reads. Reading must not change files.
5. **An undo id stands for the undo step it created.** Keep the pair of id and step (compared by identity with `store.lastUndoStep`); undo only
   if that step is still the last.
   - motivated_by [[decisions#Undo by file snapshots]]: undoing an older step would take back everything after it.
6. **Captures go through one queue that is saved before the answer is sent.** 202 means that the app may forget the capture. The capture whose dialog is
   open stays in the queue until the dialog closes.
   - *Rejected:* opening all dialogs on top of each other: the last capture would be on top, and closing them is a guessing game.
   - *Rejected:* one list dialog for all captures. Better with many, but it is a second dialog to build; the queue can be shown that way later.
7. **Bringing the window to the front is attempted, then checked.** `getCurrentWindow()` of `electron.remote`: `restore()` if minimized, `show()`, `focus()`; after up to
   300 ms report `isFocused()`. `remote` is no API of Obsidian, so without it report the document's focus. If Obsidian's
   settings are open in a window of their own, the dialog opens there, and that is the window to focus. The app then opens the `obsidian://` link, which the desktop lets through as an action of the user.
8. **The revision is a counter of its own.** It rises with the store's `revision`, with the chosen context and with settings that the views use, and is
   prefixed with a random value for this run. Changes are collected for 250 ms.
   - *Rejected:* the store's `revision` alone: it does not move when another context is chosen.
9. **A mail link is a Markdown link.** A `mid:` address has no `//` and may hold characters that end a field, so only `[Subject](mid:…)` is read, never a bare
   one. An app's mail link without a title gets the title "Mail".
   - *Rejected:* `message:` addresses, which only Apple Mail opens, and `thunderlink:`, which needs another add-on.
   - The parameter `link` of `obsidian://quiet-tasks` stays as it is: any web page can open such a link.
10. **Requests that change something run one after another**, so that two with the same key cannot overlap and an undo id belongs to its change.

## Constraints

- [[constraints#Web pages can reach local servers]] binds "No access for web pages".
- [[constraints#Any program can take a local port]] binds "Recognizing the server".
- [[constraints#Timers of hidden windows run slowly]] binds "Change stream for apps": work that must happen soon has to start from a request or an event of the store,
  not from a timer. The delay of 250 ms before `change` may grow to a second in a hidden window.
- [[constraints#Vault files change outside the plugin]] binds "Tasks for apps".

## Risks / Trade-offs

- **Another program can imitate the dialog's other side.** A program that listens on the port while the user connects an app can hand the app a token
  and later get the captures sent to it. It needs to run on the computer at that moment; the user would see no dialog in Obsidian, which the companions should tell them to expect.
- **The proof binds the port, not the connection.** A program that takes over the port within the client's 30 seconds could get a token. The window is small, and such a program runs on the computer already.
- `electron.remote` and `app.appId` are not documented by Obsidian. Without the first the window may stay in the back, without the second use the vault's name in the link; everything else works.
- Obsidian asks before it opens a link of an unknown kind; the first click on a mail link shows that question.
- Under Wayland a program may not take the focus; the companions open the `obsidian://` link then.

## Open Questions

- Should a dialog offer "Add all" when many captures wait? Left out; the interface would not change.
- Should completing a task from an app show a notice in Obsidian? Left out, as Obsidian is usually in the background then.
