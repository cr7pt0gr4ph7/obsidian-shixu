## Why

Entering and editing a task took more steps than needed, and one word had two meanings:

- An estimate, the people a task waits for, its blockers and its links could be entered only in the details,
  after the task was created.
- The date buttons of "New task" and of the details were fixed, and different in each.
- The planned date was called "Due date", next to the "Deadline", which is when a task is due.
- A waiting task's "Follow up" was only in the task menu, while "Answer received" was in the details, too.
- Tab left the open details for the sidebar behind them.
- On phones the buttons of "New task" were below the fields, out of sight until the user scrolled.

## What Changes

- **Quick add** recognizes an estimate (`est 2h`, `预计2小时`), people (`waiting for Alice`, `等待 张三`), blockers
  (`blocked by [[Task title]]`, `受阻于[[…]]`) and links (`link: [[Note]]`, `链接：…`), each also as written in a task
  line. A blocker is found by the title of an open task. The live preview shows a chip for each. The "New task"
  dialog gets no fields for them.
- **Date chips.** Two settings under "Customizations" choose the date chips of "New task" and of the details,
  separately, from the chips both had. The defaults are what each showed.
- **"Date"** is the name of the planned date in all texts; "due" means the deadline. File format, property
  names, API and command ids are unchanged.
- **"Follow up"** stands next to "Answer received" in the details of a waiting task.
- **Tab** and Shift+Tab go round inside the open details.
- **On phones** the buttons of "New task" stay visible at the bottom, above the on-screen keyboard.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-add-parsing`: new requirements "Estimate, people, blockers and links" and "Blockers by title";
  "Title fallback", "Live preview", "Links in the text".
- `settings`: new requirement "Date chip settings"; "Customizations".
- `new-task-dialog`: "Dialog fields", "Date presets and inputs".
- `task-detail`: new requirement "Tab stays in the details"; "Quick date buttons".
- `waiting-for`: "Waiting in the detail drawer".
- `mobile`: new requirement ""New task" dialog on phones".
- Only the name of the planned date: `inline-add-row`, `list-figures`, `main-view`, `planning-boards`,
  `task-capture`, `task-file-format`, `task-operations`, `task-rows`, and other requirements of the above.

## Impact

- lat.md: [[decisions#Quick-add fields by keyword or written form]], [[decisions#Date chips chosen per dialog]],
  [[decisions#The planned date is called Date]], [[decisions#Tab goes round inside the details]].
- Files: no change to the file format.
- A title that ends in a keyword with a fitting value, e.g. `Read est 2h`, now loses it to the field; the live
  preview shows this before the task is created.
