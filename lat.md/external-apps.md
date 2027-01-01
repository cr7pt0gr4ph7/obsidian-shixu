---
type: Concept
openspec: [external-apps]
---
# External apps

Programs outside Obsidian that show, complete and add tasks through a server the plugin runs on the same computer. The plugin's side is described in [[architecture#Local server]].

`docs/external-apps.md` describes installing and using the apps for users; `docs/external-apps-api.md` is the reference with every request and answer, and `docs/examples/gnome-shell-client.md` has the same requests as code for GJS. The apps are [[chrome]], [[thunderbird]] and [[gnome]]; the user's own programs can use the interface too.

## App interface

HTTP with JSON on `127.0.0.1`, one server per open vault on the first free port from 27184 to 27193, plus a stream that tells apps about changes. It is off by default and only on computers.

The types in [[packages/integrations/app-client/src/contract.ts]] are the contract. The path has the version, which rises only when existing apps would break; clients ignore what they don't know. See [[decisions#Own local server for external apps]], [[decisions#Web pages refused by what browsers send]], [[decisions#Ports in a fixed range]] and [[decisions#Changes announced without their content]].

- defines:: [[openspec:external-apps#Local server for apps]]
- defines:: [[openspec:external-apps#Server ports]]
- defines:: [[openspec:external-apps#No access for web pages]]
- defines:: [[openspec:external-apps#Stability of the interface]]
- defines:: [[openspec:external-apps#Change stream for apps]]

Unlike the [[api]], which scripts inside Obsidian call, it gives whole views as the plugin shows them, so an app needs no idea of its own of what is due today.

## App connection

An app is let in once by the user in Obsidian and then uses a token of its own, which the user can revoke in the settings.

The app makes up a six-digit code and asks every open vault; the dialog in Obsidian shows the same code. Before the app sends its token, the server proves that it knows it ([[packages/integrations/app-client/src/proof.ts#serverProof]]).

See [[decisions#Apps confirmed in Obsidian with a code]] and [[decisions#Server proves itself before the token is sent]].

- defines:: [[openspec:external-apps#Recognizing the server]]
- defines:: [[openspec:external-apps#Connecting an app]]
- defines:: [[openspec:external-apps#Connected apps]]

## App view

A view that an app shows: today, the overdue tasks or one list, with the same tasks in the same order as in the plugin, in the context chosen there.

An app names a task by an id of its own ([[decisions#Task ids for apps]]) and can complete, reopen and show it. The last completion can be undone from the app ([[decisions#Undo from apps only for the last step]]).

The type of a task's status ([[data-model#Task status]]) decides whether apps get it as open or closed. The apps name only the types In progress, Waiting/Blocked and Failed, since the interface gives a status's id and type but not the label the user typed. A failed task is in no list of open tasks, so only Chrome, which lists closed ones, shows it. Undoing a completion brings an earlier status back; reopening sets `[ ]`.

- defines:: [[openspec:external-apps#Vault and lists for apps]]
- defines:: [[openspec:external-apps#Views for apps]]
- defines:: [[openspec:external-apps#Tasks for apps]]
- defines:: [[openspec:external-apps#Closing tasks from an app]]
- defines:: [[openspec:external-apps#Showing something from an app]]

## Capture

A new task that an app sends for the user to complete in Obsidian's prefilled "New task" dialog, such as text selected on a page or in a mail with a link to it.

Captures wait for each other: one dialog at a time, in the order of arrival. A new task sent without a dialog is an added task instead, as from quick add in the GNOME Shell extension.

See [[decisions#Captures from apps open the dialog]] and [[decisions#Window focus attempted and reported]].

- defines:: [[openspec:external-apps#Capturing from an app]]
- defines:: [[openspec:external-apps#Adding a task from an app]]
- defines:: [[openspec:external-apps#Text and links from apps]]

## Waiting tasks

New tasks made while Obsidian is not running wait in the app and are sent later, each with a key by which the plugin recognizes one it has already.

[[packages/integrations/app-client/src/queue.ts#OfflineQueue]] keeps them for browser extensions. Reading and completing tasks need Obsidian. A notification says when a new task has to wait: [[thunderbird#Asking before a task is kept]], [[chrome#Notification about a waiting task]], [[gnome#GNOME extension#Notification about a waiting task]].

See [[decisions#New tasks sent with a key]].

- defines:: [[openspec:external-apps#Repeated requests of an app]]

## Client package

`packages/integrations/app-client/` holds what the apps share: the contract, a client without dependencies, a mock server to develop against, and conformance tests that the mock and the plugin's server both have to pass.

The GNOME Shell extension runs in GJS, which has no `fetch`; it follows the reference and uses the package's types and mock server only.

The plugin's server is the package `packages/integrations/app-server/`, see [[architecture#Local server]]. The two share the contract and [[packages/integrations/app-client/src/refusal.ts#Refusal]], and nothing that checks a request ([[decisions#Mock server checks requests on its own]]).

Code: [[packages/integrations/app-client/src/client.ts#QuietTasksClient]], [[packages/integrations/app-client/src/pairing.ts#pair]], [[packages/integrations/app-client/src/events.ts#watch]], [[packages/integrations/app-client/src/mock/server.ts#MockServer]], [[packages/integrations/app-client/src/conformance/suite.ts#conformanceTests]].

## Browser extension package

`packages/integrations/webextension-client/` holds what the extensions for Chrome and Thunderbird share beyond the client: the saved connection, the storage, the alarm for waiting tasks and the cleaning of captured text.

- [[packages/integrations/webextension-client/src/connection.ts#SavedConnection]] keeps the connection for all pages of an extension. What a page learns late, such as a new port, is saved only while its connection is still the saved one.
- [[packages/integrations/webextension-client/src/alarm.ts#wakeWhileWaiting]] wakes the background part every minute while tasks wait.
- [[packages/integrations/webextension-client/src/text.ts#withoutHidden]] and [[packages/integrations/webextension-client/src/text.ts#cutAtWord]] prepare text from pages and mails, which is untrusted.

See [[decisions#One package for what the browser extensions share]].
