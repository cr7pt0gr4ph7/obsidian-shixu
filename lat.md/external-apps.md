---
type: Concept
---
# External apps

Programs outside Obsidian that show, complete and add tasks through a server the plugin runs on the same computer. The interface and its client library exist; the plugin's server is planned in the change `external-apps`.

`docs/external-apps-api.md` is the reference with every request and answer. The apps are [[chrome]], [[thunderbird]] and [[gnome]]; the user's own programs can use the interface too.

## App interface

HTTP with JSON on `127.0.0.1`, one server per open vault on the first free port from 27184 to 27193, plus a stream that tells apps about changes. It is off by default and only on computers.

The types in [[packages/app-client/src/contract.ts]] are the contract. The path has the version, which rises only when existing apps would break; clients ignore what they don't know. See [[decisions#Own local server for external apps]], [[decisions#Web pages refused by what browsers send]], [[decisions#Ports in a fixed range]] and [[decisions#Changes announced without their content]].

Unlike the [[api]], which scripts inside Obsidian call, it gives whole views as the plugin shows them, so an app needs no idea of its own of what is due today.

## App connection

An app is let in once by the user in Obsidian and then uses a token of its own, which the user can revoke in the settings.

The app makes up a six-digit code and asks every open vault; the dialog in Obsidian shows the same code. Before the app sends its token, the server proves that it knows it ([[packages/app-client/src/proof.ts#serverProof]]).

See [[decisions#Apps confirmed in Obsidian with a code]] and [[decisions#Server proves itself before the token is sent]].

## Capture

A new task that an app sends for the user to complete in Obsidian's prefilled "New task" dialog, such as text selected on a page or in a mail with a link to it.

Captures wait for each other: one dialog at a time, in the order of arrival. A new task sent without a dialog is an added task instead, as from quick add in the GNOME Shell extension.

See [[decisions#Captures from apps open the dialog]].

## Waiting tasks

New tasks made while Obsidian is not running wait in the app and are sent later, each with a key by which the plugin recognizes one it has already.

[[packages/app-client/src/queue.ts#OfflineQueue]] keeps them for browser extensions. Reading and completing tasks need Obsidian.

See [[decisions#New tasks sent with a key]].

## Client package

`packages/app-client/` holds what the apps share: the contract, a client without dependencies, a mock server to develop against, and conformance tests that the mock and the plugin's server both have to pass.

The GNOME Shell extension runs in GJS, which has no `fetch`; it follows the reference and uses the package's types and mock server only.

Code: [[packages/app-client/src/client.ts#QuietTasksClient]], [[packages/app-client/src/pairing.ts#pair]], [[packages/app-client/src/events.ts#watch]], [[packages/app-client/src/mock/server.ts#MockServer]], [[packages/app-client/src/conformance/suite.ts#conformanceTests]].
