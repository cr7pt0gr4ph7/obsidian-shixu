# App server

The local HTTP server for programs outside Obsidian, as the counterpart of [`packages/integrations/app-client/`](../app-client/README.md): who may ask, how an app connects, and how requests, answers and change streams go over the wire. It knows neither tasks nor Obsidian; the plugin passes a function that answers the requests.

```ts
import { LocalServer } from "@quiet-tasks/app-server/server";

const server = new LocalServer({ http, ports: PORTS, answer: (request) => api.answer(request) });
await server.start();
server.state; // { kind: "running", port: 27184 }
```

| Module | Content |
| --- | --- |
| `server` | Starting and stopping, reading requests, sending answers, open change streams |
| `guard` | Refuses what a web page could send, and reads the token |
| `pairing` | Connecting an app: one question at a time, with a time limit and a pause after a refusal |
| `connectedApps` | The switch and the apps let in, with the hashes of their tokens |
| `requestKeys` | Recognizes a request that is sent again |
| `changeFeed` | Numbers and announces changes |
| `deviceStorage` | The type of the storage the last ones need |

Node's `http` and `crypto` are passed in, not imported: the plugin also runs on phones, which have neither. Errors for an app are thrown as `Refusal` from `@quiet-tasks/app-client/refusal`.

The mock server of `app-client` checks requests with code of its own, so that the conformance tests compare two readings of the contract. Don't let one use the other's checks. The plugin runs those tests against this server (`packages/plugin/test/ui/external-apps.conformance.test.ts`).
