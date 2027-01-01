# App client

What applications outside Obsidian need to talk to the Quiet Tasks plugin: the contract as TypeScript types, a small
client without dependencies for browser extensions, a mock server, and tests that any server of the contract must pass.
The plugin's HTTP server, [`packages/integrations/app-server/`](../app-server/README.md), speaks the same contract. [`docs/external-apps-api.md`](../../../docs/external-apps-api.md)
describes it for any language, with `curl` examples and [one for GNOME Shell](../../../docs/examples/gnome-shell-client.md).

| Import | Contents |
| --- | --- |
| `@quiet-tasks/app-client` | Contract, client, pairing, change stream, queue. Uses only `fetch`, `crypto` and timers |
| `@quiet-tasks/app-client/refusal` | `Refusal`, the error a server answers with |
| `@quiet-tasks/app-client/mock` | `MockServer`, for tests in Node |
| `@quiet-tasks/app-client/conformance` | `conformanceTests`, for tests in Node |

The package is consumed as TypeScript source inside the workspace; it has no build output.

## Client

```ts
import { extensionStorage, OfflineQueue, pageLink, pair, QuietTasksClient, watch } from "@quiet-tasks/app-client";

// Once: show the code and wait for "Allow" in Obsidian. Do this in a page, not in a service worker
const attempt = pair({ name: "Chrome", kind: "chrome" });
showCode(spacedCode(attempt.code));
const result = await attempt.result; // approved, denied, expired, busy, cancelled or unreachable
if (result.state === "approved") await chrome.storage.local.set({ connection: result.connection });

const client = new QuietTasksClient(connection, { onConnectionChange: (c) => chrome.storage.local.set({ connection: c }) });
const { tasks } = await client.today();
const { undo } = await client.complete(tasks[0].id);

// New tasks go through the queue, whether Obsidian is running or not
const queue = new OfflineQueue(extensionStorage(chrome.storage.local));
const link = pageLink(tab.url, tab.title);
await queue.add("capture", { title: selection, links: link ? [link] : [] });
const { sent, waiting, stopped } = await queue.flush(client);

// While a list of tasks is on the screen
const w = watch(client, { onChange: () => reload(), onState: (s) => show(s) });
```

- **Errors.** `UnreachableError`: Obsidian is not running; offer `connection.openUrl`. `isUnpaired(e)`: the user
  disconnected the app; offer to pair again. `ApiError` has the `code` of any other error.
- **The token** is only sent after the server has proved that it is the paired one. The client finds the server again
  when it moves to another port.
- **The queue** may only be used from one place, such as the background script; other pages send it a message. Call
  `flush` after adding, when the stream connects, and from an alarm while something is waiting. After a flush, open
  `answer.openUrl` of the last capture if its `focused` is false.
- **Starting Obsidian.** An ordinary link to `openUrl` in a page of the extension is best. From a background page `tabs.create`
  works too, but leaves an empty tab to close.
- **Refused items** stay in the queue with their `error` until `retry` or `remove`.

## Mock server

```bash
pnpm -C packages/integrations/app-client mock           # allows every app after a second
pnpm -C packages/integrations/app-client mock --ask     # waits for "a" (allow) or "d" (refuse)
```

It listens where the plugin would and has made-up lists. Keys play the user in Obsidian: close the "New task" dialog,
change a list, revoke apps, begin a new day, stop answering. `h` lists them. In tests:

```ts
const mock = await new MockServer({ port: 0, autoApproveMs: 0 }).start();
```

What is on a day, the order and quick add are only roughly those of the plugin.

## Conformance tests

`conformanceTests` checks a server through HTTP, with a few functions that do what the user does in Obsidian:

```ts
for (const t of conformanceTests) it(t.name, () => t.run({ port, approve, closeCapture, revoke }));
```

They add tasks, so run them against the plugin only in a test vault.
