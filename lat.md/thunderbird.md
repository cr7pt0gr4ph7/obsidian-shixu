---
type: [Concept, Decision, Constraint]
source: "Thunderbird's Manifest V3 and mid: links, measured in Thunderbird 153 and 162"
openspec: [thunderbird-extension]
---
# Thunderbird add-on

The add-on in `packages/integrations/thunderbird-addon/` turns mails into tasks and shows and completes tasks in Thunderbird. Its behavior is specified in the OpenSpec specification `thunderbird-extension`.

It needs Thunderbird 153 and Manifest V3. The background page adds tasks; the popup of the toolbar button shows them; a settings tab connects the add-on to a vault; a small window asks about a new task while there is no connection. They are independent pages that share only the add-on's storage.

It talks to the plugin as [[external-apps]] describes, with the client from `packages/integrations/app-client/` and what it shares with the Chrome extension ([[external-apps#Browser extension package]]).

## Background page owns the queue

Only the background page changes the waiting tasks, through [[packages/integrations/thunderbird-addon/src/queue.ts#sendTask]]. The popup and the settings read them from the storage and send the background page a message to retry, delete or send.

- motivated_by:: [[external-apps#Waiting tasks]]
- defines:: [[openspec:thunderbird-extension#Obsidian is not running]]
- defines:: [[openspec:thunderbird-extension#New tasks that Obsidian refuses]]

Two pages with a queue each would overwrite each other's changes, because the storage has no locks. Every new task goes through the queue, also while Obsidian runs, so that none is lost when Thunderbird is closed at that moment.

## Connecting in a tab

"Connect" in the popup opens the settings in a tab, [[packages/integrations/thunderbird-addon/src/settingsPage.ts#SettingsPage]], which starts pairing at once.

- defines:: [[openspec:thunderbird-extension#Connecting to Quiet Tasks]]
- defines:: [[openspec:thunderbird-extension#Disconnecting]]

The user has to go to Obsidian to allow the add-on. That closes the popup, and the attempt with it, because the page that began it holds it.

## Asking before a task is kept

Without a connection, a new task is not put into the queue: a window asks whether to connect now, to connect later or to discard it. Asked for by the user.

- defines:: [[openspec:thunderbird-extension#New task while not connected]]
- defines:: [[openspec:thunderbird-extension#Reminder to connect]]

[[packages/integrations/thunderbird-addon/src/unsent.ts#askToConnect]] holds the task in the session storage under the id of the window, because the background page may end while the window is open. Closing the window without "Connect later" or "Connect" drops the task.

"Ask again on next task" is kept in the session storage too, so that the window appears at least once after every start of Thunderbird. Without the question, new tasks are always kept, even if the last one was discarded: dropping them unseen would lose tasks, while a waiting one can still be deleted. A notification names each of them.

After "Connect" the task is an ordinary waiting task. It stays when connecting is cancelled or fails, and can be deleted in the popup. A connection that Obsidian has ended is noticed only while sending; the new task then leaves the queue again and the window asks.

While Obsidian is only closed, nothing is asked: the task waits, and [[packages/integrations/thunderbird-addon/src/notices.ts#tellWaiting]] shows a notification instead of the popup, which would cover the mail.

## Icon only in the toolbar

The toolbar button has an empty label and no popup in the manifest, so that Thunderbird shows only the icon and the badge. A click gives it the popup, opens it and takes it away again.

- defines:: [[openspec:thunderbird-extension#Task popup]] {note: "the button"}

Thunderbird 153 and 162 draw an arrow beside every button that has a popup, and no setting turns it off. `action.openPopup` needs a popup at that moment only. The three calls are sent at once and are handled in order, so the arrow is there for a moment at most.

## Helper tab brings Obsidian to the front

If Obsidian answers that it could not come to the front, the background page opens its `obsidian://` link in an inactive tab and closes the tab after two seconds.

- defines:: [[openspec:thunderbird-extension#Adding a task from a mail]]

An add-on has no other way to open such a link without a click. Thunderbird 153 and 162 hand it over without asking and leave the tab empty. Closed within 50 ms, the link is lost; from 100 ms on it arrives (measured on Linux).

## New task from a mail

[[packages/integrations/thunderbird-addon/src/mail.ts#taskFromMail]] makes title, note and link from the shown mail and the text selected in it. Obsidian's "New task" dialog opens with them.

- defines:: [[openspec:thunderbird-extension#Title and note]]
- defines:: [[openspec:thunderbird-extension#Link back to the mail]]

Mail text is untrusted. It is cleaned of control and invisible characters ([[packages/integrations/webextension-client/src/text.ts#withoutHidden]]), travels as plain text, and the popup only ever writes it into text nodes.

## Tasks in a toolbar popup

Tasks are shown in the popup of a button in Thunderbird's toolbar, not in a space or a tab of their own.

- motivated_by:: [[thunderbird#Background page ends when idle]]
- defines:: [[openspec:thunderbird-extension#Task popup]]
- defines:: [[openspec:thunderbird-extension#Completing and reopening]]
- defines:: [[openspec:thunderbird-extension#Language and look]] {note: "the popup's look"}

The popup opens next to the mail, needs no experiment API, and the change stream is needed only while it is open.

The button is there on every tab, not only in the mail space, which is Thunderbird's default. Asked for by the user on 2026-12-25. The empty `allowed_spaces` in the manifest means all spaces; an update adds the button to them (Thunderbird 162).

<option id="space" outcome="rejected">

A space in the spaces toolbar: more room, but it covers the mail, and Obsidian already shows the full view.

</option>

<option id="message-pane" outcome="rejected">

A pane beside the message, as calendars have: possible only with an experiment API, which can break with every Thunderbird release and is reviewed more strictly.

</option>

## Choice of icon

The add-on's settings offer a square, a circle and a calendar for its two buttons. The circle stays the default. Asked for by the user on 2026-12-25.

- constrains:: [[openspec:thunderbird-extension#Choice of the toolbar icon]]
- motivated_by:: [[decisions#Bundled Lucide icons]] {weight: secondary, note: "the plugin draws the tab icon from the same set"}

The calendar is Lucide's `calendar-check`, the icon of the Quiet Tasks tab in Obsidian; the other two are the project's own drawings. [[packages/integrations/thunderbird-addon/src/toolbarIcon.ts#showIcon]] sets the icon whenever the background page starts, as Thunderbird forgets it. The add-on list shows the icon of the manifest.

The choice was a submenu of the buttons' context menu at first; the user moved it to the settings the same day. The context menu has "Settings for Quiet Tasks…" instead, as Thunderbird's own entries there only lead to the add-on list.

The settings page sets the icon itself and does not wait for it: `messageDisplayAction.setIcon` sets it but never resolves while no mail is shown (Thunderbird 162).

Lucide's ISC License allows this if its notice comes with every copy: `LUCIDE-LICENSE.txt`, the `LICENSE` file of the `lucide` package, lies next to the icons and is packed with the add-on.

## One action for new tasks

"Add to Quiet Tasks" is one action for the button, the context menu and the shortcut: it takes the selected text, or the whole mail's subject when nothing is selected.

- defines:: [[openspec:thunderbird-extension#Adding a task from a mail]]

Two actions, one per case, would make the user choose what the selection already says.

## First selected line is the title

The first selected line becomes the title, and the note holds the selection only if the title doesn't show all of it.

The dialog in Obsidian is where the user corrects a title such as "Hello Bob,". Guessing a better line would be right less often than it would surprise.

## Smallest set of permissions

The add-on asks for `messagesRead`, `scripting`, `menus`, `storage`, `alarms`, `notifications` and `http://127.0.0.1/*` only. `messagesModify` is not needed to read the selection.

- defines:: [[openspec:thunderbird-extension#Permissions]]

With the host permission, requests need no CORS headers from the plugin. `localhost` is not covered by it and is not used.

## Background page ends when idle

Thunderbird ends an add-on's background page after 30 seconds without events, even while it holds an open change stream. Source: Thunderbird's Manifest V3, measured in 153 and 162.

- constrains:: [[thunderbird#Background page owns the queue]] {strength: must, note: "an alarm instead of the change stream"}

So the background page keeps no state, adds all listeners while its script loads, and an alarm wakes it each minute while tasks wait, see [[packages/integrations/thunderbird-addon/src/queue.ts#flushQueue]].

## Links to mails

A `mid:` link opens a mail by its Message-ID. Thunderbird 153 looks for the text after `mid:` as it is and finds no encoded id; 162 decodes it. Source: Thunderbird's `mid:` handler.

- constrains:: [[openspec:thunderbird-extension#Link back to the mail]] {strength: must}

[[packages/integrations/app-client/src/links.ts#mailLink]] therefore leaves an id as it is unless it would break the link. `/`, `?`, `#`, `&`, `+`, `%`, brackets and parentheses in an id work in both versions when the link reaches Thunderbird unchanged. Thunderbird finds only mails that it has indexed.

In Obsidian the link works as `[text](mid:…)`. A bare `mid:` address or `<mid:…>` is taken for a mail address, and Obsidian asks before it opens such a link, until "Always open mid:// links" is ticked.

Obsidian encodes `%`, `[`, `]`, `{`, `}`, `|`, `^` and `` ` `` in the links of a note. Thunderbird 162 decodes them; 153 says that it did not find the mail. Such ids are rare, and no other way to write the link avoids it.

The system has to know Thunderbird as the program for `mid:`. On Linux that is `x-scheme-handler/mid` in its desktop file; the link then opens the mail whether Thunderbird runs or not.

## Building the add-on

`pnpm build` in the package writes `dist/addon/` and the installable `dist/quiet-tasks-thunderbird-<version>.xpi`. The code is bundled but not minified, because reviewers of Thunderbird add-ons read it.
