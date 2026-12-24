// "Add to Quiet Tasks" and "Add task about this note": the editor and file menu entries and their commands open the "New task"
// dialog prefilled from a note (see `src/features/capture/capture.ts` for what the text becomes), or for several list items the list
// picker, and replace the captured text with a link to the new task when asked to.
import { Notice, TFile, type App, type Editor, type EditorPosition, type Menu } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { captureItems, captureText, isSeveralListItems, nearestHeading, replaceItemsWithLinks, replaceWithLink, sourceLink, taskLink } from "./capture";
import type { TaskStore } from "#obsidian-plugin/store";
import { isInFolder } from "@quiet-tasks/task-store/lists/folders";
import { walkTasks } from "@quiet-tasks/task-parser/tree";
import type { QxSettings } from "#obsidian-plugin/settings/index";
import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
import { ListPickerModal } from "#obsidian-plugin/view/modals/listPicker";
import { defaultListName } from "#obsidian-plugin/entry";

/** What capturing needs from the plugin */
export interface CaptureHost {
  app: App;
  store: TaskStore;
  settings: QxSettings;
  saveSettings(): Promise<void>;
  ensureTasksLoaded(): Promise<void>;
}

/** The plugin's icon, used by its menu entries */
export const CAPTURE_ICON = "calendar-check";

/** Whether a file can be captured from: a Markdown note outside the task folder (see "Not offered in list files") */
// @tg: implements:: [[openspec:task-capture#Not offered in list files]]
export function canCaptureFrom(host: CaptureHost, file: unknown): file is TFile {
  return file instanceof TFile && file.extension === "md" && !isInFolder(file.path, host.store.folder);
}

/**
 * The shortest link text that leads to `file` from anywhere, whatever Obsidian's link format setting says: its name
 * when no other note has it, else its path from the vault root, both without `.md`
 */
// @tg: implements:: [[openspec:task-capture#Source link]]
export function shortestLinktext(app: App, file: TFile): string {
  const name = file.name.toLowerCase();
  const same = app.vault.getMarkdownFiles().filter((f) => f.name.toLowerCase() === name);
  return (same.length > 1 ? file.path : file.name).replace(/\.md$/i, "");
}

/** The source link to `file` at the heading above line `line` of its text (`lines`), or to the note */
function sourceLinkOf(app: App, file: TFile, lines: readonly string[] | null, line: number): string {
  return sourceLink(shortestLinktext(app, file), lines ? nearestHeading(lines, line) : null);
}

const editorLines = (editor: Editor) => editor.getValue().split("\n");

/** The text "Add to Quiet Tasks" takes: the selection, or the current line; for several list items whole lines */
function capturedRange(editor: Editor): { from: EditorPosition; to: EditorPosition; text: string } {
  if (!editor.somethingSelected()) {
    const line = editor.getCursor("head").line;
    const from = { line, ch: 0 };
    const to = { line, ch: editor.getLine(line).length };
    return { from, to, text: editor.getLine(line) };
  }
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  return { from, to, text: editor.getRange(from, to) };
}

/** A selection widened to whole lines; a selection that ends at the start of a line ends with the line before */
function wholeLines(editor: Editor, from: EditorPosition, to: EditorPosition): { from: EditorPosition; to: EditorPosition; text: string } {
  const last = to.ch === 0 && to.line > from.line ? to.line - 1 : to.line;
  const start = { line: from.line, ch: 0 };
  const end = { line: last, ch: editor.getLine(last).length };
  return { from: start, to: end, text: editor.getRange(start, end) };
}

/** Replace `range` with `text` as one edit of the note, if the note still holds the captured text there */
function replaceRange(editor: Editor, range: { from: EditorPosition; to: EditorPosition; text: string }, text: string): boolean {
  try {
    if (editor.getRange(range.from, range.to) !== range.text) return false;
    editor.replaceRange(text, range.from, range.to);
    return true;
  } catch {
    return false;
  }
}

/** The link from the note to a task (with its block id) of a list */
export function linkToTask(host: CaptureHost, listPath: string, blockId: string, title: string): string {
  const file = host.app.vault.getAbstractFileByPath(listPath);
  const linktext = file instanceof TFile ? shortestLinktext(host.app, file) : listPath.replace(/\.md$/i, "");
  return taskLink(linktext, blockId, title);
}

/**
 * "Add to Quiet Tasks": the selected text (or the current line) of `file` opens the "New task" dialog prefilled with it and
 * a source link to the note; a selection of several list items asks for a list and adds one task per item
 */
