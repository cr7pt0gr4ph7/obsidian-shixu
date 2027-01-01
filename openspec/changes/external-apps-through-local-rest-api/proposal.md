---
status: deferred
---
> **Deferred** by the user, who chose a server of the plugin's own for the first version. Not scheduled; do not implement before the
> user picks it up.

## Why

Some users already run the community plugin "Local REST API", which offers an HTTP server with an API key and lets other plugins add
routes to it. With it, external apps could reach Quiet Tasks without a second server in Obsidian: one port, one place
to turn access on and off.

The change `external-apps` gives Quiet Tasks a server of its own instead, because then nobody needs a
second plugin, each app can have a token that can be revoked, and the rules for who gets in are in our hands
([[decisions#Own local server for external apps]]). This proposal records the other way, to be added next to it.

## What Changes

- While "Local REST API" is installed and enabled, a setting offers to serve the interface through it, in addition to or instead of the plugin's
  own server.
- The same requests and answers as in `docs/external-apps-api.md` are available below a path of their own, such as
  `/quiet-tasks/v1/…`, so that the client library only needs another base address.
- The handlers are those of the plugin's own server; only receiving requests and checking who sent them differ.

## Open questions

- **Access:** "Local REST API" has one key for everything in the vault. Do apps use it, which gives them all notes too and cannot be revoked for one
  app, or do they send our token as well?
- **Certificate:** its main port uses HTTPS with a certificate it made itself, which browsers and libsoup refuse until the user
  trusts it. Is its plain HTTP port, off by default, a requirement?
- **Web pages:** which `Host`, `Origin` and `Sec-Fetch-Site` does it let through, and can a route refuse a request before it is answered? It has to be as
  strict as [[openspec:external-apps#No access for web pages]].
- **Change stream:** can a route added by another plugin keep its answer open and write to it?
- **Finding it:** the port is chosen by the user. Do apps ask for the address, or does our own server tell it?
- **Its extension API:** which versions have it, and how stable is it? None of the above was checked for this proposal.

## Capabilities

### Modified Capabilities

- `external-apps`: a second way to the same interface.
- `settings`: a choice in the group "External apps".

## Impact

- Builds on the change `external-apps`, whose handlers should not depend on how a request arrives.
- Code: `packages/integrations/app-server/`, `packages/plugin/src/features/external-apps/`; another base address in `packages/integrations/app-client/src/transport.ts` and
  `packages/integrations/app-client/src/discovery.ts`; the companions' connection page.
- Decisions: [[decisions#Own local server for external apps]] would no longer be the only way.
- Constraints: [[constraints#Web pages can reach local servers]].
