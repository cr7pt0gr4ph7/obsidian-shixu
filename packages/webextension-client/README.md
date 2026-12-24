# WebExtension client

What the [Chrome extension](../integrations/chrome-extension/README.md) and the [Thunderbird add-on](../integrations/thunderbird-addon/README.md) have in common, on top of [`packages/app-client/`](../app-client/README.md). It names neither `chrome` nor `browser`: the apps pass the parts of them it needs.

```ts
import { SavedConnection } from "@quiet-tasks/webextension-client/connection";
import { localStorageOf } from "@quiet-tasks/webextension-client/storage";

const saved = new SavedConnection(localStorageOf(browser.storage.local));
const connection = await saved.read();
if (connection) await saved.client(connection).today();
```

| Module | Content |
| --- | --- |
| `connection` | The saved connection and its client. A connection that was replaced or forgotten in the meantime is neither brought back nor overwritten |
| `storage` | The extension's local storage, and one in memory for tests |
| `alarm` | Wakes the background part every minute while tasks wait |
| `text` | Takes hidden characters out of text from pages and mails, and cuts titles and notes |

Everything here is bundled into both extensions, so nothing of Node may get in. Code for one browser only, or for any app that uses the interface, belongs into that app or into `app-client`.
