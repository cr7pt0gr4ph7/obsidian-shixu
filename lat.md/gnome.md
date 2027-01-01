---
type: [Concept, Decision, Constraint]
source: "GNOME Shell extensions review guidelines and porting guides on gjs.guide, and libsoup 3 measured with GJS 1.80"
openspec: [gnome-extension]
---
# GNOME extension

An icon in GNOME's top bar whose menu shows the tasks of today, completes them and adds new ones. It is the package `packages/integrations/gnome-extension/`, for GNOME Shell 46 to 51.

It uses the plugin's local server, see [[external-apps#External apps#App interface]]. It has been tried with the plugin in Obsidian, see [[gnome#GNOME extension#Testing the extension]].

## Parts of the extension

`extension.js` turns the extension on and off, the model holds the state, the indicator shows it, and an adapter talks to Obsidian. `prefs.js` is the settings window, which runs in a process of its own.

- [[packages/integrations/gnome-extension/src/core/model.js#TaskModel]]: connection, tasks and queue.
- [[packages/integrations/gnome-extension/src/ui/indicator.js]]: icon, number and menu; its rows are in `ui/rows.js`.
- [[packages/integrations/gnome-extension/src/core/http-adapter.js#HttpAdapter]]: the adapter for the plugin's server; it finds the vault again when its port changed.
- [[packages/integrations/gnome-extension/src/core/pairing.js#pair]]: asks all open vaults with one code, for the settings window.
- [[packages/integrations/gnome-extension/src/soup.js#createPlatform]]: requests, change stream and hashes with GNOME's libraries.
- `packages/integrations/gnome-extension/scripts/build.mjs`: writes the folder and the zip file in `packages/integrations/gnome-extension/dist/`, translations included.

Realizes: [[decisions#One pnpm workspace for all packages]].

## Testing the extension

`pnpm test` covers the logic in Node, the protocol against the mock server. `packages/integrations/gnome-extension/test/shell/run.sh` drives the built zip in a real GNOME Shell without a screen; it needs GNOME, so it is run by hand.

It connects through the settings window to the mock server of `packages/integrations/app-client/`, see [[external-apps#External apps#Client package]]. Two shells at once need a network namespace each, because pairing asks every server on the ports. `soup.js` and the user interface are tested only there.

With the plugin in Obsidian 1.15.1 it was tried by hand in GNOME 46.0 on Wayland: connecting, adding with a date and time, completing and reopening (also a repeating task), showing a task, closing and starting Obsidian, disconnecting in Obsidian. Obsidian as Flatpak or Snap is untested. The menu has no "Overdue" group while the plugin postpones overdue tasks automatically, which is its default.

The shell test passed in GNOME 46.0, 50.1 and 51.0. 47 to 49 are listed as supported from the porting guides only. A system without GNOME's own Chinese translation shows the extension in English: GLib translates nothing for a program that lacks the language.

## One adapter for the connection

The rest of the extension knows Obsidian only through a small interface: list tasks, complete, reopen, create, open, subscribe. Its errors say only whether Obsidian is away, not paired, busy, or refuses.

The tests of the model use an adapter in memory, `packages/integrations/gnome-extension/test/fake-adapter.js`. The shared client of `packages/integrations/app-client/` is not used at runtime: it is TypeScript and needs `fetch`, which GJS lacks.

## Logic without GNOME imports

`core/` imports nothing from GNOME, so they run in Node's tests and TypeScript checks the types in their comments. Modules that import GNOME libraries stay thin and are tested in the shell.

- motivated_by:: [[gnome#GNOME extension#Extensions run inside the shell]]

The source is JavaScript that ships as written, because reviewers of extensions.gnome.org must be able to read it. A TypeScript source was rejected: it would put a compiler between the code and what is reviewed.

## Every new task goes through the queue

A new task is stored before it is sent, also while Obsidian is running, and removed when Obsidian confirms it. One path covers a lost connection at any moment.

- constrains:: [[openspec:gnome-extension#Adding tasks]] {strength: must}

A lost answer leads to a second attempt, so each task has an id by which the server recognizes it, and the day it was typed, from which "tomorrow" counts. A refused task stays in the menu, so that its text is not lost, and does not hold up the others.

## Notification about a waiting task

The model tells once that a new task has to wait, and `extension.js` shows it as a notification that opens the menu, or the settings while the extension is not connected.

- defines:: [[openspec:gnome-extension#Notification about a waiting task]]

[[packages/integrations/gnome-extension/src/core/model.js#TaskModel]] knows whether Obsidian can be reached only after an attempt. A task added while it still connects is therefore told about when the attempt fails, and a task that was sent or that a busy Obsidian will take is not.

## The server proves itself before the token is sent

Another program can take the port of a closed Obsidian. The extension therefore sends its token only after the server has proved that it knows it, and asks for a new proof after a failed request or 30 seconds without an answer.

- constrains:: [[openspec:gnome-extension#Connecting to a vault]] {strength: must}

It does not follow redirects, which would carry the token elsewhere.

## Queue and token in GSettings

The queue and the connection, token included, are JSON texts in the extension's settings. Writes return at once, survive the end of the session and reach the settings window's process and the shell alike.

<option outcome="rejected">

The keyring for the token: the bindings for libsecret are not installed with GNOME Shell on Ubuntu, so the import could fail and take the extension with it. The token also opens nothing that a program of the same user could not read in the vault.

</option>

<option outcome="rejected">

A file: it needs its own handling of writes that are still running when the extension is turned off.

</option>

## Completed rows stay until the menu closes

A completed task keeps its row, checked, until the menu closes, so a wrong click is taken back with a second one. The list from Obsidian no longer contains it; the model remembers the row's place.

- constrains:: [[openspec:gnome-extension#Completing tasks]] {strength: must}

## The shell raises Obsidian's window

The extension activates the window of the connected vault itself and opens the `obsidian://` link only if there is none. On Wayland a program cannot raise itself, and Obsidian stayed minimized even when it got the link.

The window is found by its class and by the vault's name at the end of its title. Of two vaults with the same name the one used last comes to the front.

- constrains:: [[openspec:gnome-extension#Opening a task in Obsidian]]

## Choice of icon

The extension's settings window offers a square, a circle and a calendar for the top bar. The circle stays the default. Asked for by the user on 2026-12-25.

- constrains:: [[openspec:gnome-extension#Choice of the icon]]
- motivated_by:: [[decisions#Bundled Lucide icons]] {weight: secondary, note: "the plugin draws the tab icon from the same set"}

The calendar is Lucide's `calendar-check`, the icon of the Quiet Tasks tab in Obsidian; the other two are the project's own drawings. The choice is the key `icon` in the extension's settings.

It was first a submenu of the menu in the top bar; the user asked for the settings window instead, which leaves the menu to the tasks. The rows show all icons at once, so none has to be opened to compare them.

GNOME recolors only the fill of a symbolic icon, so the files have the strokes as filled shapes.

Lucide's ISC License allows this if its notice comes with every copy: `LUCIDE-LICENSE.txt`, the `LICENSE` file of the `lucide` package, lies next to the icons and is packed with the extension.

## Extensions run inside the shell

GNOME loads an extension into the process of the desktop itself. It must not block, and everything it created must be gone after `disable()`. Source: GNOME Shell extensions review guidelines.

- constrains:: [[openspec:gnome-extension#Connection to Obsidian]] {strength: must, source: "gjs.guide review guidelines"}

GNOME also turns extensions off on the lock screen unless they ask for that mode, which is allowed only where necessary. This one does not ask.

## Shell interfaces differ between versions

The menu code must avoid what changed between GNOME 46 and 51. Source: porting guides on gjs.guide.

- constrains:: [[openspec:gnome-extension#Today's tasks in the top bar]] {strength: must}

- `vertical` of St widgets is gone in 51 and its successor `orientation` is new in 48: use `PopupMenuSection`, which is vertical.
- `open()` and `close()` of menus take other arguments in 51: call them without any.
- `Clutter.ClickAction` is gone in 49: leave clicks to the shell's own menu items.
- A menu item that is hovered takes the keyboard focus, also from a text field: rows pass `hover: false`.
- The shell focuses the menu after the signal that it opened: the field takes the focus over from the menu.
- The focus never moves into an entry that can have it itself: `TaskRow` moves it to its button on Tab and the arrow keys.
- An entry with `reactive: false` still takes the focus: messages also pass `can_focus: false`.
- `icon_name` of a button gives a large icon: buttons in rows hold an `St.Icon`.
- `TextDecoder` of GJS has no `stream` option: answers are collected as bytes and decoded once.

## Libsoup connections must be closed

An HTTP session allows two connections to a host. Source: libsoup 3, measured with GJS 1.80.

- constrains:: [[openspec:gnome-extension#Connection to Obsidian]] {strength: must, source: "libsoup 3"}

- A change stream that was cancelled or cut off keeps its connection until its input stream is closed; two of them block every further request.
- A stream that the server drops ends like a finished one, without an error.
- After 60 seconds without data a stream fails with a timeout, so the server sends something every 20 seconds and the extension waits 90.
- The system's proxy settings apply unless the session's `proxy_resolver` is null.
