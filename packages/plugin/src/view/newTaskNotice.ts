// The notice when a new task leaves the board that showed it only while its subtasks were entered: a click on it goes to
// the task in its list
import { Notice } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import type { TaskHost } from "./host.svelte";

/** How long the notice is shown (ms): longer than others, as it can be clicked */
export const NEW_TASK_NOTICE_MS = 8000;

// @tg: implements:: [[openspec:inline-add-row#Notice for a task the board does not show]]
// @tg: implements:: [[decisions#A new task stays until its subtasks are entered]]
export function showNewTaskNotice(ctx: TaskHost, id: string) {
  const hit = ctx.store.find(id);
  if (!hit) return;
  const msg = document.createElement("span");
  msg.className = "qx-new-task-notice";
  const link = document.createElement("a");
  link.href = "#";
  link.textContent = tr("view.showInList");
  msg.append(tr("view.newTaskNotShown", { title: hit.task.title, listName: hit.list.name }), " ", link);
  const frag = document.createDocumentFragment();
  frag.append(msg);
  const notice = new Notice(frag, NEW_TASK_NOTICE_MS);
  // The whole notice, with the space around its text, can be clicked; Enter on the link clicks it too
  const box = msg.closest<HTMLElement>(".notice") ?? msg;
  box.addEventListener("click", (ev) => {
    ev.preventDefault();
    notice.hide();
    ctx.showTaskInList(id);
  });
}
