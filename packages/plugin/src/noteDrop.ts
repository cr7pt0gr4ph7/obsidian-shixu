// Tasks dragged from the Quiet Tasks view and dropped on a note: links to them are written there
import { Notice, type Editor, type EditorPosition, type TFile, type TAbstractFile } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { canCaptureFrom, linkToTask, type CaptureHost } from "./features/capture/captureUi";
import { TASK, TASKS } from "./view/task/dragBase";

/** The editor under Obsidian's: not part of the public API, so every step may be missing */
type CodeMirror = { posAtCoords?(at: { x: number; y: number }): number | null };

/** The place in the note under the pointer, else the cursor's */
function positionAt(editor: Editor, ev: DragEvent): EditorPosition {
  const offset = (editor as { cm?: CodeMirror }).cm?.posAtCoords?.({ x: ev.clientX, y: ev.clientY });
  return typeof offset === "number" ? editor.offsetToPos(offset) : editor.getCursor();
}

/**
 * A task (or the dragged batch selection) dropped on a note outside the task folder: a link to each, one per line, at the
 * place of the drop. A task without a block id gets one, all in one undo step. The tasks stay where they are
 */
// @tg: implements:: [[openspec:obsidian-links#Dropping a task on a note]]
export async function dropTasksOnNote(host: CaptureHost, ev: DragEvent, editor: Editor, file: TFile | TAbstractFile | null) {
  const id = ev.dataTransfer?.getData(TASK);
  if (!id || ev.defaultPrevented) return;
  ev.preventDefault();
  if (!canCaptureFrom(host, file)) return void new Notice(tr("view.noLinksInLists"));
  const ids = ev.dataTransfer?.getData(TASKS).split("\n").filter(Boolean) ?? [];
  const at = positionAt(editor, ev);
  const { store } = host;
  const links: string[] = [];
  const group = `note-drop:${ev.timeStamp}`;
  for (const x of ids.length ? ids : [id]) {
    const blockId = await store.groupUndo(group, () => store.pin(x));
    const hit = store.find(x);
    if (blockId && hit) links.push(linkToTask(host, hit.list.path, blockId, hit.task.title));
  }
  if (!links.length) return;
  const text = links.join("\n");
  editor.replaceRange(text, at);
  const lines = text.split("\n");
  editor.setCursor({ line: at.line + lines.length - 1, ch: (lines.length > 1 ? 0 : at.ch) + lines[lines.length - 1].length });
  editor.focus();
}

/** Show that a note takes the dragged task: the editor itself knows nothing of the plugin's drag data */
export function allowTaskOverNote(ev: DragEvent) {
  if (!ev.dataTransfer?.types.includes(TASK) || !(ev.target as HTMLElement | null)?.closest?.(".cm-content")) return;
  ev.preventDefault();
}
