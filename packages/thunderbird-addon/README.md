# Quiet Tasks for Thunderbird

Turns mails into tasks in [Quiet Tasks](../../README.md) and shows and completes tasks in Thunderbird 153 or later.

> The add-on can't reach Obsidian yet. It runs on a stand-in with sample tasks (`src/fakeClient.ts`).

- **Add to Quiet Tasks**, in the message toolbar, the context menu of a mail and as Ctrl+Shift+Y, makes a task from the
  selected text, or from the subject when nothing is selected.
- The **Quiet Tasks** button in the toolbar shows today's or all open tasks, with checkboxes.

## Build and try out

```
npm run build -w packages/thunderbird-addon
npm test -w packages/thunderbird-addon
```

The build writes `dist/addon/` and `dist/quiet-tasks-thunderbird-<version>.xpi`. To install the `.xpi`, open "Add-ons and
Themes" and choose "Install Add-on From File…". For development, load `dist/addon/manifest.json` under "Debug Add-ons".

To try the add-on without Obsidian running, change the stand-in in the add-on's console:

```js
const { fakeObsidian } = await browser.storage.local.get("fakeObsidian"); // written with the first change
await browser.storage.local.set({ fakeObsidian: { ...fakeObsidian, connection: "unreachable" } }); // or "unpaired", "connected"
```

| File | Content |
| --- | --- |
| `src/background.ts` | Adding a task from the open mail |
| `src/mail.ts` | Title, note and link of the new task |
| `src/popupView.ts` | The popup |
| `src/taskClient.ts` | What the add-on needs from Quiet Tasks |
| `src/client.ts` | Which implementation of it is used |
