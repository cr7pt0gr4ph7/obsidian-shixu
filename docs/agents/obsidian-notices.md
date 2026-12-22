# Clickable links and buttons in Obsidian notices (guide for agents)

An Obsidian `Notice` **can** contain clickable links and buttons, e.g. "Undo".
Checked in real Obsidian 1.15.1 for Linux (default light theme) with a small probe
plugin, using real mouse and keyboard input. macOS, Windows and mobile were not
checked.

## Use a `DocumentFragment`

`new Notice(message, duration)` and `notice.setMessage(message)` take a
`string | DocumentFragment` (public API, in `obsidian.d.ts`). Elements in the
fragment keep their event listeners:

```ts
const message = createFragment();
message.append("Task completed. ");
const undo = message.createEl("a", { text: "Undo", href: "#" });
undo.addEventListener("click", (ev) => {
  ev.preventDefault(); // "#" is not a real target
  void undoCompletion(); // your own function
});
new Notice(message, 8000);
```

A string is shown as plain text: `new Notice('<a href="#">Undo</a>')` shows the
markup and creates no link.

## What to expect

| Action | Result in 1.15.1 |
| --- | --- |
| Click an `<a>` or `<button>` in the fragment | The handler runs once, then the notice closes. |
| The same, with `ev.stopPropagation()` in the handler | The handler runs once and the notice stays open. Close it with `notice.hide()`. |
| Focus the `<a>` or `<button>` and press Enter | Same as a click. |
| Click the text next to the link | The notice closes and the handler does not run. |
| Append elements to `notice.messageEl` afterwards | Works like the fragment, but `messageEl` exists only since Obsidian 1.8.7. Check `minAppVersion` first. |
| Keep the mouse over the notice | It does not time out. It closes about 1 second after the mouse leaves. |

- **The user has limited time to click.** The default is 4 seconds in 1.15.1. Pass
  a longer `duration` for an action, or `0` to keep the notice until it is
  dismissed.
- **A notice must not be the only way to undo.** It is easy to miss, and a click
  anywhere on it closes it.
- **Looks:** an `<a>` gets Obsidian's link style (accent color, underline, pointer
  cursor). A `<button>` gets the normal button style, inline after the text.

## Don't rely on `Notice.addButton`

Obsidian 1.15.1 also has `notice.addButton(text, callback)`, which adds a styled
button below the text. It works with the mouse, Enter and Space, and closes the
notice before it calls the callback. It is **internal**: `obsidian.d.ts` 1.16.0
does not declare it, so it can change or be missing. Use a fragment instead.

## Check it again

Set up Obsidian as in [`testing-in-obsidian.md`](testing-in-obsidian.md). Scripts
run through `w.evaluate` can't `require('obsidian')`, so expose the module from a
probe plugin in the throwaway vault (`main.js`, plus a `manifest.json`):

```js
const obsidian = require('obsidian');
module.exports = class extends obsidian.Plugin {
  onload() { window.__obs = obsidian; }
};
```

Then create notices with `new window.__obs.Notice(...)` and click them with
`w.click(...)`.