// @tg: implements:: [[openspec:task-capture#Add to Quiet Tasks]]
// @tg: implements:: [[openspec:new-task-dialog#Opening the dialog]]
export async function captureSelection(host: CaptureHost, editor: Editor, file: TFile) {
  await host.ensureTasksLoaded();
  const { store, app } = host;
  const lines = editorLines(editor);
  const sel = capturedRange(editor);
  if (editor.somethingSelected()) {
    const block = wholeLines(editor, sel.from, sel.to);
    if (isSeveralListItems(block.text)) return captureListItems(host, editor, file, block, lines);
  }
  const captured = captureText(sel.text);
  const source = sourceLinkOf(app, file, lines, sel.from.line);
  const hasText = !!sel.text.trim();
  new AddTaskModal(app, store, {
    defaultList: defaultListName(store),
    onDone: (l) => (store.lastAddList = l),
    title: captured.title,
    note: captured.note,
    dateStr: captured.due ?? undefined,
    startDateStr: captured.startDate ?? undefined,
    deadlineStr: captured.deadline ?? null,
    timeStr: captured.time ?? undefined,
    repeat: captured.repeat ?? undefined,
    important: captured.important,
    urgent: captured.urgent,
    tags: captured.tags,
    links: [{ type: "source", target: source }, ...(captured.links ?? []).filter((l) => l.target !== source)],
    extra: captured.extra,
    done: captured.done,
    completedAt: captured.completedAt,
    heading: hasText ? tr("capture.newTaskFromSelection") : undefined,
    replaceSelection: hasText
      ? {
          checked: host.settings.replaceSelectionWithLink === true,
          remember: async (checked) => {
            if (host.settings.replaceSelectionWithLink === checked) return;
            host.settings.replaceSelectionWithLink = checked;
            await host.saveSettings();
          },
        }
      : undefined,
    // @tg: implements:: [[openspec:task-capture#Replace selection with link]]
    onTaskCreated: ({ id, replace }) => {
      if (!replace) return;
      const hit = store.find(id);
      if (!hit?.task.blockId) return;
      replaceRange(editor, sel, replaceWithLink(sel.text, linkToTask(host, hit.list.path, hit.task.blockId, hit.task.title)));
    },
  }).open();
}

/** "Several list items": pick a list, then add one task per top-level item at once, as one undo step */
// @tg: implements:: [[openspec:task-capture#Several list items]]
function captureListItems(host: CaptureHost, editor: Editor, file: TFile, block: { from: EditorPosition; to: EditorPosition; text: string }, lines: readonly string[]) {
  const { app, store } = host;
  const count = captureItems(block.text).length;
  const names = store.lists.map((l) => l.name);
  new ListPickerModal(
    app,
    names,
    (name) =>
      void (async () => {
        const list = store.list(name);
        if (!list) return;
        const tasks = captureItems(block.text);
        const replace = host.settings.replaceSelectionWithLink === true;
        const source = sourceLinkOf(app, file, lines, block.from.line);
        const taken: string[] = [];
        walkTasks(list.tasks, (t) => t.blockId && taken.push(t.blockId));
        for (const t of tasks) {
          if (!t.links.some((l) => l.target === source)) t.links.unshift({ type: "source", target: source, after: [] });
          if (replace) {
            t.blockId = store.freshBlockId(list, taken);
            taken.push(t.blockId);
          }
        }
        const ids = await store.pasteTasks({ newTasks: tasks, typed: true, list: name, undoLabel: tr("capture.undoAdd", { count: tasks.length }) });
        if (!ids.length) return;
        store.lastAddList = name;
        new Notice(tr("capture.addedTasks", { count: tasks.length, listName: name }));
        if (replace) {
          const links = tasks.map((t) => linkToTask(host, list.path, t.blockId!, t.title));
          replaceRange(editor, block, replaceItemsWithLinks(block.text, links));
        }
      })(),
    tr("capture.pickList", { count })
  ).open();
}

/** "Add task about this note": the "New task" dialog with an empty title and a source link to the note */
// @tg: implements:: [[openspec:task-capture#Add task about this note]]
// @tg: implements:: [[openspec:new-task-dialog#Opening the dialog]]
export async function captureNote(host: CaptureHost, file: TFile) {
  await host.ensureTasksLoaded();
  const { app, store } = host;
  new AddTaskModal(app, store, {
    defaultList: defaultListName(store),
    onDone: (l) => (store.lastAddList = l),
    links: [{ type: "source", target: sourceLinkOf(app, file, null, 0) }],
  }).open();
}

/** The entry "Add to Quiet Tasks" of the editor's context menu */
// @tg: implements:: [[openspec:task-capture#Add to Quiet Tasks]]
// @tg: implements:: [[openspec:task-capture#Capture on phones]] {confidence: partial}
export function addEditorMenuEntry(host: CaptureHost, menu: Menu, editor: Editor, file: TFile | null) {
  if (!canCaptureFrom(host, file)) return;
  menu.addItem((item) =>
    item
      .setTitle(tr("capture.addToQuietTasks"))
      .setIcon(CAPTURE_ICON)
      .onClick(() => void captureSelection(host, editor, file))
  );
}

/** The entry "Add task about this note" of the file menu */
// @tg: implements:: [[openspec:task-capture#Add task about this note]]
// @tg: implements:: [[openspec:task-capture#Capture on phones]] {confidence: partial}
export function addFileMenuEntry(host: CaptureHost, menu: Menu, file: unknown) {
  if (!canCaptureFrom(host, file)) return;
  menu.addItem((item) =>
    item
      .setTitle(tr("capture.addTaskAboutNote"))
      .setIcon(CAPTURE_ICON)
      .onClick(() => void captureNote(host, file))
  );
}
