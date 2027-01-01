## Why

Text selected in Chrome or Thunderbird opens Obsidian's "New task" dialog. That keeps the first version of the companions small and
gives the user every field at once, but it takes them away from the page or mail they are reading, and it needs
Obsidian to be running: without it the text only waits. A small form in the companion itself would let them note a task and read on.

This is the second step after the change `external-apps`. The interface is made for it: `POST /v1/tasks` takes a task's fields, `GET /v1/lists` the
lists to choose from, and the queue of the client library keeps complete tasks as well as captures. So it needs no change to the plugin's server.

## What Changes

- Capturing in Chrome and Thunderbird opens a small form next to the page or mail: title (the selected text), list, date, time, "Important", "Urgent",
  tags and note, with the link to the page or mail already there.
- Enter adds the task without going to Obsidian; a short message says to which list, with "Undo" and "Show in Obsidian".
- A button "Open in Obsidian" hands over what was typed to the "New task" dialog, for everything the form does not have.
- A setting of each companion chooses what capturing does: "Form here" or "Dialog in Obsidian".
- Without Obsidian the form works too: the task is kept with all its fields and added when Obsidian is reachable. The lists are those
  seen last.
- The quick-add line of the GNOME Shell extension gets a list to choose and a date, if they fit.

## Open questions

- **Which is the default** once both exist, and does the choice change for users who have the companion already?
- **Quick add in the title:** is `tomorrow 15:00 #phone` read in the form, as in Obsidian? The plugin can read it when the task arrives (`text`), but
  the form could not show beforehand what it understood. A request that only reads a text, or the parser as a package for the companions, would allow a preview.
- **Undo after adding:** `POST /v1/tasks` gives no undo id yet. It can be added to the answer without a new version.
- **Subtasks, repeat rules, deadlines, goals:** in the form, or only through "Open in Obsidian"?
- **One form or two:** Chrome and Thunderbird could share it as a package, e.g. `packages/app-forms`; the look differs.
- **A list that is gone** when a waiting task arrives: ask in the companion, or use the default list?

## Capabilities

### New Capabilities

- To be decided with the companions' own specs: the form belongs to them, not to the plugin.

### Modified Capabilities

- `external-apps`: at most an undo id in the answer of [[openspec:external-apps#Adding a task from an app]].

## Impact

- Needs the change `external-apps` and the companions.
- Code: `packages/integrations/chrome-extension`, `packages/integrations/thunderbird-addon`, perhaps `packages/integrations/gnome-extension`; `packages/integrations/app-client` if the form's logic is shared.
- lat.md: [[chrome]], [[thunderbird]], [[gnome]], [[external-apps]].
- Decisions: [[decisions#Captures from apps open the dialog]] would hold only for the setting "Dialog in Obsidian".
