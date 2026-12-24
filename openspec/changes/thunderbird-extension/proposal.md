## Why

Many tasks arrive as mail. Today the text has to be copied into Obsidian by hand, and the task keeps
no way back to the mail. While reading mail, there is also no way to see what is due today or to
check a task off.

## What Changes

- **A Thunderbird add-on** in `packages/thunderbird-addon/`, for Thunderbird 153 and later.
- **"Add to Quiet Tasks"** in the message toolbar, the context menu of a mail and as the shortcut
  Ctrl+Shift+Y. It opens Obsidian's "New task" dialog, filled with the selected text, or the subject
  when nothing is selected, and a link back to the mail.
- **A "Quiet Tasks" button** in Thunderbird's toolbar. Its popup shows today's tasks or all open ones
  and completes and reopens them.
- **While Obsidian is closed**, new tasks wait in the add-on and are sent once Obsidian can be
  reached. The popup offers to start Obsidian.

Not part of this change: a form for new tasks inside the add-on, a page or space of its own in
Thunderbird, and editing tasks in the popup beyond completing and reopening.

## Capabilities

### New Capabilities

- `thunderbird-extension`: what the add-on does in Thunderbird.

### Modified Capabilities

None. What the plugin offers to other apps is a change of its own.

## Impact

- Requirements added: [[openspec:thunderbird-extension#Adding a task from a mail]],
  [[openspec:thunderbird-extension#Title and note]],
  [[openspec:thunderbird-extension#Link back to the mail]],
  [[openspec:thunderbird-extension#Obsidian is not running]],
  [[openspec:thunderbird-extension#Task popup]],
  [[openspec:thunderbird-extension#Completing and reopening]],
  [[openspec:thunderbird-extension#Connecting to Quiet Tasks]],
  [[openspec:thunderbird-extension#Language and look]],
  [[openspec:thunderbird-extension#Permissions]].
- lat.md sections: new file `lat.md/thunderbird.md`; [[architecture#Packages]] names the package.
- Decisions that bind the area: [[decisions#One npm workspace for all packages]],
  [[decisions#Imports start at the package's source folder]].
- Depends on the plugin's server for other apps and the client package shared with the browser
  extension. Until both exist, the add-on runs on a stand-in with sample tasks.
