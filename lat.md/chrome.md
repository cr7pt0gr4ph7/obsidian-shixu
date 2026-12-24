---
type: Concept
---
# Chrome extension

Planned: captures text selected on a web page and shows today's tasks in Chrome's side panel. It will be in `packages/chrome-extension/` as `@quiet-tasks/chrome-extension`.

It talks to the plugin as [[external-apps]] describes, with the client from `packages/app-client/`.

## Chrome's background worker

Chrome stops an extension's service worker after 30 idle seconds, so the open side panel holds the change stream, and the worker owns the queue and tries again on an alarm.

See [[external-apps#Waiting tasks]].
